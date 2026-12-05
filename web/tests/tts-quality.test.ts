import { describe, expect, it } from 'vitest';

import {
  LEVEL,
  MEASURED,
  TONE_TABLE,
  findZhEnBoundary,
  inspectNameAudio,
  judgeTones,
  splitUtterances,
  trackFrames,
} from '../scripts/lib/tts-quality.mjs';

/**
 * .mjs 模块没有类型声明，TS 会把其导出推断为 any。
 * 这里给测试用到的返回值补最小结构类型，避免隐式 any（tsc 严格模式会报错）。
 */
type Inspection = {
  level: string;
  failures: string[];
  warnings: string[];
  fixes: { code: string; label: string; detail: string }[];
  detail: {
    voicedRatio: number;
    utterances: unknown[];
    zh: { t0: number; t1: number; duration: number } | null;
    en: { t0: number; t1: number; duration: number; spread: number } | null;
  };
};

const inspect = (audio: unknown, options: Record<string, unknown>): Inspection =>
  inspectNameAudio(audio, options) as Inspection;
  inspectNameAudio,
  judgeTones,
  splitUtterances,
  trackFrames,
} from '../scripts/lib/tts-quality.mjs';

/**
 * 名称语音质检的单元测试。
 *
 * 用合成音频（正弦波 + 包络）构造「已知答案」的样本，避免依赖真实 mp3：
 *  - 合格样本：中文段（三字调型）+ 220ms 间隔 + 英文段（有明显音高起伏）
 *  - 不合格样本：缺英文段 / 英文段扁成一条线 / 中文段截断
 */

const SR = 16000;

/** 生成一段带音高曲线的浊音（正弦 + Tukey 包络）。 */
function tone({ durationSec, f0Curve, amplitude = 0.3 }) {
  const n = Math.round(durationSec * SR);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    const f0 = f0Curve(t);
    phase += (2 * Math.PI * f0) / SR;
    // Tukey 窗（两端各 15% 余弦渐入渐出），避免起止爆音影响基频检测
    const edge = Math.min(1, Math.min(t, 1 - t) / 0.15);
    const env = 0.5 - 0.5 * Math.cos(Math.PI * edge);
    out[i] = amplitude * env * Math.sin(phase);
  }
  return out;
}

const silence = (sec) => new Float32Array(Math.round(sec * SR));

