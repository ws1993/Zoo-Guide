import curatedScriptsJson from './kid-scripts.json';
import type { Animal } from '@/lib/zoo/types';

/**
 * 小朋友口吻语音介绍的配置、脚本与本地持久化桥。
 *
 * 默认值采用用户确认的「奶油手账 · 底部语音条 · 小太阳徽章 · 6岁好奇宝宝」方案，
 * 所有配置项均可在顶栏「童声设置」里实时调整并写入 localStorage。
 */

export type KidVoicePlacement = 'bottom-bar' | 'audio-row' | 'art-badge';
export type KidVoiceTheme = 'cream' | 'leaf' | 'peach';
export type KidVoiceTone = 'curious' | 'scout';
export type KidVoiceAvatar = 'sun' | 'panda' | 'hat';

export interface KidVoiceConfig {
  readonly placement: KidVoicePlacement;
  readonly theme: KidVoiceTheme;
  readonly tone: KidVoiceTone;
  readonly avatar: KidVoiceAvatar;
  readonly buttonLabel: string;
  readonly showBubble: boolean;
  readonly pitch: number;
  readonly rate: number;
}

export const DEFAULT_KID_VOICE_CONFIG: KidVoiceConfig = Object.freeze({
  placement: 'bottom-bar',
  theme: 'cream',
  tone: 'curious',
  avatar: 'sun',
  buttonLabel: '听小朋友讲',
  showBubble: true,
  pitch: 1.45,
  rate: 1,
});

export const KID_VOICE_STORAGE_KEY = 'lucky-zoo:kid-voice-config';

export const TONE_META: Record<KidVoiceTone, { readonly badge: string; readonly speaker: string }> = {
  curious: { badge: '6岁小导游', speaker: 'Lucky 小导游（6岁）' },
  scout: { badge: '小观察家', speaker: '森林小观察家（8岁）' },
};

/** 精选物种的定制小朋友台词（与 scripts/gen-tts.mjs 共用 kid-scripts.json）；其余物种基于档案字段生成兜底口吻。 */
export const CURATED_SCRIPTS: Readonly<Record<string, Readonly<Record<KidVoiceTone, string>>>> = curatedScriptsJson;

/** 去掉句末标点，方便自然拼接进童趣句式。 */
function trimPunctuation(text: string): string {
  return text.trim().replace(/[。！？!?.]+$/, '');
}

/** 为任意物种生成对应小朋友口吻的介绍台词。 */
export function getKidScript(
  animal: Pick<Animal, 'id' | 'name' | 'tag' | 'intro' | 'fact' | 'food'>,
  tone: KidVoiceTone,
): string {
  const curated = CURATED_SCRIPTS[animal.id]?.[tone];
  if (curated) return curated;

  const intro = trimPunctuation(animal.intro);
  const fact = trimPunctuation(animal.fact);

  if (tone === 'scout') {
    return `小观察家来播报啦！${animal.name}有个好听的外号叫“${animal.tag}”。${fact}！下次来${animal.name}这边，记得仔细找找看！`;
  }
  return `哇！快来看${animal.name}，大家都叫它“${animal.tag}”！${intro}！更厉害的是，${fact}！`;
}

/**
 * 估算台词朗读时长（秒），仅用于语音条上的时长徽章。
 *
 * 系数取自本项目预生成 mp3 的实测均值：6 个样本 0.249~0.282 秒/字（含标点），
 * 取 0.265。旧值 0.175 把时长低估了 26%~49%，是「字幕跑在声音前面」的根因之一
 * （根因本体是拿估算当时钟，现已改为订阅真实播放进度，见 KidVoiceBubble）。
 * 注意：任何需要跟读对齐的场合都不应使用本函数，它只是显示用的近似值。
 */
export function estimateKidDurationSec(text: string, rate: number): number {
  const safeRate = Math.max(0.5, rate);
  return Math.max(4, Math.round((text.length * 0.265) / safeRate));
}

/* ---------------- useSyncExternalStore 持久化桥 ---------------- */

const PLACEMENTS: readonly KidVoicePlacement[] = ['bottom-bar', 'audio-row', 'art-badge'];
const THEMES: readonly KidVoiceTheme[] = ['cream', 'leaf', 'peach'];
const TONES: readonly KidVoiceTone[] = ['curious', 'scout'];
const AVATARS: readonly KidVoiceAvatar[] = ['sun', 'panda', 'hat'];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeConfig(raw: unknown): KidVoiceConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_KID_VOICE_CONFIG;
  const data = raw as Partial<KidVoiceConfig>;
  return Object.freeze({
    placement: PLACEMENTS.includes(data.placement as KidVoicePlacement)
      ? (data.placement as KidVoicePlacement)
      : DEFAULT_KID_VOICE_CONFIG.placement,
    theme: THEMES.includes(data.theme as KidVoiceTheme)
      ? (data.theme as KidVoiceTheme)
      : DEFAULT_KID_VOICE_CONFIG.theme,
    tone: TONES.includes(data.tone as KidVoiceTone)
      ? (data.tone as KidVoiceTone)
      : DEFAULT_KID_VOICE_CONFIG.tone,
    avatar: AVATARS.includes(data.avatar as KidVoiceAvatar)
      ? (data.avatar as KidVoiceAvatar)
      : DEFAULT_KID_VOICE_CONFIG.avatar,
    buttonLabel:
      typeof data.buttonLabel === 'string' && data.buttonLabel.trim().length > 0
        ? data.buttonLabel.trim().slice(0, 10)
        : DEFAULT_KID_VOICE_CONFIG.buttonLabel,
    showBubble:
      typeof data.showBubble === 'boolean' ? data.showBubble : DEFAULT_KID_VOICE_CONFIG.showBubble,
    pitch:
      typeof data.pitch === 'number' && Number.isFinite(data.pitch)
        ? clamp(Math.round(data.pitch * 20) / 20, 1, 1.8)
        : DEFAULT_KID_VOICE_CONFIG.pitch,
    rate:
      typeof data.rate === 'number' && Number.isFinite(data.rate)
        ? clamp(Math.round(data.rate * 20) / 20, 0.8, 1.3)
        : DEFAULT_KID_VOICE_CONFIG.rate,
  });
}

let configCache: KidVoiceConfig | null = null;
const configListeners = new Set<() => void>();

function readConfigFromStorage(): KidVoiceConfig {
  if (typeof window === 'undefined') return DEFAULT_KID_VOICE_CONFIG;
  try {
    const raw = window.localStorage.getItem(KID_VOICE_STORAGE_KEY);
    if (!raw) return DEFAULT_KID_VOICE_CONFIG;
    return sanitizeConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_KID_VOICE_CONFIG;
  }
}

export function getKidConfigSnapshot(): KidVoiceConfig {
  if (configCache === null) configCache = readConfigFromStorage();
  return configCache;
}

export function getKidConfigServerSnapshot(): KidVoiceConfig {
  return DEFAULT_KID_VOICE_CONFIG;
}

export function subscribeKidConfig(listener: () => void): () => void {
  configListeners.add(listener);
  return () => {
    configListeners.delete(listener);
  };
}

function commitConfig(next: KidVoiceConfig): void {
  configCache = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KID_VOICE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 存储不可用时仅内存生效，不阻断交互。
    }
  }
  for (const listener of configListeners) listener();
}

export function updateKidConfig(patch: Partial<KidVoiceConfig>): void {
  const current = getKidConfigSnapshot();
  commitConfig(sanitizeConfig({ ...current, ...patch }));
}

export function resetKidConfig(): void {
  commitConfig(DEFAULT_KID_VOICE_CONFIG);
}
