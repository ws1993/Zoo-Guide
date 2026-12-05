import { SEGMENT_GAP_MS, type SpeechSegment } from './plan';

/**
 * Web Speech API 封装。
 *
 * 只负责"把一段文本序列念完"，不做互斥调度（那是 channel.ts 的职责）。
 * 设计要点：
 *  - 语音列表异步加载（Chrome 首次为空，需等 voiceschanged）；
 *  - 逐段串行，段间留自然停顿；
 *  - 通过 AbortSignal 支持整体取消（再次点击按钮 = 停止）。
 */

export type SpeechStatus = 'done' | 'cancelled' | 'unsupported';

/** 合成进度回调：segmentIndex 为段序号，ratio 为该段已发声比例（0..1）。 */
export type SpeechProgressHandler = (segmentIndex: number, ratio: number) => void;

export interface SpeechEngine {
  /** 当前环境是否支持语音合成。 */
  readonly supported: boolean;
  /**
   * 顺序播报多段文本。
   * onProgress 只在合成引擎给出真实发声位置（onboundary）时回调；
   * 不支持该事件的浏览器不会回调，调用方据此显示等待态，不做抢占式高亮。
   */
  speak(
    segments: readonly SpeechSegment[],
    signal: AbortSignal,
    onProgress?: SpeechProgressHandler,
  ): Promise<SpeechStatus>;
  /** 立即中断全部播报（幂等）。 */
  stop(): void;
}

function synth(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  return window.speechSynthesis ?? null;
}

export function isSpeechSupported(): boolean {
  return synth() !== null && typeof window.SpeechSynthesisUtterance === 'function';
}

/** 等待语音列表就绪（Chrome 在首次调用时可能返回空数组）。 */
function waitForVoices(timeoutMs = 1200): Promise<SpeechSynthesisVoice[]> {
  const api = synth();
  if (!api) return Promise.resolve([]);

  const existing = api.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      api.removeEventListener('voiceschanged', finish);
      resolve(api.getVoices());
    };
    api.addEventListener('voiceschanged', finish);
    window.setTimeout(finish, timeoutMs);
  });
}

/** 为语言标签挑选最合适的声音：优先同语种精确匹配、本地服务、系统默认。 */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  lang: string,
): SpeechSynthesisVoice | null {
  const target = lang.toLowerCase();
  const prefix = target.slice(0, 2);
  const candidates = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix));
  if (candidates.length === 0) return null;

  const score = (voice: SpeechSynthesisVoice): number => {
    let value = 0;
    if (voice.lang.toLowerCase() === target) value += 4;
    if (voice.localService) value += 2;
    if (voice.default) value += 1;
    return value;
  };

  return [...candidates].sort((a, b) => score(b) - score(a))[0] ?? null;
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** 播报单段文本；onend / onerror 都视为结束，避免悬挂的 Promise 卡住队列。 */
function utterOnce(
  api: SpeechSynthesis,
  segment: SpeechSegment,
  voice: SpeechSynthesisVoice | null,
  signal: AbortSignal,
  index: number,
  onProgress?: SpeechProgressHandler,
): Promise<void> {
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(segment.text);
    utterance.lang = segment.lang;
    utterance.rate = segment.rate;
    utterance.pitch = segment.pitch ?? 1;
    if (voice) utterance.voice = voice;

    const finish = () => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    };
    const onAbort = () => {
      api.cancel();
      finish();
    };

    utterance.onend = finish;
    utterance.onerror = finish;
    // 合成引擎给出的真实发声位置：只在 onboundary 上取，绝不用字数/时长估算，
    // 否则高亮会跑到声音前面（mp3 路线已由媒体时钟解决，这里同理）。
    // 不派发该事件的浏览器（如部分 iOS 内核）不会回调，调用方转为等待态。
    if (onProgress) {
      utterance.onboundary = (event) => {
        const length = segment.text.length;
        if (length === 0) return;
        const charLength = typeof event.charLength === 'number' ? event.charLength : 0;
        const spoken = event.charIndex + charLength;
        onProgress(index, Math.min(1, Math.max(0, spoken / length)));
      };
    }
    signal.addEventListener('abort', onAbort, { once: true });
    api.speak(utterance);
  });
}

export const browserSpeech: SpeechEngine = {
  get supported() {
    return isSpeechSupported();
  },

  async speak(segments, signal, onProgress) {
    const api = synth();
    if (!api || segments.length === 0) return 'unsupported';

    const voices = await waitForVoices();

    for (const [index, segment] of segments.entries()) {
      if (signal.aborted) return 'cancelled';
      if (index > 0) await delay(SEGMENT_GAP_MS, signal);
      if (signal.aborted) return 'cancelled';

      await utterOnce(api, segment, pickVoice(voices, segment.lang), signal, index, onProgress);
    }

    return signal.aborted ? 'cancelled' : 'done';
  },

  stop() {
    synth()?.cancel();
  },
};

export function getSpeechEngine(): SpeechEngine {
  return browserSpeech;
}