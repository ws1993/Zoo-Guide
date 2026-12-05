/**
 * 名称语音质检门禁：检查「读音是否正确」与「音频是否完整」，不合格时给出替代方案。
 *
 * 用法：
 *   node scripts/check-tts.mjs                          # 检查全部名称语音，只读不写
 *   node scripts/check-tts.mjs --animal=goat            # 只检查指定物种（也接受 --animal goat）
 *   node scripts/check-tts.mjs --verbose                # 附各段基频明细
 *   node scripts/check-tts.mjs --strict                 # 连 warn 也算失败（CI 用）
 *   node scripts/check-tts.mjs --suggest --animal=goat  # 只出替代方案（必须指定物种）
 *
 * 退出码：0 = 全部通过（strict 下无 warn）；1 = 有失败项。
 * 只读：不修改任何音频或清单，安全用于 CI 与提交前自检。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

import {
  FAILURE_TEXT,
  LEVEL,
  MEASURED,
  TONE_TABLE,
  WARNING_TEXT,
  inspectNameAudio,
} from './lib/tts-quality.mjs';

const root = resolve(import.meta.dirname, '..');
const TTS_DIR = resolve(root, 'public/assets/tts/name');
const DATA_SRC = resolve(root, '../design-demos/lucky-data.js');
const PRONUNCIATION_PATH = resolve(root, 'scripts/tts-pronunciation.json');

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name) => {
  const eq = argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  // 同时接受空格分隔写法（--animal panda）。只认等号形式会静默忽略参数，
  // 导致 --suggest 退回检查第一个物种、却看上去像检查了指定物种。
  const at = argv.indexOf(`--${name}`);
  if (at >= 0) {
    const next = argv[at + 1];
    if (next && !next.startsWith('--')) return next;
  }
  return null;
};

const onlyAnimal = opt('animal');
const verbose = flag('verbose');
const strict = flag('strict');
const suggestOnly = flag('suggest');

/** 用 ffmpeg 解码成 16kHz 单声道 PCM，避免依赖额外 Node 解码库。 */
function decodeWithFfmpeg(filePath) {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  const int16 = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
  const samples = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i += 1) samples[i] = int16[i] / 32768;
  return { samples, sampleRate: 16000 };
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

