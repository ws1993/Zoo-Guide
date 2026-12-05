/**
 * 小米 MiMo-V2.5-TTS 离线批量语音生成脚本。
 *
 * 产物落盘到 public/assets/tts/<role>/<animalId>.mp3，随后自动运行 sync-assets.mjs
 * 生成 lib/zoo/assets.generated.ts，实现「丢文件即生效、缺文件自动降级 Web Speech」。
 *
 * 常用命令：
 *   1) 预演清单（不发请求、不花钱）：
 *      npm run gen:tts -- --dry-run
 *   2) 先挑 2 只动物试听（默认直出模式 mimo-v2.5-tts-voicedesign）：
 *      npm run gen:tts -- --animals=panda,redpanda --roles=curious,name
 *   3) 锁音色两步法（推荐全量 57 只动物，避免同一角色音色漂移）：
 *      npm run gen:tts -- --init-voices
 *      npm run gen:tts -- --mode=clone --roles=curious,name
 *   4) 全量生成童声角色（curious + scout）：
 *      npm run gen:tts -- --mode=clone --roles=curious,scout
 *   5) 个别物种读音不对（生僻字 / 多音字）：在 scripts/tts-pronunciation.json 里
 *      覆盖该物种的中文朗读文本后，强制重跑 name 角色：
 *      npm run gen:tts -- --mode=preset --roles=name --animals=otter --force
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const DATA_SRC = resolve(root, '../design-demos/lucky-data.js');
const VOICE_SPEC_PATH = resolve(root, 'lib/audio/mimo-voices.json');
const VOICE_SAMPLE_DIR = resolve(root, 'scripts/tts-voices');
const PRESET_AUDITION_DIR = resolve(root, 'scripts/tts-voices/presets');
const TTS_OUT_DIR = resolve(root, 'public/assets/tts');
const PRONUNCIATION_PATH = resolve(root, 'scripts/tts-pronunciation.json');

const ALL_ROLES = ['curious', 'scout', 'name'];
const DEFAULT_ROLES = ['curious', 'name'];
const PRESET_VOICES = ['mimo_default', '冰糖', '茉莉', '苏打', '白桦', 'Mia', 'Chloe', 'Milo', 'Dean'];

/** 与 lib/audio/kidVoice.ts 保持一致的精选物种定制台词。 */
const CURATED_SCRIPTS = {
  panda: {
    curious:
      '哇！你看这只圆滚滚的黑白大团子！它每天最忙的事就是咔嚓咔嚓啃竹子，手里还偷偷多长了一根小拇指，拿竹竿可稳啦！',
    scout:
      '小小观察家发现啦！注意看大熊猫的前爪，它用一根特别的“伪拇指”紧紧抓着竹子，像我们握铅笔一样厉害！',
  },
  redpanda: {
    curious:
      '快看快看！红棕色的毛毛大尾巴一圈一圈的，像一把超级软的大刷子！冬天冷的时候，它还会把尾巴卷起来当围巾盖住小脸蛋！',
    scout:
      '今天我们数一数它的尾巴吧！小熊猫尾巴上有九节环纹，爬上高高树枝的时候，这条大尾巴就是它的平衡小帮手！',
  },
  southtiger: {
    curious:
      '哇塞，好威风的中国大猫！你看它额头上是不是写着一个大大的“王”字？而且它脚底有软软的肉垫，走路一点声音都没有！',
    scout:
      '观察任务来啦！华南虎是我们中国特有的珍稀大猫，仔细看它粗粗的条纹，在山林光影里能帮它把自己藏得好好的！',
  },
  goldenpheasant: {
    curious:
      '哇！这只鸟先生穿了一件金灿灿、红彤彤的小斗篷！走起路来拖着长长的彩尾巴，在太阳底下亮晶晶的！',
    scout:
      '快看红腹锦鸡脖子后面那圈金色小披肩！它喜欢在竹林灌丛里散步找浆果和小虫子吃，遇到它要轻轻走哦！',
  },
};

