'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  getMutedServerSnapshot,
  getMutedSnapshot,
  getServerAudioSnapshot,
  getServerTrueSnapshot,
  noopUnsubscribe,
  setMutedPreference,
  subscribeMuted,
} from '@/lib/audio/bridge';
import { getAudioChannel } from '@/lib/audio/channel';
import {
  getKidConfigServerSnapshot,
  getKidConfigSnapshot,
  getKidScript,
  resetKidConfig,
  subscribeKidConfig,
  updateKidConfig,
  type KidVoiceConfig,
} from '@/lib/audio/kidVoice';
import { audioKey, type AudioKind, type AudioState } from '@/lib/audio/plan';
import { isSpeechSupported } from '@/lib/audio/speech';
import { getAnimal } from '@/lib/zoo/model';
import type { Animal } from '@/lib/zoo/types';

/**
 * 全局音频上下文：把单通道调度器（lib/audio/channel.ts）接到 React。
 *
 * 提供三件事：
 *  1. 播放态（activeKey）——供按钮显示"正在播放"；
 *  2. 名称朗读 / 叫声播放两个独立动作（ADR 0001：独立触发 + 通道互斥）；
 *  3. 全局静音开关 + 屏幕阅读器播报。
 *
 * 状态一律通过 useSyncExternalStore 订阅外部源，不在 effect 里 setState，
 * 既符合 React 19 的并发安全约定，也保证静态导出的水合结果稳定。
 */

const channel = getAudioChannel();
const subscribeChannel = (listener: () => void) => channel.subscribe(listener);
const getChannelSnapshot = (): AudioState => channel.getState();
const subscribeProgress = (listener: () => void) => channel.subscribeProgress(listener);
const getProgressSnapshot = () => channel.getProgress();
const getProgressServerSnapshot = () => 0;

interface AudioContextValue {
  readonly activeKey: string | null;
  readonly muted: boolean;
  readonly ttsSupported: boolean;
  readonly kidConfig: KidVoiceConfig;
  readonly toggleMuted: () => void;
  readonly toggleName: (animal: Animal) => void;
  readonly toggleCall: (animal: Animal) => void;
  readonly toggleKid: (animal: Animal) => void;
  readonly updateKid: (patch: Partial<KidVoiceConfig>) => void;
  readonly resetKid: () => void;
  readonly stopAll: () => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const { key: activeKey } = useSyncExternalStore(
    subscribeChannel,
    getChannelSnapshot,
    getServerAudioSnapshot,
  );
  const muted = useSyncExternalStore(subscribeMuted, getMutedSnapshot, getMutedServerSnapshot);
  const ttsSupported = useSyncExternalStore(noopUnsubscribe, isSpeechSupported, getServerTrueSnapshot);
  const kidConfig = useSyncExternalStore(
    subscribeKidConfig,
    getKidConfigSnapshot,
    getKidConfigServerSnapshot,
  );

  const toggleMuted = useCallback(() => {
    const next = !getMutedSnapshot();
    setMutedPreference(next);
    if (next) channel.stop();
  }, []);

  const toggleName = useCallback(
    (animal: Animal) => {
      if (getMutedSnapshot()) return;
      void channel.toggle('name', animal);
    },
    [],
  );

  const toggleCall = useCallback(
    (animal: Animal) => {
      if (getMutedSnapshot()) return;
      void channel.toggle('call', animal);
    },
    [],
  );

  const toggleKid = useCallback((animal: Animal) => {
    if (getMutedSnapshot()) return;
    const cfg = getKidConfigSnapshot();
    const script = getKidScript(animal, cfg.tone);
    const audioUrl = animal.kidAudioUrls?.[cfg.tone] ?? null;
    void channel.toggleKid(animal, script, { pitch: cfg.pitch, rate: cfg.rate }, audioUrl);
  }, []);

  const updateKid = useCallback((patch: Partial<KidVoiceConfig>) => {
    if (patch.tone !== undefined) channel.stop();
    updateKidConfig(patch);
  }, []);

  const resetKid = useCallback(() => {
    channel.stop();
    resetKidConfig();
  }, []);

  const stopAll = useCallback(() => channel.stop(), []);

  // 页面切到后台时停止播放，避免"看不见还在响"。
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') channel.stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({
      activeKey,
      muted,
      ttsSupported,
      kidConfig,
      toggleMuted,
      toggleName,
      toggleCall,
      toggleKid,
      updateKid,
      resetKid,
      stopAll,
    }),
    [
      activeKey,
      muted,
      ttsSupported,
      kidConfig,
      toggleMuted,
      toggleName,
      toggleCall,
      toggleKid,
      updateKid,
      resetKid,
      stopAll,
    ],
  );

  return (
    <AudioContext.Provider value={value}>
      {children}
      <AudioAnnouncer activeKey={activeKey} muted={muted} />
    </AudioContext.Provider>
  );
}

/** 屏幕阅读器播报当前播放内容（视觉上隐藏）。 */
function AudioAnnouncer({ activeKey, muted }: { activeKey: string | null; muted: boolean }) {
  const text = useMemo(() => {
    if (muted) return '声音已关闭';
    if (!activeKey) return '';
    const [kind, id] = activeKey.split(':');
    if (!kind || !id) return '';
    const label = getAnimal(id)?.name ?? id;
    if (kind === 'name') return `正在朗读：${label}，中英文名称`;
    if (kind === 'kid') return `正在播放小朋友介绍：${label}`;
    return `正在播放：${label}，动物叫声`;
  }, [activeKey, muted]);

  return (
    <p className="sr-only" role="status" aria-live="polite">
      {text}
    </p>
  );
}

export function useAnimalAudio(): AudioContextValue {
  const context = useContext(AudioContext);
  if (!context) throw new Error('useAnimalAudio 必须在 <AudioProvider> 内使用');
  return context;
}

/**
 * 订阅当前播放进度（0..1）。
 *
 * 刻意不进 AudioContext：进度以每秒十余次的频率变化，塞进 context 会让所有
 * 语音按钮（几十张卡片）跟着重渲染；只有需要逐字高亮的气泡订阅它。
 * 恒为 0 = 引擎尚未上报真实位置，调用方应显示等待态而不是抢占式高亮。
 */
export function useKidProgress(): number {
  return useSyncExternalStore(subscribeProgress, getProgressSnapshot, getProgressServerSnapshot);
}

/** 判断某个按钮是否处于"正在播放"态。 */
export function isPlaying(activeKey: string | null, kind: AudioKind, animalId: string): boolean {
  return activeKey === audioKey(kind, animalId);
}