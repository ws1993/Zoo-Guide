import type { Animal } from '@/lib/zoo/types';

/**
 * 语音播放的纯逻辑层（无 DOM 依赖，可在 Node/Vitest 中直接测试）。
 */

/** 一段待播报的文本。 */
export interface SpeechSegment {
  readonly text: string;
  /** BCP-47 语言标签，决定使用哪套语音。 */
  readonly lang: 'zh-CN' | 'en-US';
  /** 语速（1 = 正常）。 */
  readonly rate: number;
  /** 音调（1 = 正常，童声默认 1.45）。 */
  readonly pitch?: number;
}

/** 播放通道种类。 */
export type AudioKind = 'name' | 'call' | 'kid';

/** 通道快照：同一时刻最多一个 key 处于播放态。 */
export interface AudioState {
  readonly key: string | null;
  readonly kind: AudioKind | null;
}

export const IDLE_STATE: AudioState = Object.freeze({ key: null, kind: null });

/** 名称朗读与叫声播放共用的 key 规则，供按钮判断自身是否处于播放态。 */
export function audioKey(kind: AudioKind, animalId: string): string {
  return `${kind}:${animalId}`;
}

/**
 * 名称播报序列：中文名 → 英文名。
 *
 * 两段属于同一语义单元（"读出这个名字的中英文"），因此合并在同一个按钮内顺序执行；
 * 英文段语速略慢，便于儿童跟读。英文名为空时自动退化为只播中文。
 */
export function buildNameSegments(animal: Pick<Animal, 'name' | 'en'>): readonly SpeechSegment[] {
  const name = animal.name.trim();
  const en = animal.en.trim();
  const segments: SpeechSegment[] = [];

  if (name) segments.push({ text: name, lang: 'zh-CN', rate: 1 });
  if (en) segments.push({ text: en, lang: 'en-US', rate: 0.92 });

  return segments;
}

/** 小朋友口吻介绍播报段：单段中文，支持配置音调与语速。 */
export function buildKidIntroSegments(
  text: string,
  voice: { readonly pitch: number; readonly rate: number },
): readonly SpeechSegment[] {
  const clean = text.trim();
  if (!clean) return [];
  return [{ text: clean, lang: 'zh-CN', rate: voice.rate, pitch: voice.pitch }];
}

/** 两段播报之间的自然停顿（毫秒）。 */
export const SEGMENT_GAP_MS = 180;

/** 叫声播放音量：真实录音响度不可控，统一压到 0.9 避免惊吓。 */
export const CALL_VOLUME = 0.9;

/**
 * 播放进度的量化步数。对外暴露的进度一律量化后再比较：
 * 既压掉媒体时钟逐帧抖动带来的无意义重渲染，也保证 useSyncExternalStore 快照稳定。
 */
export const PROGRESS_STEPS = 200;

/** 把 0..1 的原始进度量化到 1/PROGRESS_STEPS 精度（越界夹紧，非法值归零）。 */
export function quantizeProgress(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0;
  const clamped = Math.min(1, Math.max(0, ratio));
  return Math.round(clamped * PROGRESS_STEPS) / PROGRESS_STEPS;
}