function loadDotEnv(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseArgs(argv) {
  const opts = {
    mode: 'design',
    roles: DEFAULT_ROLES,
    animals: null,
    format: 'mp3',
    voice: null,
    concurrency: 3,
    dryRun: false,
    force: false,
    initVoices: false,
    auditionPresets: false,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--init-voices') opts.initVoices = true;
    else if (arg === '--audition-presets') opts.auditionPresets = true;
    else if (arg.startsWith('--mode=')) opts.mode = arg.slice('--mode='.length).trim();
    else if (arg.startsWith('--format=')) opts.format = arg.slice('--format='.length).trim();
    else if (arg.startsWith('--voice=')) opts.voice = arg.slice('--voice='.length).trim();
    else if (arg.startsWith('--concurrency=')) {
      const n = Number.parseInt(arg.slice('--concurrency='.length).trim(), 10);
      if (Number.isFinite(n) && n >= 1 && n <= 8) opts.concurrency = n;
    }
    else if (arg.startsWith('--roles=')) {
      opts.roles = arg
        .slice('--roles='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--animals=')) {
      opts.animals = new Set(
        arg
          .slice('--animals='.length)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }
  }

  if (!['design', 'clone', 'preset'].includes(opts.mode)) {
    throw new Error(`不支持的 --mode=${opts.mode}，可选值：design | clone | preset`);
  }
  if (!['mp3', 'wav'].includes(opts.format)) {
    throw new Error(`不支持的 --format=${opts.format}，可选值：mp3 | wav`);
  }
  for (const r of opts.roles) {
    if (!ALL_ROLES.includes(r)) {
      throw new Error(`未知角色 "${r}"，可选值：${ALL_ROLES.join(', ')}`);
    }
  }
  return opts;
}

function loadAnimals() {
  const sandbox = { window: {} };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(DATA_SRC, 'utf8'), sandbox, { filename: 'lucky-data.js' });
  const list = sandbox.LUCKY_ZOO?.ANIMALS;
  if (!Array.isArray(list)) throw new Error('未能从 lucky-data.js 读取 ANIMALS');
  return list;
}

function trimPunctuation(text) {
  return text.trim().replace(/[。！？!?.]+$/, '');
}

function getKidScript(animal, tone) {
  const curated = CURATED_SCRIPTS[animal.id]?.[tone];
  if (curated) return curated;

  const intro = trimPunctuation(animal.intro);
  const fact = trimPunctuation(animal.fact);

  if (tone === 'scout') {
    return `小观察家来播报啦！${animal.name}有个好听的外号叫“${animal.tag}”。${fact}！下次来${animal.name}这边，记得仔细找找看！`;
  }
  return `哇！快来看${animal.name}，大家都叫它“${animal.tag}”！${intro}！更厉害的是，${fact}！`;
}

function buildNameText(animal) {
  const name = animal.name.trim();
  const en = animal.en.trim();
  if (name && en) return `${name}。${en}。`;
  return name || en;
}

/**
 * 逐物种朗读覆盖表（可选文件 scripts/tts-pronunciation.json）。
 *
 * 三项能力，都按物种 opt-in，不设全局默认：
 *  - text：改写中文朗读文本，用于修正生僻字 / 多音字（如「水獭 tǎ」「猞猁 shē lì」）；
 *  - instruction：附加不发声的读音指令（role=user，不出现在音频里）。
 *    实测它对「逐字顿读」有效（泽巨蜥），但对某些物种会让时长结构劣化（白鹈鹕），
 *    所以必须逐物种验证后再加，不能全局开；
 *  - voice：只覆盖该物种的中文预置音色，英文仍用 name.enPresetVoice。
 *    用于「整体调型走偏」的情况：换音色不改文本，连读语感得以保留，
 *    而改写文本（插逗号断字）会破坏连读，因此这是修调型的首选手段。
 *
 * 值可以是字符串（只改写文本），也可以是 { text, instruction, voice } 对象。
 * 改写文本同样自动补句末标点。
 */
function loadPronunciationOverrides() {
  if (!existsSync(PRONUNCIATION_PATH)) return {};
  try {
    // 去掉可能的 UTF-8 BOM：Windows 记事本 / PowerShell 5 默认会写入，JSON.parse 不接受。
    const raw = readFileSync(PRONUNCIATION_PATH, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`解析 ${PRONUNCIATION_PATH} 失败：${err.message}`);
  }
}

/** 归一化覆盖项：既支持纯字符串，也支持 { text, instruction, voice } 对象。 */
function resolveOverride(overrides, animalId) {
  const entry = overrides[animalId];
  if (typeof entry === 'string') return { text: entry };
  if (entry && typeof entry === 'object') {
    return { text: entry.text, instruction: entry.instruction, voice: entry.voice };
  }
  return {};
}

/** 给朗读文本补句末标点：引擎靠它确定句调与断句，裸短词会被读得过快、两个音节黏成一个。 */
function withTerminalPunctuation(text, mark) {
  const clean = text.trim();
  if (!clean) return '';
  return /[。！？.!?]$/.test(clean) ? clean : `${clean}${mark}`;
}

/** 中文名朗读文本：优先取覆盖表，其次取物种中文名，统一带句末「。」。 */
function buildZhNameText(animal, overrides) {
  const { text } = resolveOverride(overrides, animal.id);
  return withTerminalPunctuation(text ?? animal.name, '。');
}

/** 英文名朗读文本：统一带句末「.」。 */
function buildEnNameText(animal) {
  return withTerminalPunctuation(animal.en, '.');
}

function buildPayload({ spec, mode, role, text, format, voiceSampleBase64, presetVoice, instruction }) {
  const profile = spec.voices[role];
  if (mode === 'preset') {
    return {
      model: spec.models.preset,
      // role=user 的消息只作为「演绎指令」传给模型，内容不会出现在合成语音里：
      // 用它约束读音（字正腔圆、连读自然），解决短名称被逐字念、字音糊掉的问题。
      messages: instruction
        ? [
            { role: 'user', content: instruction },
            { role: 'assistant', content: text },
          ]
        : [{ role: 'assistant', content: text }],
      audio: {
        format,
        voice: presetVoice || profile?.presetVoice || 'mimo_default',
      },
    };
  }
  if (mode === 'clone') {
    return {
      model: spec.models.voiceClone,
      messages: [{ role: 'assistant', content: text }],
      audio: {
        format,
        voice: voiceSampleBase64,
      },
    };
  }
  return {
    model: spec.models.voiceDesign,
    messages: [
      { role: 'user', content: profile.instruct },
      { role: 'assistant', content: text },
    ],
    audio: {
      format,
      optimize_text_preview: false,
    },
  };
}

class FatalApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function synthesize({ baseUrl, apiKey, payload }) {
  const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    const hint =
      res.status === 401
        ? 'API Key 无效或未授权，请检查 web/.env.local 中的 MIMO_API_KEY。'
        : res.status === 402 || res.status === 403 || /balance|quota|insufficient|credit/i.test(bodyText)
          ? '账户余额不足或无该模型权限，请先在小米 MiMo 平台充值或开通额度后再试。'
          : `接口返回 HTTP ${res.status}`;
    const err = new FatalApiError(`${hint}\n响应详情：${bodyText.slice(0, 300)}`, res.status);
    if ([401, 402, 403].includes(res.status) || /balance|quota|insufficient|credit/i.test(bodyText)) {
      throw err;
    }
    throw new Error(err.message);
  }

  const json = await res.json();
  const base64 = json?.choices?.[0]?.message?.audio?.data;
  if (typeof base64 !== 'string' || base64.length === 0) {
    throw new Error(`接口未返回 audio.data：${JSON.stringify(json).slice(0, 300)}`);
  }
  return Buffer.from(base64, 'base64');
}

function stitchTwoClips(zhBuf, enBuf, format, gapMs = 220) {
  const dir = mkdtempSync(join(tmpdir(), 'lucky-tts-'));
  try {
    const ext = format === 'wav' ? 'wav' : 'mp3';
    const zhPath = join(dir, `zh.${ext}`);
    const enPath = join(dir, `en.${ext}`);
    const outPath = join(dir, `out.${ext}`);
    writeFileSync(zhPath, zhBuf);
    writeFileSync(enPath, enBuf);

    const gapSec = (Math.max(50, gapMs) / 1000).toFixed(3);
    const filter = [
      // 去首尾纯静音（保留 40~50ms 气口防止切掉辅音），统一 24kHz 单声道后按固定间隔拼接
      '[0:a]aformat=sample_rates=24000:channel_layouts=mono,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse[a0]',
      `aevalsrc=0:d=${gapSec}:s=24000,aformat=sample_rates=24000:channel_layouts=mono[gap]`,
      '[1:a]aformat=sample_rates=24000:channel_layouts=mono,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03[a1]',
      '[a0][gap][a1]concat=n=3:v=0:a=1[out]',
    ].join(';');

    const codecArgs =
      format === 'wav'
        ? ['-c:a', 'pcm_s16le']
        : ['-c:a', 'libmp3lame', '-b:a', '96k'];

    execFileSync(
      'ffmpeg',
      ['-y', '-loglevel', 'error', '-i', zhPath, '-i', enPath, '-filter_complex', filter, '-map', '[out]', ...codecArgs, outPath],
      { stdio: 'pipe' },
    );
    return readFileSync(outPath);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function synthesizeJob({ baseUrl, apiKey, spec, opts, job, voiceSamples }) {
  const profile = spec.voices[job.role];
  const useDualNamePreset =
    opts.mode === 'preset' &&
    job.role === 'name' &&
    !opts.voice &&
    profile?.zhPresetVoice &&
    profile?.enPresetVoice &&
    job.animalName &&
    job.animalEn;

  if (useDualNamePreset) {
    const zhPayload = buildPayload({
      spec,
      mode: 'preset',
      role: 'name',
      text: job.zhNameText,
      format: opts.format,
      // 逐物种音色覆盖优先：换中文音色不改文本，连读语感得以保留。
      presetVoice: job.zhVoice || profile.zhPresetVoice,
      instruction: job.zhInstruction,
    });
    const enPayload = buildPayload({
      spec,
      mode: 'preset',
      role: 'name',
      text: job.enNameText,
      format: opts.format,
      presetVoice: profile.enPresetVoice,
    });
    const [zhBuf, enBuf] = await Promise.all([
      synthesize({ baseUrl, apiKey, payload: zhPayload }),
      synthesize({ baseUrl, apiKey, payload: enPayload }),
    ]);
    return stitchTwoClips(zhBuf, enBuf, opts.format, profile.gapMs ?? 220);
  }

  const payload = buildPayload({
    spec,
    mode: opts.mode,
    role: job.role,
    text: job.text,
    format: opts.format,
    voiceSampleBase64: voiceSamples[job.role],
    presetVoice: opts.voice,
  });
  return synthesize({ baseUrl, apiKey, payload });
}

async function main() {
  loadDotEnv(resolve(root, '.env.local'));
  loadDotEnv(resolve(root, '.env'));

  const opts = parseArgs(process.argv.slice(2));
  const spec = JSON.parse(readFileSync(VOICE_SPEC_PATH, 'utf8'));
  const baseUrl = process.env.MIMO_API_BASE_URL || spec.baseUrl;
  const apiKey = process.env.MIMO_API_KEY || '';

  if (!opts.dryRun && !apiKey) {
    throw new Error('缺少 MIMO_API_KEY：请将其写入 web/.env.local 或环境变量后重试。');
  }

  // 模式 0：批量试听小米官方固定预置音色（mimo-v2.5-tts）
  if (opts.auditionPresets) {
    const sampleText = '大熊猫。Giant Panda。小熊猫。Red Panda。';
    console.log(`▶ 试听官方预置音色（model=${spec.models.preset}, 共 ${PRESET_VOICES.length} 个）`);
    for (const voice of PRESET_VOICES) {
      const outFile = resolve(PRESET_AUDITION_DIR, `${voice}.${opts.format}`);
      if (existsSync(outFile) && !opts.force) {
        console.log(`  ↷ 跳过已存在：${outFile}`);
        continue;
      }
      const payload = buildPayload({
        spec,
        mode: 'preset',
        role: 'name',
        text: sampleText,
        format: opts.format,
        presetVoice: voice,
      });
      if (opts.dryRun) {
        console.log(`  [dry-run] ${voice} → ${outFile}`);
        continue;
      }
      try {
        const audioBuf = await synthesize({ baseUrl, apiKey, payload });
        mkdirSync(dirname(outFile), { recursive: true });
        writeFileSync(outFile, audioBuf);
        console.log(`  ✓ ${voice} → ${outFile} (${(audioBuf.length / 1024).toFixed(1)} KB)`);
      } catch (err) {
        console.error(`  ✗ ${voice}: ${err.message}`);
        if (err instanceof FatalApiError) {
          process.exitCode = 1;
          break;
        }
      }
    }
    return;
  }

  // 模式 A：生成 4 个角色的参考母带（供后续 --mode=clone 锁定音色）
  if (opts.initVoices) {
    const tasks = opts.roles.map((role) => {
      const profile = spec.voices[role];
      return {
        role,
        label: profile.label,
        text: profile.sampleText,
        outFile: resolve(VOICE_SAMPLE_DIR, `${role}.${opts.format}`),
      };
    });

    console.log(`▶ 准备生成参考音色母带（model=${spec.models.voiceDesign}, 共 ${tasks.length} 条）`);
    for (const task of tasks) {
      const exists = existsSync(task.outFile);
      if (exists && !opts.force) {
        console.log(`  ↷ 跳过已存在：${task.outFile}`);
        continue;
      }
      const payload = buildPayload({
        spec,
        mode: 'design',
        role: task.role,
        text: task.text,
        format: opts.format,
      });
      if (opts.dryRun) {
        console.log(`  [dry-run] ${task.role} (${task.label}) → ${task.outFile} (${task.text.length} 字)`);
        continue;
      }
      const audioBuf = await synthesize({ baseUrl, apiKey, payload });
      mkdirSync(dirname(task.outFile), { recursive: true });
      writeFileSync(task.outFile, audioBuf);
      console.log(`  ✓ ${task.role} → ${task.outFile} (${(audioBuf.length / 1024).toFixed(1)} KB)`);
    }
    return;
  }

  // 模式 B：批量生成动物语音
  const animals = loadAnimals().filter((a) => !opts.animals || opts.animals.has(a.id));
  if (animals.length === 0) {
    console.log('未匹配到任何动物，请检查 --animals 参数。');
    return;
  }

  // 若使用 clone 模式，先加载各角色母带 base64
  const voiceSamples = {};
  if (opts.mode === 'clone') {
    for (const role of opts.roles) {
      const mp3Path = resolve(VOICE_SAMPLE_DIR, `${role}.mp3`);
      const wavPath = resolve(VOICE_SAMPLE_DIR, `${role}.wav`);
      const samplePath = existsSync(mp3Path) ? mp3Path : existsSync(wavPath) ? wavPath : null;
      if (!samplePath && !opts.dryRun) {
        throw new Error(
          `--mode=clone 需要角色 "${role}" 的母带样本（${mp3Path}）。请先运行：npm run gen:tts -- --init-voices --roles=${opts.roles.join(',')}`,
        );
      }
      const mime = samplePath?.endsWith('.wav') ? 'audio/wav' : 'audio/mpeg';
      voiceSamples[role] = samplePath
        ? `data:${mime};base64,${readFileSync(samplePath).toString('base64')}`
        : `data:audio/mpeg;base64,<voice-sample-base64>`;
    }
  }

  const pronOverrides = loadPronunciationOverrides();
  const jobs = [];
  for (const role of opts.roles) {
    for (const animal of animals) {
      const text = role === 'name' ? buildNameText(animal) : getKidScript(animal, role);
      const outFile = resolve(TTS_OUT_DIR, role, `${animal.id}.${opts.format}`);
      jobs.push({
        role,
        animalId: animal.id,
        animalName: animal.name.trim(),
        animalEn: animal.en.trim(),
        zhNameText: buildZhNameText(animal, pronOverrides),
        zhInstruction: resolveOverride(pronOverrides, animal.id).instruction,
        zhVoice: resolveOverride(pronOverrides, animal.id).voice,
        enNameText: buildEnNameText(animal),
        text,
        outFile,
      });
    }
  }

  const pending = jobs.filter((j) => opts.force || !existsSync(j.outFile));
  const totalChars = pending.reduce((sum, j) => sum + j.text.length, 0);
  const modelName =
    opts.mode === 'clone'
      ? spec.models.voiceClone
      : opts.mode === 'preset'
        ? spec.models.preset
        : spec.models.voiceDesign;

  console.log(
    `▶ MiMo TTS 批量任务：mode=${opts.mode} (${modelName}), format=${opts.format}\n` +
    `  动物 ${animals.length} 只 × 角色 [${opts.roles.join(', ')}] = 共 ${jobs.length} 条` +
    `（待生成 ${pending.length} 条，约 ${totalChars} 字，已跳过 ${jobs.length - pending.length} 条）`,
  );

  if (opts.dryRun) {
    for (const sample of pending.slice(0, 4)) {
      // 名称角色在 preset 模式下会走「中英双音色分段合成」，这里按实际送入引擎的分段文本打印，
      // 避免只看拼接后的整句而漏掉分段文本的问题（如裸短词、缺标点）。
      const dualName = opts.mode === 'preset' && sample.role === 'name' && !opts.voice;
      const detail = dualName
        ? `中文「${sample.zhNameText}」+ 英文「${sample.enNameText}」` +
          (sample.zhInstruction ? '（含读音指令）' : '') +
          (sample.zhVoice ? `（中文音色覆盖=${sample.zhVoice}）` : '')
        : `(${sample.text.length}字): ${sample.text}`;
      console.log(`  [dry-run] ${sample.role}/${sample.animalId} ${detail}`);
    }
    if (pending.length > 4) {
      console.log(`  ... 其余 ${pending.length - 4} 条省略`);
    }
    return;
  }

  let written = 0;
  let failed = 0;
  let fatalStop = false;
  let cursor = 0;

  async function worker() {
    while (!fatalStop) {
      const idx = cursor;
      cursor += 1;
      if (idx >= pending.length) return;
      const job = pending[idx];

      let attempt = 0;
      while (attempt < 2 && !fatalStop) {
        attempt += 1;
        try {
          const audioBuf = await synthesizeJob({ baseUrl, apiKey, spec, opts, job, voiceSamples });
          mkdirSync(dirname(job.outFile), { recursive: true });
          writeFileSync(job.outFile, audioBuf);
          written += 1;
          console.log(
            `  [${written + failed}/${pending.length}] ✓ ${job.role}/${job.animalId} (${job.animalName}) ${(audioBuf.length / 1024).toFixed(1)} KB`,
          );
          break;
        } catch (err) {
          if (err instanceof FatalApiError) {
            fatalStop = true;
            failed += 1;
            console.error(`  [${written + failed}/${pending.length}] ✗ ${job.role}/${job.animalId}: ${err.message}`);
            console.error('⛔ 检测到鉴权或余额异常，已中止剩余请求。');
            process.exitCode = 1;
            break;
          }
          if (attempt < 2) {
            console.warn(`  ↻ ${job.role}/${job.animalId} 重试中：${err.message}`);
            continue;
          }
          failed += 1;
          console.error(`  [${written + failed}/${pending.length}] ✗ ${job.role}/${job.animalId}: ${err.message}`);
        }
      }
    }
  }

  const workerCount = Math.min(opts.concurrency, pending.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  if (written > 0) {
    console.log(`\n✓ 本次新生成 ${written} 条语音（失败 ${failed} 条），正在同步资产清单...`);
    execFileSync(process.execPath, [resolve(root, 'scripts/sync-assets.mjs')], { stdio: 'inherit' });

    // 生成后立刻质检：读音是否正确、音频是否完整；不合格时打印替代方案。
    // 只检查本次涉及 name 角色的物种，避免每次都全量扫描。
    if (opts.roles.includes('name')) {
      const ids = [...new Set(jobs.filter((j) => j.role === 'name').map((j) => j.animalId))];
      console.log('');
      console.log(`▶ 生成后自检（${ids.length} 个物种的名称语音）`);
      let checkFailed = false;
      for (const id of ids) {
        const out = spawnSync(
          process.execPath,
          [resolve(root, 'scripts/check-tts.mjs'), `--animal=${id}`, '--verbose'],
          { encoding: 'utf8' },
        );
        process.stdout.write(out.stdout ?? '');
        process.stderr.write(out.stderr ?? '');
        if (out.status !== 0) checkFailed = true;
      }
      if (checkFailed) {
        console.log('');
        console.log('⚠ 部分语音未通过质检。请按上面的「替代方案」处理后重跑，或人工试听确认。');
        console.log('  单独复检：npm run check:tts -- --animal=<id> --verbose');
      } else {
        console.log('✓ 生成后自检通过。');
      }
    }
  }
}

main().catch((err) => {
  console.error(`✗ ${err.message}`);
  process.exit(1);
});
