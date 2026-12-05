/**
 * 名称语音质检：判断「读音是否正确」与「音频是否完整」，并给出替代方案。
 *
 * 设计约束（重要）：
 *  - 纯逻辑，不依赖网络、不依赖浏览器；音频解码交给调用方注入的 decode 函数
 *    （CLI 侧用 ffmpeg，测试侧用合成正弦波），便于单测。
 *  - 阈值全部来自实测校准（见 MEASURED 注释），不是拍脑袋。
 *
 * 判定分三层，逐层收窄：
 *  1) 完整性（integrity）：段数、时长是否达标 —— 抓「英文段丢失」「某段被截断」
 *  2) 音质（quality）：浊音有效率 —— 抓「削波 / 闷音 / 语流断裂」
 *  3) 读音（pronunciation）：逐字基频形态 —— 抓「声调走偏」（如山读成上扬的石）
 *
 * 因为 TTS 合成有随机性，判为不合格时 bestFix 会给出可执行的替代路径，
 * 而不是只说「错了」。
 */

/** 一个音节的基频摘要。 */
export const HOP_SEC = 0.010;
export const WIN_SEC = 0.040;

/** 判定结论。 */
export const LEVEL = Object.freeze({
  PASS: 'pass',
  WARN: 'warn',
  FAIL: 'fail',
});

/**
 * 实测校准值（来源：本仓库真实音频，含合格与不合格样本）。
 *
 * 中文段（三字名「小山羊」）：
 *   合格 m4：中文段 0.22–0.97s，段内 F0 93–187Hz
 *   不合格：中间字读成上扬（拱形）或与相邻字挤在同一高度
 * 英文段（"Dwarf Goat"）：
 *   合格 e1：0.60s，F0 起伏 32Hz（103→91→80→76）
 *   不合格：32 帧几乎平在 95–105Hz（跨度仅 ~10Hz）→ 词形丢失
 *   丢弃：缺英文段（只有 1 段浊音）
 */
export const MEASURED = Object.freeze({
  /** 中文段时长合理区间（秒）。三字名约 0.5–1.15s。 */
  zhDuration: { min: 0.35, max: 1.6 },
  /** 英文段时长合理区间（秒）。两个词约 0.35–1.2s。 */
  enDuration: { min: 0.25, max: 1.6 },
  /**
   * 英文段 F0 起伏下限（Hz）：低于此值判为「扁成一条线 / 词形丢失」。
   * 校准依据（全量 62 条实测）：正常英文段起伏中位数 31Hz；出现问题的那条仅 10Hz。
   * 取 15 作为分界：既能抓住 ~10Hz 的平线劣化，又不误伤 16-22Hz 的正常偏窄样本。
   */
  enMinF0Spread: 15,
  /** 每个汉字的基准时长（秒），用于估中文段应有长度、辅助定位中英分界。 */
  zhSecPerChar: 0.26,
  /** 音质：有能量帧里能检出基频的比例下限。 */
  minVoicedRatio: 0.35,
  /** 中文段内部静音断点：超过此长度的空洞视为语流断裂（秒）。 */
  maxInternalGap: 0.22,
  /** 阴平「山」段内允许的最大起伏（半音）。超过即视为读成上扬/下降。 */
  levelToneMaxSemitones: 2.6,
  /** 阳平「羊」段内应有上扬（半音）。低于此值视为没升起。 */
  risingToneMinSemitones: 1.5,
  /** 前字（上声/半三声）应低于后两字的音高差（Hz）。 */
  lowStartMinDrop: 10,
});

/* ------------------------------------------------------------------ *
 * 音频解码（调用方注入）
 * ------------------------------------------------------------------ */

/**
 * @typedef {Object} DecodedAudio
 * @property {Float32Array} samples 单声道样本，[-1,1]
 * @property {number} sampleRate
 */

/**
 * @typedef {(filePath: string) => Promise<DecodedAudio>} Decoder
 */

/* ------------------------------------------------------------------ *
 * 基频跟踪（YIN），与 scripts/lib 内其他分析口径一致
 * ------------------------------------------------------------------ */