function loadOverrides() {
  if (!existsSync(PRONUNCIATION_PATH)) return {};
  const raw = readFileSync(PRONUNCIATION_PATH, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

/** 朗读用中文文本（去掉标点），用于逐字声调查表。 */
function nameText(animal, overrides) {
  const entry = overrides[animal.id];
  const raw = (typeof entry === 'string' ? entry : entry?.text) ?? animal.name;
  return raw.replace(/[，,、。；;！!？?（）()\s]/g, '');
}

/** 失败码 → 人类可读说明（支持 ZH_TONE:... 这类动态码）。 */
function explainFailure(code) {
  if (code.startsWith('ZH_TONE:')) return `读音问题：${code.slice('ZH_TONE:'.length)}`;
  return FAILURE_TEXT[code] ?? code;
}

const fmtHz = (v) => (Number.isFinite(v) ? v.toFixed(0) : '-');
const fmtSec = (v) => (Number.isFinite(v) ? v.toFixed(2) : '-');

function printDetail(result) {
  const d = result.detail;
  console.log(
    `    总时长 ${fmtSec(d.totalDuration)}s · 浊音有效率 ${(d.voicedRatio * 100).toFixed(0)}% · 原始发声段 ${d.utterances.length}`,
  );
  // 只展示合并后的中文段/英文段，与判定口径一致（原始细段会因两词英文而多出几段）。
  for (const [role, u] of [['中文', d.zh], ['英文', d.en]]) {
    if (!u) continue;
    console.log(
      `      ${role}: ${fmtSec(u.t0)}-${fmtSec(u.t1)}s(${fmtSec(u.duration)}s) ` +
        `F0 ${fmtHz(u.min)}-${fmtHz(u.max)} 起伏${fmtHz(u.spread)}Hz ${u.semitones >= 0 ? '+' : ''}${u.semitones.toFixed(1)}半音`,
    );
  }
  if (d.tones) {
    const t = d.tones;
    const shown = t.parts.map((p, i) => {
      const tone = t.tones[i];
      const label = tone ? `${i + 1}字(${['', '阴平', '阳平', '上声', '去声'][tone]})` : `${i + 1}字(?)`;
      return `${label}${fmtHz(p.median)}Hz/${p.semitones >= 0 ? '+' : ''}${p.semitones.toFixed(1)}`;
    });
    console.log(`      逐字: ${shown.join('  ')}`);
  }
}

function printFixes(fixes) {
  if (!fixes || fixes.length === 0) return;
  console.log('    替代方案：');
  fixes.forEach((f, i) => {
    console.log(`      ${i + 1}) ${f.label}`);
    console.log(`         ${f.detail}`);
  });
}

function main() {
  const animals = loadAnimals();
  const overrides = loadOverrides();
  const targets = onlyAnimal ? animals.filter((a) => a.id === onlyAnimal) : animals;

  if (targets.length === 0) {
    console.error(`✗ 未找到物种 "${onlyAnimal}"`);
    process.exit(1);
  }

  if (suggestOnly) {
    if (!onlyAnimal) {
      console.error('✗ --suggest 需要同时指定物种，例如 --suggest --animal=panda');
      console.error('  （不再静默退回列表第一个物种，避免把别的物种报告误当成目标物种）');
      process.exit(1);
    }
    const animal = targets[0];
    const file = resolve(TTS_DIR, `${animal.id}.mp3`);
    console.log(`▶ 替代方案建议：${animal.name}（${animal.id}）`);
    if (!existsSync(file)) {
      console.error(`  ✗ 音频不存在：${file}`);
      console.log(`  1) 先生成音频：npm run gen:tts -- --mode=preset --roles=name --animals=${animal.id}`);
      process.exit(1);
    }
    const charText = nameText(animal, overrides);
    const result = inspectNameAudio(decodeWithFfmpeg(file), {
      animalId: animal.id,
      charText,
      expectedChars: charText.length,
    });
    console.log(`  当前判定：${result.level.toUpperCase()}`);
    result.failures.forEach((c) => console.log(`    ✗ ${explainFailure(c)}`));
    result.warnings.forEach((c) => console.log(`    ! ${WARNING_TEXT[c] ?? c}`));
    printDetail(result);
    printFixes(result.fixes);
    process.exit(0);
  }

  console.log(`▶ 名称语音质检：${targets.length} 个物种${strict ? '（strict 模式）' : ''}`);
  console.log('');

  const failed = [];
  const warned = [];
  let checked = 0;
  let missing = 0;

  for (const animal of targets) {
    const file = resolve(TTS_DIR, `${animal.id}.mp3`);
    if (!existsSync(file)) {
      missing += 1;
      continue;
    }

    const charText = nameText(animal, overrides);
    let result;
    try {
      result = inspectNameAudio(decodeWithFfmpeg(file), {
        animalId: animal.id,
        charText,
        expectedChars: charText.length,
      });
    } catch (err) {
      failed.push({ animal });
      console.log(`✗ ${animal.name}（${animal.id}）解码失败：${err.message}`);
      continue;
    }

    checked += 1;

    if (result.level === LEVEL.FAIL) {
      failed.push({ animal });
      console.log(`✗ ${animal.name}（${animal.id}）  朗读「${charText}」`);
      result.failures.forEach((c) => console.log(`    ✗ ${explainFailure(c)}`));
      result.warnings.forEach((c) => console.log(`    ! ${WARNING_TEXT[c] ?? c}`));
      if (verbose) printDetail(result);
      printFixes(result.fixes);
      continue;
    }

    if (result.level === LEVEL.WARN) {
      warned.push({ animal });
      console.log(`! ${animal.name}（${animal.id}）`);
      result.warnings.forEach((c) => console.log(`    ! ${WARNING_TEXT[c] ?? c}`));
      if (verbose) printDetail(result);
      continue;
    }

    if (verbose) {
      console.log(`✓ ${animal.name}（${animal.id}）  朗读「${charText}」`);
      printDetail(result);
    }
  }

  const passed = checked - failed.length - warned.length;
  console.log('');
  console.log(
    `统计：检查 ${checked} 条 · 通过 ${passed} · 警告 ${warned.length} · 失败 ${failed.length}` +
      (missing > 0 ? ` · 缺音频 ${missing}` : ''),
  );

  if (failed.length > 0) {
    console.log('');
    console.log('失败清单：' + failed.map((f) => f.animal.id).join(', '));
    process.exit(1);
  }

  if (strict && warned.length > 0) {
    console.log('');
    console.log('strict 模式下警告也视为失败：' + warned.map((w) => w.animal.id).join(', '));
    process.exit(1);
  }

  const unrecognized = targets.filter((a) => {
    const t = nameText(a, overrides);
    return [...t].some((ch) => !TONE_TABLE[ch]);
  });
  if (unrecognized.length > 0 && verbose) {
    console.log('');
    console.log(
      `注：${unrecognized.length} 个物种含未收录声调的字，读音判据会自动跳过这些字：` +
        unrecognized.map((a) => a.id).join(', '),
    );
  }

  console.log('');
  const threshold =
    `中文段 ${MEASURED.zhDuration.min}-${MEASURED.zhDuration.max}s、` +
    `英文段 F0 起伏 ≥${MEASURED.enMinF0Spread}Hz、浊音有效率 ≥${(MEASURED.minVoicedRatio * 100).toFixed(0)}%`;
  if (warned.length > 0) {
    // 不要在有警告时声称「全部通过」，否则与上面的统计自相矛盾。
    console.log(`⚠ 无硬性失败，但有 ${warned.length} 条带警告，建议按提示人工复听（阈值：${threshold}）`);
  } else {
    console.log(`✓ 全部通过（阈值：${threshold}）`);
  }
  process.exit(0);
}

main();
