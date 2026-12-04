import { IDLE_STATE, type AudioState } from './plan';

/**
 * 音频层与 React 之间的桥：把"外部可变源"（播放通道 / 全局静音偏好 / TTS 能力）
 * 暴露成 useSyncExternalStore 需要的 snapshot+subscribe 三件套。
 *
 * 这样组件不需要在 effect 里 setState（React 19 反模式），
 * 静态导出时首屏用 serverSnapshot，水合后再切到真实值，也不会产生 hydration 不一致。
 */

const MUTE_STORAGE_KEY = 'lucky-zoo:muted';

/* ---------------- 全局静音偏好 ---------------- */

let mutedCache: boolean | null = null;
const muteListeners = new Set<() => void>();

function readMutedFromStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    // 隐私模式等场景下 localStorage 可能抛错，按"未静音"处理。
    return false;
  }
}

export function getMutedSnapshot(): boolean {
  if (mutedCache === null) mutedCache = readMutedFromStorage();
  return mutedCache;
}

export function getMutedServerSnapshot(): boolean {
  return false;
}

export function subscribeMuted(listener: () => void): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

export function setMutedPreference(next: boolean): void {
  mutedCache = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // 存储不可用时仅内存生效，不阻断交互。
    }
  }
  for (const listener of muteListeners) listener();
}

/* ---------------- TTS 能力 ---------------- */

function noopUnsubscribe(): () => void {
  return () => {};
}

/** 服务端 / 首帧按"支持"渲染，水合后校正为真实能力，避免按钮闪烁消失。 */
export function getServerTrueSnapshot(): boolean {
  return true;
}

export { noopUnsubscribe };

/* ---------------- 播放通道快照 ---------------- */

export function getServerAudioSnapshot(): AudioState {
  return IDLE_STATE;
}

export { MUTE_STORAGE_KEY };