function yinFrame(seg, sr, fmin = 70, fmax = 380, thresh = 0.15) {
  const tauMin = Math.max(2, Math.floor(sr / fmax));
  const tauMax = Math.min(Math.floor(sr / fmin), seg.length - 2);
  if (tauMax <= tauMin) return { f0: 0, aperiodicity: 1 };

  let mean = 0;
  for (let i = 0; i < seg.length; i += 1) mean += seg[i];
  mean /= seg.length;

  const span = seg.length - tauMax;
  const d = new Float64Array(tauMax + 1);
  for (let tau = tauMin; tau <= tauMax; tau += 1) {
    let sum = 0;
    for (let i = 0; i < span; i += 1) {
      const diff = (seg[i] - mean) - (seg[i + tau] - mean);
      sum += diff * diff;
    }
    d[tau] = sum;
  }

  const cmnd = new Float64Array(tauMax + 1).fill(1);
  let acc = 0;
  for (let tau = 1; tau <= tauMax; tau += 1) {
    acc += d[tau];
    cmnd[tau] = acc > 0 ? (d[tau] * tau) / acc : 1;
  }

  let best = -1;
  for (let tau = tauMin + 1; tau < tauMax; tau += 1) {
    if (cmnd[tau] < thresh && cmnd[tau] <= cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1]) {
      best = tau;
      break;
    }
  }
  if (best < 0) {
    let min = Infinity;
    for (let tau = tauMin; tau < tauMax; tau += 1) {
      if (cmnd[tau] < min) {
        min = cmnd[tau];
        best = tau;
      }
    }
    if (cmnd[best] > 0.45) return { f0: 0, aperiodicity: cmnd[best] };
  }

  let shift = 0;
  if (best > 0 && best < tauMax) {
    const a = cmnd[best - 1];
    const b = cmnd[best];
    const c = cmnd[best + 1];
    const den = 2 * (2 * b - a - c);
    if (Math.abs(den) > 1e-12) shift = Math.max(-0.5, Math.min(0.5, (c - a) / den));
  }
  return { f0: sr / (best + shift), aperiodicity: cmnd[best] };
}

/**
 * 逐帧基频 + 能量。
 * @returns {{t:number, f0:number, rms:number}[]}
 */
export function trackFrames({ samples, sampleRate }) {
  const win = Math.max(16, Math.round(sampleRate * WIN_SEC));
  const hop = Math.max(8, Math.round(sampleRate * HOP_SEC));
  const frames = [];
  for (let start = 0; start + win <= samples.length; start += hop) {
    let rms = 0;
    for (let i = start; i < start + win; i += 1) rms += samples[i] * samples[i];
    rms = Math.sqrt(rms / win);
    if (rms < 0.008) {
      frames.push({ t: start / sampleRate, f0: 0, rms });
      continue;
    }
    const seg = samples.subarray(start, start + win);
    const { f0 } = yinFrame(seg, sampleRate);
    frames.push({ t: start / sampleRate, f0, rms });
  }
  return frames;
}

/* ------------------------------------------------------------------ *
 * 分段与测量
 * ------------------------------------------------------------------ */

const semitones = (from, to) => (from > 0 && to > 0 ? 12 * Math.log2(to / from) : 0);

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * 把浊音切成发声段（段间静音超过 gapSec 断开）。
 * @returns {{t0:number,t1:number,frames:{t:number,f0:number}[]}[]}
 */
export function splitUtterances(frames, { gapSec = 0.15, minFrames = 4 } = {}) {
  const peak = frames.reduce((max, f) => Math.max(max, f.rms), 0);
  const thr = peak * 0.08;
  const voiced = frames.filter((f) => f.f0 > 0 && f.rms > thr);

  const groups = [];
  let current = [];
  let prevT = null;
  for (const frame of voiced) {
    if (current.length > 0 && prevT !== null && frame.t - prevT > gapSec) {
      groups.push(current);
      current = [];
    }
    current.push({ t: frame.t, f0: frame.f0 });
    prevT = frame.t;
  }
  if (current.length > 0) groups.push(current);

  return groups
    .filter((g) => g.length >= minFrames)
    .map((g) => ({ t0: g[0].t, t1: g[g.length - 1].t, frames: g }));
}