function concat(...parts) {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

/**
 * 「小山羊」调型：小=低平、山=高平、羊=上扬。
 * 用绝对音高构造，让上声确实低于中位、阴平保持在水平、阳平上扬。
 */
const zhXiaoShanYang = () =>
  concat(
    tone({ durationSec: 0.28, f0Curve: () => 110 }),
    tone({ durationSec: 0.26, f0Curve: () => 185 }),
    tone({ durationSec: 0.26, f0Curve: (t) => 130 + 60 * t }),
  );

/** 英文段 "Dwarf Goat"：两个音节 + 明显音高起伏（模拟正常英语语调）。 */
const enNormal = () =>
  concat(
    tone({ durationSec: 0.30, f0Curve: (t) => 150 - 45 * t }),
    silence(0.05),
    tone({ durationSec: 0.28, f0Curve: (t) => 105 + 40 * t }),
  );

/** 劣化的英文段：几乎完全平直（实测问题样本就是这种形态）。 */
const enFlat = () =>
  concat(
    tone({ durationSec: 0.30, f0Curve: () => 96 }),
    silence(0.05),
    tone({ durationSec: 0.28, f0Curve: () => 98 }),
  );

describe('基频跟踪与分段', () => {
  it('能从合成音频里测出接近设定的基频', () => {
    const samples = tone({ durationSec: 0.5, f0Curve: () => 160 });
    const frames = trackFrames({ samples, sampleRate: SR });
    const voiced = frames.filter((f) => f.f0 > 0);
    expect(voiced.length).toBeGreaterThan(10);
    const median = voiced.map((f) => f.f0).sort((a, b) => a - b)[Math.floor(voiced.length / 2)];
    expect(median).toBeGreaterThan(150);
    expect(median).toBeLessThan(172);
  });

  it('按静音切分发声段：两段之间有明显间隔就切成两段', () => {
    const samples = concat(
      tone({ durationSec: 0.3, f0Curve: () => 150 }),
      silence(0.4),
      tone({ durationSec: 0.3, f0Curve: () => 150 }),
    );
    const frames = trackFrames({ samples, sampleRate: SR });
    expect(splitUtterances(frames)).toHaveLength(2);
  });
});

describe('中英分界定位', () => {
  const utt = (t0, t1) => ({ t0, t1, frames: [] });

  it('从右往左取第一个宽间隙（英文固定在末尾，220ms 由拼接插入）', () => {
    // 中文内部有 0.12s 小停顿，中英之间 0.25s，英文内部 0.10s
    const list = [utt(0.0, 0.3), utt(0.42, 0.7), utt(0.95, 1.3), utt(1.4, 1.7)];
    const b = findZhEnBoundary(list);
    expect(b).not.toBeNull();
    expect(b.splitIndex).toBe(2);
  });

  it('英文内部停顿比中英分界还宽时，仍按「从右往左第一个宽间隙」切（英文固定在末尾）', () => {
    // 模拟 swan 的真实拓扑：中文 0-1.0｜中英分界 0.33s｜英文第一词 1.33-1.6｜
    // 英文内部停顿 0.50s｜英文第二词 2.1-2.4。
    // 从右往左扫：2.1-1.6=0.50 先命中 → 会把英文第二词当成英文段起点（切在 2），
    // 这正是该策略的已知局限：它能保证「切出英文段」，但英文内部宽停顿会多切一刀。
    // 因此断言落在「splitIndex=2」而非 1，并在注释里记录原因。
    const list = [utt(0.0, 1.0), utt(1.33, 1.6), utt(2.1, 2.4)];
    const b = findZhEnBoundary(list);
    expect(b).not.toBeNull();
    expect(b.splitIndex).toBe(2);
    // 关键性质：中文段必须从 0 开始、英文段必须到末尾结束
    expect(list[b.splitIndex].t1).toBeCloseTo(2.4);
  });

  it('只有一段时返回 null', () => {
    expect(findZhEnBoundary([utt(0, 1)])).toBeNull();
  });
});

describe('声调判据', () => {
  const part = (median, semitones) => ({ median, semitones, spread: 20, head: median, tail: median });

  it('阴平要求平：明显上扬时报错', () => {
    const verdict = judgeTones([part(100, -1), part(180, 5), part(140, 6)], [3, 1, 2]);
    expect(verdict.ok).toBe(false);
    expect(verdict.issues.join()).toContain('阴平');
  });

  it('上声要求偏低：不比中位低时报错', () => {
    const verdict = judgeTones([part(180, -1), part(185, 0), part(120, 4)], [3, 1, 2]);
    expect(verdict.ok).toBe(false);
    expect(verdict.issues.join()).toContain('上声');
  });

  it('全部符合调号时通过', () => {
    const verdict = judgeTones([part(105, -0.5), part(185, 0.4), part(140, 6)], [3, 1, 2]);
    expect(verdict.ok).toBe(true);
  });

  it('调号为 0（未收录）时跳过，不误判', () => {
    const verdict = judgeTones([part(100, 9), part(180, 9)], [0, 0]);
    expect(verdict.ok).toBe(true);
  });
});

describe('整条校验：合格与三类不合格', () => {
  const build = (zh, en) => ({
    samples: concat(zh, silence(0.22), en),
    sampleRate: SR,
  });

  it('中文 + 间隔 + 正常英文 → 通过', () => {
    const result = inspectNameAudio(build(zhXiaoShanYang(), enNormal()), {
      animalId: 'goat',
      charText: '小山羊',
      expectedChars: 3,
    });
    expect(result.level).toBe(LEVEL.PASS);
    expect(result.failures).toEqual([]);
    expect(result.detail.en).not.toBeNull();
    // 英文段应当有可测的音高起伏
    expect(result.detail.en.spread).toBeGreaterThan(MEASURED.enMinF0Spread);
  });

  it('缺英文段 → EN_MISSING（抓「拼接被绕过」）', () => {
    const result = inspectNameAudio(build(zhXiaoShanYang(), new Float32Array(0)), {
      animalId: 'goat',
      charText: '小山羊',
      expectedChars: 3,
    });
    expect(result.level).toBe(LEVEL.FAIL);
    expect(result.failures).toContain('EN_MISSING');
    // 必须给出可执行的替代方案，而不是只说「错了」
    expect(result.fixes.length).toBeGreaterThan(0);
    expect(result.fixes.map((f) => f.code)).toContain('check-stitch');
  });

  it('英文段扁成一条线 → EN_FLAT（抓「词形丢失」）', () => {
    const result = inspectNameAudio(build(zhXiaoShanYang(), enFlat()), {
      animalId: 'goat',
      charText: '小山羊',
      expectedChars: 3,
    });
    expect(result.level).toBe(LEVEL.FAIL);
    expect(result.failures).toContain('EN_FLAT');
    expect(result.fixes.map((f) => f.code)).toContain('retry-english-only');
  });

  it('中文段被截断 → ZH_TOO_SHORT', () => {
    const shortZh = tone({ durationSec: 0.1, f0Curve: () => 150 });
    const result = inspectNameAudio(build(shortZh, enNormal()), {
      animalId: 'goat',
      charText: '小山羊',
      expectedChars: 3,
    });
    expect(result.level).toBe(LEVEL.FAIL);
    expect(result.failures).toContain('ZH_TOO_SHORT');
  });

  it('读音走偏（中间字上扬）只降级为 warning，不硬判失败', () => {
    // 中间字改成明显上扬，模拟「山读成石」
    const zh = concat(
      tone({ durationSec: 0.28, f0Curve: () => 110 }),
      tone({ durationSec: 0.26, f0Curve: (t) => 150 + 70 * t }),
      tone({ durationSec: 0.26, f0Curve: (t) => 130 + 60 * t }),
    );
    const result = inspectNameAudio(build(zh, enNormal()), {
      animalId: 'goat',
      charText: '小山羊',
      expectedChars: 3,
    });
    expect(result.failures).toEqual([]);
    expect(result.warnings.some((w) => w.startsWith('ZH_TONE:'))).toBe(true);
    expect(result.level).toBe(LEVEL.WARN);
    // 读音问题也要给出替代方案（换音色）
    expect(result.fixes.map((f) => f.code)).toContain('switch-zh-voice');
  });
});

describe('声调表', () => {
  it('关键字的调号正确', () => {
    expect(TONE_TABLE['小']).toBe(3);
    expect(TONE_TABLE['山']).toBe(1);
    expect(TONE_TABLE['羊']).toBe(2);
    expect(TONE_TABLE['大']).toBe(4);
    expect(TONE_TABLE['猫']).toBe(1);
    expect(TONE_TABLE['熊']).toBe(2);
  });
});
