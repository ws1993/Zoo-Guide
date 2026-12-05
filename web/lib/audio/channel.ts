import type { Animal } from '@/lib/zoo/types';
import { getClipPlayer, type ClipPlayer } from './clips';
import {
  audioKey,
  buildKidIntroSegments,
  buildNameSegments,
  IDLE_STATE,
  quantizeProgress,
  type AudioKind,
  type AudioState,
} from './plan';
import { getSpeechEngine, type SpeechEngine } from './speech';

/**
 * 单通道音频调度器。
 *
 * 设计要点（对应 docs/ADR/0001-voice-trigger-design.md）：
 *  - 触发独立：名称朗读与叫声播放是两个独立入口，各自有独立按钮与状态；
 *  - 通道互斥：任何一次播放开始前都会先中断当前播放，保证永不叠音；
 *  - 再次点击同一按钮 = 停止（toggle 语义）；
 *  - 可测试：依赖以接口注入，单测用假引擎即可验证互斥逻辑，无需浏览器。
 */

export interface AudioChannelDeps {
  readonly speech: SpeechEngine;
  readonly clips: ClipPlayer;
}

export type AudioListener = (state: AudioState) => void;

export class AudioChannel {
  private state: AudioState = IDLE_STATE;
  private readonly listeners = new Set<AudioListener>();
  private controller: AbortController | null = null;
  /** 当前播放进度（0..1，已量化）。只在音频/合成引擎上报真实位置时更新。 */
  private progressRatio = 0;
  private readonly progressListeners = new Set<() => void>();
  private readonly deps: AudioChannelDeps;

  constructor(deps: Partial<AudioChannelDeps> = {}) {
    this.deps = {
      speech: deps.speech ?? getSpeechEngine(),
      clips: deps.clips ?? getClipPlayer(),
    };
  }

  getState(): AudioState {
    return this.state;
  }

  subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }


  /** 当前播放进度（0..1）；没有真实上报时恒为 0，UI 据此显示等待态而非抢占高亮。 */
  getProgress(): number {
    return this.progressRatio;
  }

  subscribeProgress(listener: () => void): () => void {
    this.progressListeners.add(listener);
    return () => {
      this.progressListeners.delete(listener);
    };
  }
  /** 播放名称（中文名 → 英文名）；存在预生成拟人音频时优先播放，失败自动降级 Web Speech。 */
  async playName(
    animal: Pick<Animal, 'id' | 'name' | 'en'> & { readonly nameAudioUrl?: string | null },
  ): Promise<void> {
    const audioUrl = animal.nameAudioUrl ?? null;
    const segments = buildNameSegments(animal);
    if (!audioUrl && (segments.length === 0 || !this.deps.speech.supported)) return;

    this.interrupt();
    this.setState({ key: audioKey('name', animal.id), kind: 'name' });
    await this.run(async (signal) => {
      if (audioUrl) {
        const status = await this.deps.clips.play(audioUrl, signal);
        if (status !== 'error' || signal.aborted) return;
      }
      if (segments.length > 0 && this.deps.speech.supported) {
        await this.deps.speech.speak(segments, signal);
      }
    });
  }

  /** 播放叫声录音；资源缺失时直接返回（按钮此时为禁用态）。 */
  async playCall(animal: Pick<Animal, 'id' | 'callUrl'>): Promise<void> {
    const url = animal.callUrl;
    if (!url) return;

    this.interrupt();
    this.setState({ key: audioKey('call', animal.id), kind: 'call' });
    await this.run((signal) => this.deps.clips.play(url, signal));
  }

  /** 播放小朋友口吻介绍（优先播放预生成拟人音频，缺失或失败自动降级 Web Speech）。 */
  async playKid(
    animal: Pick<Animal, 'id'>,
    text: string,
    voice: { readonly pitch: number; readonly rate: number },
    audioUrl?: string | null,
  ): Promise<void> {
    const segments = buildKidIntroSegments(text, voice);
    if (!audioUrl && (segments.length === 0 || !this.deps.speech.supported)) return;

    this.interrupt();
    this.setState({ key: audioKey('kid', animal.id), kind: 'kid' });
    await this.run(async (signal) => {
      if (audioUrl) {
        const status = await this.deps.clips.play(audioUrl, signal, (ratio) => this.setProgress(ratio));
        if (status !== 'error' || signal.aborted) return;
      }
      if (segments.length > 0 && this.deps.speech.supported) {
        await this.deps.speech.speak(segments, signal, (_index, ratio) => this.setProgress(ratio));
      }
    });
  }

  /** 切换小朋友介绍：同一动物正在播放则停止，否则开始。 */
  async toggleKid(
    animal: Pick<Animal, 'id'>,
    text: string,
    voice: { readonly pitch: number; readonly rate: number },
    audioUrl?: string | null,
  ): Promise<void> {
    if (this.state.key === audioKey('kid', animal.id)) {
      this.stop();
      return;
    }
    await this.playKid(animal, text, voice, audioUrl);
  }

  /** 切换：同一按钮正在播放则停止，否则开始。 */
  async toggle(kind: Exclude<AudioKind, 'kid'>, animal: Animal): Promise<void> {
    if (this.state.key === audioKey(kind, animal.id)) {
      this.stop();
      return;
    }
    await (kind === 'name' ? this.playName(animal) : this.playCall(animal));
  }

  /** 停止全部播放并进入空闲态（幂等）。 */
  stop(): void {
    this.interrupt();
    this.setState(IDLE_STATE);
  }

  /** 中断当前播放（不发状态事件，供内部切换使用）。 */
  private interrupt(): void {
    this.controller?.abort();
    this.controller = null;
    this.deps.clips.stop();
    this.deps.speech.stop();
    this.setProgress(0);
  }

  private async run(task: (signal: AbortSignal) => Promise<unknown>): Promise<void> {
    const controller = new AbortController();
    this.controller = controller;
    try {
      await task(controller.signal);
    } finally {
      // 仅当本次播放仍是"当前播放"时才复位，避免覆盖后发起的播放状态。
      if (this.controller === controller) {
        this.controller = null;
        this.setState(IDLE_STATE);
        this.setProgress(0);
      }
    }
  }

  private setState(next: AudioState): void {
    if (this.state.key === next.key && this.state.kind === next.kind) return;
    this.state = next;
    for (const listener of this.listeners) listener(next);
  }

  /** 记录进度（量化去重后广播）。没有任何上报时保持 0。 */
  private setProgress(ratio: number): void {
    const next = quantizeProgress(ratio);
    if (next === this.progressRatio) return;
    this.progressRatio = next;
    for (const listener of this.progressListeners) listener();
  }
}

let singleton: AudioChannel | null = null;

/** 全局单通道实例（浏览器端单例；构造过程不触碰任何 DOM，SSR 安全）。 */
export function getAudioChannel(): AudioChannel {
  if (!singleton) singleton = new AudioChannel();
  return singleton;
}