/**
 * 找出中文段与英文段的分界。
 *
 * 可靠锚点：gen-tts 的 stitchTwoClips 把英文段固定在**整条音频末尾**，
 * 并在中文与英文之间硬插 gapMs（默认 220ms）静音。因此从右往左找第一个
 * 宽度 >= minGap 的间隙，就是中英分界 —— 这比「最大间隙」稳（swan 的英文
 * 内部停顿 0.50s 比中英分界 0.33s 还大，用最大间隙会切错）。
 *
 * 实测：全部 62 条存量音频都能用该规则切出英文段。
 *
 * @returns {{splitIndex:number, gap:number} | null} 右侧首段的序号；无宽间隙返回 null
 */
export function findZhEnBoundary(utterances, { minGap = 0.22 } = {}) {
  if (utterances.length < 2) return null;
  for (let i = utterances.length - 1; i >= 1; i -= 1) {
    const gap = utterances[i].t0 - utterances[i - 1].t1;
    if (gap >= minGap) return { splitIndex: i, gap };
  }
  return null;
}

/** 按分界把发声段合并成「中文段一簇」「英文段一簇」。 */
export function groupByBoundary(utterances, boundary) {
  if (!boundary) return { zh: utterances, en: [] };
  return {
    zh: utterances.slice(0, boundary.splitIndex),
    en: utterances.slice(boundary.splitIndex),
  };
}

/** 把一簇发声段合并成一个整体（用于整体测量）。 */
export function mergeUtterances(list) {
  if (list.length === 0) return null;
  const frames = list.flatMap((u) => u.frames);
  return { t0: frames[0].t, t1: frames[frames.length - 1].t, frames };
}

/** 单个发声段的声学摘要。 */
export function summarizeUtterance(utterance) {
  const fs = utterance.frames.map((f) => f.f0);
  const quarter = Math.max(1, Math.floor(fs.length / 4));
  const head = fs.slice(0, quarter).reduce((a, b) => a + b, 0) / quarter;
  const tail = fs.slice(-quarter).reduce((a, b) => a + b, 0) / quarter;
  const min = Math.min(...fs);
  const max = Math.max(...fs);
  return {
    t0: utterance.t0,
    t1: utterance.t1,
    duration: utterance.t1 - utterance.t0,
    frames: fs.length,
    /** 原始逐帧数据，供逐字声调判据使用。 */
    frameList: utterance.frames,
    head,
    tail,
    median: median(fs),
    min,
    max,
    spread: max - min,
    semitones: semitones(head, tail),
    /** 段内静音空洞（秒），用于识别语流断裂。 */
    gaps: internalGaps(utterance),
  };
}
function internalGaps(utterance) {
  const gaps = [];
  for (let i = 1; i < utterance.frames.length; i += 1) {
    const delta = utterance.frames[i].t - utterance.frames[i - 1].t;
    if (delta > MEASURED.maxInternalGap) gaps.push(delta);
  }
  return gaps;
}

/* ------------------------------------------------------------------ *
 * 读音判据：按「逐字」检查声调形态
 * ------------------------------------------------------------------ */

