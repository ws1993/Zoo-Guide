import { CALL_VOLUME } from './plan';

/**
 * 叫声录音播放器。
 *
 * 复用单个 HTMLAudioElement，避免每次点击都新建媒体对象；
 * 通过 AbortSignal 支持取消（再次点击 / 切歌 / 关闭声音）。
 */

export type ClipStatus = 'done' | 'cancelled' | 'error';

export interface ClipPlayer {
  play(url: string, signal: AbortSignal): Promise<ClipStatus>;
  /** 立即停止当前播放（幂等）。 */
  stop(): void;
}

let element: HTMLAudioElement | null = null;

function audioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') return null;
  if (!element) {
    element = new Audio();
    element.preload = 'auto';
    element.volume = CALL_VOLUME;
  }
  return element;
}

export const browserClips: ClipPlayer = {
  play(url, signal) {
    const audio = audioElement();
    if (!audio) return Promise.resolve('error');

    return new Promise<ClipStatus>((resolve) => {
      const cleanup = () => {
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('error', onError);
        signal.removeEventListener('abort', onAbort);
      };
      const onEnded = () => {
        cleanup();
        resolve('done');
      };
      const onError = () => {
        cleanup();
        resolve('error');
      };
      const onAbort = () => {
        cleanup();
        audio.pause();
        resolve('cancelled');
      };

      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);
      signal.addEventListener('abort', onAbort, { once: true });

      // 换源后重播：currentTime 归零，避免沿用上一首的播放位置。
      if (audio.src !== new URL(url, window.location.href).href) {
        audio.src = url;
      }
      audio.currentTime = 0;

      void audio.play().catch(() => {
        // 浏览器拒绝播放（自动播放策略 / 媒体解码失败）时进入降级，不抛给 UI。
        cleanup();
        resolve('error');
      });
    });
  },

  stop() {
    if (!element) return;
    element.pause();
    element.currentTime = 0;
  },
};

export function getClipPlayer(): ClipPlayer {
  return browserClips;
}