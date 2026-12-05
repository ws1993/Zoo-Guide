import { CALL_VOLUME } from './plan';

/**
 * 叫声录音播放器。
 *
 * 复用单个 HTMLAudioElement，避免每次点击都新建媒体对象；
 * 通过 AbortSignal 支持取消（再次点击 / 切歌 / 关闭声音）。
 */

export type ClipStatus = 'done' | 'cancelled' | 'error';

/** 播放进度回调：ratio 取自音频元素的真实媒体时钟（0..1）。 */
export type ClipProgressHandler = (ratio: number) => void;

export interface ClipPlayer {
  play(url: string, signal: AbortSignal, onProgress?: ClipProgressHandler): Promise<ClipStatus>;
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
  play(url, signal, onProgress) {
    const audio = audioElement();
    if (!audio) return Promise.resolve('error');

    return new Promise<ClipStatus>((resolve) => {
      let frame = 0;
      const unwatch = () => {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
      };
      const cleanup = () => {
        unwatch();
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('error', onError);
        audio.removeEventListener('loadedmetadata', report);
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

      /**
       * 进度的唯一来源是音频元素的真实媒体时钟（currentTime / duration），
       * 因此逐字高亮天然跟着声音走。旧实现按字数估算总时长，实测比真实音频
       * 短 26%~49%，字幕必然跑到声音前面。
       * duration 在 loadedmetadata 之前是 NaN，此时不上报，UI 显示等待态。
       */
      function report() {
        if (!onProgress) return;
        const { currentTime, duration } = audio as HTMLAudioElement;
        if (Number.isFinite(duration) && duration > 0) {
          onProgress(Math.min(1, Math.max(0, currentTime / duration)));
        }
      }
      const watch = () => {
        report();
        frame = window.requestAnimationFrame(watch);
      };

      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);
      signal.addEventListener('abort', onAbort, { once: true });

      // 换源后重播：currentTime 归零，避免沿用上一首的播放位置。
      if (audio.src !== new URL(url, window.location.href).href) {
        audio.src = url;
      }
      audio.currentTime = 0;

      if (onProgress) {
        onProgress(0);
        // 元数据就绪时先对齐一次，避免等首帧才出现第一个高亮位。
        audio.addEventListener('loadedmetadata', report);
      }

      void audio
        .play()
        .then(() => {
          if (onProgress) watch();
        })
        .catch(() => {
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