/** 拼音声调表：只收需要校验的字，值 = 调号（1 阴平 / 2 阳平 / 3 上声 / 4 去声）。 */
export const TONE_TABLE = Object.freeze({
  小: 3, 大: 4, 山: 1, 羊: 2, 灰: 1, 狼: 2, 赤: 4, 狐: 2, 貉: 2, 豺: 2, 狗: 3, 獾: 1,
  熊: 2, 猫: 1, 虎: 3, 豹: 4, 金: 1, 钱: 2, 猞: 1, 猁: 4, 黑: 1, 白: 2,
  丹: 1, 顶: 3, 鹤: 4, 蓝: 2, 孔: 3, 雀: 4, 刚: 1, 鹦: 1, 鹉: 3, 雕: 1, 鸮: 1,
  火: 3, 烈: 4, 鸟: 3, 考: 3, 拉: 1, 二: 4, 趾: 3, 树: 4, 懒: 3,
  川: 1, 丝: 1, 猴: 2, 猕: 2, 猩: 1, 红: 2, 毛: 2, 长: 2, 臂: 4, 猿: 2,
  环: 2, 尾: 3, 松: 1, 鼠: 3, 驼: 2, 梅: 2, 花: 1, 鹿: 4, 麋: 2, 垂: 2,
  耳: 3, 兔: 4, 豚: 2, 袋: 4, 鸸: 2, 鹋: 2, 葵: 2, 凤: 4, 头: 2, 非: 1,
  洲: 1, 狮: 1, 斑: 1, 马: 3, 颈: 3, 象: 4, 河: 2, 犀: 1, 鸵: 2,
  细: 4, 水: 3, 獭: 3, 海: 3, 泽: 2, 巨: 4, 蜥: 1, 企: 3, 鹅: 2,
  疣: 2, 鼻: 2, 天: 1, 鸳: 1, 鸯: 1, 鹈: 2, 鹕: 2, 扬: 2, 子: 3, 鳄: 4,
  甸: 4, 蟒: 3, 亚: 4, 达: 2, 伯: 2, 龟: 1, 高: 1, 冠: 1, 变: 4,
  色: 4, 龙: 2, 眼: 3, 镜: 4, 蛇: 2, 刺: 4, 猬: 4, 双: 1, 峰: 1,
});

/**
 * 按调号判定实测调型是否合理。
 * 只用两个稳健特征，避免过拟合：阴平必须平；上声必须偏低；阳平/去声必须走出音高变化。
 */
export function judgeTones(parts, tones) {
  const issues = [];
  const medianOfMedians = median(parts.map((p) => p.median));

  for (let i = 0; i < parts.length; i += 1) {
    const tone = tones[i];
    if (!tone) continue;
    const p = parts[i];
    if (tone === 1 && Math.abs(p.semitones) > MEASURED.levelToneMaxSemitones) {
      issues.push(`第${i + 1}字阴平读成了${p.semitones > 0 ? '上扬' : '下降'}`);
    }
    if (tone === 3 && p.median > medianOfMedians - MEASURED.lowStartMinDrop * 0.5) {
      issues.push(`第${i + 1}字上声不够低`);
    }
    if ((tone === 2 || tone === 4) && Math.abs(p.semitones) < MEASURED.risingToneMinSemitones) {
      issues.push(`第${i + 1}字${tone === 2 ? '阳平' : '去声'}走向太平`);
    }
  }
  return { ok: issues.length === 0, issues };
}

/** 把中文段按字数等分，逐字测量基频形态。 */
export function measureChars(zh, charCount) {
  if (!Number.isInteger(charCount) || charCount < 2 || charCount > 6) return null;
  if (Math.floor((zh.t1 - zh.t0) / 0.05) < charCount * 2) return null;

  const span = zh.t1 - zh.t0;
  const parts = [];
  for (let k = 0; k < charCount; k += 1) {
    const a = zh.t0 + (k * span) / charCount;
    const b = zh.t0 + ((k + 1) * span) / charCount;
    const fs = zh.frameList.filter((f) => f.t >= a && f.t <= b).map((f) => f.f0);
    if (fs.length < 3) return null;
    const quarter = Math.max(1, Math.floor(fs.length / 4));
    const head = fs.slice(0, quarter).reduce((x, y) => x + y, 0) / quarter;
    const tail = fs.slice(-quarter).reduce((x, y) => x + y, 0) / quarter;
    parts.push({
      median: median(fs),
      head,
      tail,
      spread: Math.max(...fs) - Math.min(...fs),
      semitones: semitones(head, tail),
    });
  }
  return parts;
}

/* ------------------------------------------------------------------ *
 * 替代方案建议
 * ------------------------------------------------------------------ */

/**
 * 依据失败类型给出可执行的替代路径（按成本从低到高排序）。
 * @param {string[]} failures 失败码集合
 * @param {{animalId:string, zhVoice?:string, hasVoiceOverride?:boolean}} ctx
 */
export function suggestFixes(codes, ctx = {}) {
  const animal = ctx.animalId ?? '<id>';
  const out = [];
  const has = (code) => codes.includes(code);

  if (has('EN_MISSING') || has('EN_TOO_SHORT') || has('EN_FLAT')) {
    out.push({
      code: 'retry-english-only',
      label: '只重采英文段（中文保持不动）',
      detail:
        '英文段（Dean）偶发合成劣化（音高扁成一条线）。用 scripts/check-tts.mjs --suggest 采样多条英文，' +
        '挑 F0 起伏达标的那条与现有中文段按 stitchTwoClips 重新拼接，中文无需改动。',
    });
  }

  if (codes.some((f) => f.startsWith('ZH_TONE:'))) {
    out.push({
      code: 'switch-zh-voice',
      label: '换该物种的中文音色（不改文本，保住连读）',
      detail:
        `在 scripts/tts-pronunciation.json 给 ${animal} 加 "voice" 覆盖（如 {"voice":"Milo"}），` +
        '再 npm run gen:tts -- --mode=preset --roles=name --animals=' + animal + ' --force。' +
        '注意不要用插入逗号断字的方式修调型，那会破坏连读。',
    });
    if (!ctx.hasVoiceOverride) {
      out.push({
        code: 'try-voice-candidates',
        label: '同文本扫描多个音色择优',
        detail: 'scripts/check-tts.mjs --suggest --animal=' + animal + ' 会按调型打分排出候选音色。',
      });
    }
  }

  if (has('ZH_TOO_LONG') || has('ZH_TOO_SHORT')) {
    out.push({
      code: 'adjust-duration',
      label: '调整断句或去掉句末标点',
      detail:
        '句末「。」会让引擎拖长；改 tts-pronunciation.json 的 text 去掉句号可缩短。' +
        '反向则保留句号或改用顿号分句。',
    });
  }

  if (has('QUALITY_LOW')) {
    out.push({
      code: 'resample',
      label: '重新采样（TTS 有随机性）',
      detail: '同一参数多次合成质量不同，直接加 --force 重跑，check-tts 会自动筛。',
    });
  }

  if (has('EN_MISSING') || has('ZH_MISSING')) {
    out.push({
      code: 'check-stitch',
      label: '核对双段拼接是否走的是正规流程',
      detail:
        '名称语音必须是「中文段 + 220ms 间隔 + 英文段」拼接产物。' +
        '若只有一段浊音，说明拼接被绕过（例如直接把单段中文覆盖进 public/）。',
    });
  }

  if (out.length === 0) {
    out.push({
      code: 'manual',
      label: '人工试听确认',
      detail: '自动判据未定位到具体原因，建议试听后人工判断。',
    });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * 主校验入口
 * ------------------------------------------------------------------ */

/**
 * 校验一条名称语音。
 *
 * @param {DecodedAudio} audio 解码后的音频
 * @param {Object} [options]
 * @param {string} [options.animalId]
 * @param {'zh'|'en'} [options.expectFirst] 首段应为中文还是英文（名称语音固定中文在前）
 * @param {boolean} [options.requireEnglish] 是否要求存在英文段
 * @param {boolean} [options.checkTones] 是否按三字名做声调判据
 * @param {number} [options.expectedChars] 名称字数，用于决定是否启用声调判据
 * @returns {{level:string, failures:string[], warnings:string[], detail:Object, fixes:Object[]}}
 */
export function inspectNameAudio(audio, options = {}) {
  const {
    animalId = '<id>',
    requireEnglish = true,
    checkTones = true,
    expectedChars,
    charText,
  } = options;

  const frames = trackFrames(audio);
  const peakRms = frames.reduce((m, f) => Math.max(m, f.rms), 0);
  const loudFrames = frames.filter((f) => f.rms > peakRms * 0.15);
  const voicedRatio =
    loudFrames.length === 0 ? 0 : loudFrames.filter((f) => f.f0 > 0).length / loudFrames.length;

  const utterances = splitUtterances(frames);
  const allSummaries = utterances.map(summarizeUtterance);

  const failures = [];
  const warnings = [];

  if (allSummaries.length === 0) {
    failures.push('ZH_MISSING');
    return {
      level: LEVEL.FAIL,
      failures,
      warnings,
      detail: { utterances: [], voicedRatio, zh: null, en: null, tones: null },
      fixes: suggestFixes(failures, { animalId }),
    };
  }

  // 按「最大间隙」定位中文段/英文段分界，而不是简单取第 1/第 2 段：
  // 两词英文（Grey Wolf / Dwarf Goat）内部也会有短停顿，会被拆成多段。
  const boundary = findZhEnBoundary(utterances, { charCount: expectedChars ?? 3 });
  const { zh: zhCluster, en: enCluster } = groupByBoundary(utterances, boundary);
  const zh = summarizeUtterance(mergeUtterances(zhCluster));
  const en = enCluster.length > 0 ? summarizeUtterance(mergeUtterances(enCluster)) : null;

  // 1) 完整性
  //    期望时长随字数伸缩：单字名（貉/豺）本来就短，不能按三字名的标准卡。
  const charCount = expectedChars ?? Math.max(1, Math.round(zh.duration / MEASURED.zhSecPerChar));
  const zhMin = Math.min(MEASURED.zhDuration.min, charCount * MEASURED.zhSecPerChar * 0.55);
  if (zh.duration < zhMin) failures.push('ZH_TOO_SHORT');
  else if (zh.duration > MEASURED.zhDuration.max) warnings.push('ZH_TOO_LONG');

  if (requireEnglish) {
    if (!en) failures.push('EN_MISSING');
    else if (en.spread < MEASURED.enMinF0Spread) failures.push('EN_FLAT');
    else if (en.duration < MEASURED.enDuration.min) warnings.push('EN_TOO_SHORT');
    else if (en.duration > MEASURED.enDuration.max) warnings.push('EN_TOO_LONG');
  }

  // 2) 音质
  if (voicedRatio < MEASURED.minVoicedRatio) failures.push('QUALITY_LOW');

  // 语流断裂
  if (zh.gaps.length > 0) {
    warnings.push('ZH_HAS_GAP');
  }

  // 3) 读音（声调）：按该词自身的拼音调号判定。
  //    注意：把中文段按字数「等分」只是近似定位（各字实际时长不等），
  //    因此声调结论一律降级为 warning —— 用于提示人工复听，不作为硬性失败。
  const chars = charCount;
  let toneReport = null;
  if (checkTones && charText) {
    const toneList = [...charText].map((ch) => TONE_TABLE[ch] ?? 0);
    const known = toneList.filter((t) => t > 0).length;
    // 至少认清一半的字才判定，否则样本太小、结论不可信
    if (known >= Math.ceil(toneList.length / 2)) {
      const parts = measureChars(zh, charText.length);
      if (parts) {
        const verdict = judgeTones(parts, toneList);
        toneReport = { parts, tones: toneList, text: charText, ...verdict };
        for (const issue of verdict.issues) warnings.push('ZH_TONE:' + issue);
      }
    }
  }

  const level =
    failures.length > 0 ? LEVEL.FAIL : warnings.length > 0 ? LEVEL.WARN : LEVEL.PASS;

  return {
    level,
    failures,
    warnings,
    detail: {
      utterances: allSummaries,
      voicedRatio,
      zh,
      en,
      tones: toneReport,
      totalDuration: audio.samples.length / audio.sampleRate,
    },
    fixes: level === LEVEL.PASS ? [] : suggestFixes([...failures, ...warnings], { animalId }),
  };
}

/** 人类可读的失败码说明。 */
export const FAILURE_TEXT = Object.freeze({
  ZH_MISSING: '未检出中文段',
  ZH_TOO_SHORT: '中文段过短（可能被截断）',
  ZH_TOO_LONG: '中文段过长（语速拖沓）',

  EN_MISSING: '缺英文段（双段拼接被绕过或英文丢失）',
  EN_TOO_SHORT: '英文段过短（被截断）',
  EN_TOO_LONG: '英文段过长',
  EN_FLAT: '英文段音高扁成一条线（词形丢失，含混不清）',
  QUALITY_LOW: '音质差（有能量帧检不出基频，疑削波/闷音/语流断裂）',
});

export const WARNING_TEXT = Object.freeze({
  ZH_HAS_GAP: '中文段内部有明显停顿（可能断字过碎）',
  ZH_TOO_LONG: '中文段偏长（语速拖沓）',
  EN_TOO_SHORT: '英文段偏短（可能被截断）',
  EN_TOO_LONG: '英文段偏长',
});
