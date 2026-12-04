import type { Animal } from '@/lib/zoo/types';

/**
 * 小朋友口吻语音介绍的配置、脚本与本地持久化桥。
 *
 * 默认值采用用户确认的「奶油手账 · 底部语音条 · 小太阳徽章 · 6岁好奇宝宝」方案，
 * 所有配置项均可在顶栏「童声设置」里实时调整并写入 localStorage。
 */

export type KidVoicePlacement = 'bottom-bar' | 'audio-row' | 'art-badge';
export type KidVoiceTheme = 'cream' | 'leaf' | 'peach';
export type KidVoiceTone = 'curious' | 'whisper' | 'scout';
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
  whisper: { badge: '悄悄话', speaker: '软萌小饲养员（5岁）' },
  scout: { badge: '小观察家', speaker: '森林小观察家（8岁）' },
};

/** 精选物种的定制小朋友台词；其余物种基于档案字段自然生成童趣口吻。 */
const CURATED_SCRIPTS: Readonly<Record<string, Readonly<Record<KidVoiceTone, string>>>> = {
  panda: {
    curious:
      '哇！你看这只圆滚滚的黑白大团子！它每天最忙的事就是咔嚓咔嚓啃竹子，手里还偷偷多长了一根小拇指，拿竹竿可稳啦！',
    whisper:
      '嘘——悄悄告诉你哦，大熊猫其实本来属于爱吃肉的小队，可它偏偏最爱脆脆的嫩竹笋，一天能吃掉好多好多呢！',
    scout:
      '小小观察家发现啦！注意看大熊猫的前爪，它用一根特别的“伪拇指”紧紧抓着竹子，像我们握铅笔一样厉害！',
  },
  redpanda: {
    curious:
      '快看快看！红棕色的毛毛大尾巴一圈一圈的，像一把超级软的大刷子！冬天冷的时候，它还会把尾巴卷起来当围巾盖住小脸蛋！',
    whisper:
      '偷偷告诉你一个小秘密：小熊猫可不是大熊猫的小宝宝哦，它们是住在同一片竹林里的好邻居，它还超级爱吃甜苹果！',
    scout:
      '今天我们数一数它的尾巴吧！小熊猫尾巴上有九节环纹，爬上高高树枝的时候，这条大尾巴就是它的平衡小帮手！',
  },
  southtiger: {
    curious:
      '哇塞，好威风的中国大猫！你看它额头上是不是写着一个大大的“王”字？而且它脚底有软软的肉垫，走路一点声音都没有！',
    whisper:
      '悄悄看它身上的黑条纹吧，世界上没有两只小老虎的花纹长得一模一样，就像我们每个小朋友独一无二的小指纹！',
    scout:
      '观察任务来啦！华南虎是我们中国特有的珍稀大猫，仔细看它粗粗的条纹，在山林光影里能帮它把自己藏得好好的！',
  },
  goldenpheasant: {
    curious:
      '哇！这只鸟先生穿了一件金灿灿、红彤彤的小斗篷！走起路来拖着长长的彩尾巴，在太阳底下亮晶晶的！',
    whisper:
      '我听说呀，古代故事里漂漂亮亮的小凤凰，好多人都猜是照着红腹锦鸡画出来的呢，是不是超级神奇？',
    scout:
      '快看红腹锦鸡脖子后面那圈金色小披肩！它喜欢在竹林灌丛里散步找浆果和小虫子吃，遇到它要轻轻走哦！',
  },
};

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

  if (tone === 'whisper') {
    return `嘘——悄悄告诉你关于${animal.name}的小秘密！${fact}！它平时最爱吃${animal.food}呢！`;
  }
  if (tone === 'scout') {
    return `小观察家来播报啦！${animal.name}有个好听的外号叫“${animal.tag}”。${fact}！下次来${animal.name}这边，记得仔细找找看！`;
  }
  return `哇！快来看${animal.name}，大家都叫它“${animal.tag}”！${intro}！更厉害的是，${fact}！`;
}

/** 估算台词朗读时长（秒），用于语音条时长徽章与进度条演示。 */
export function estimateKidDurationSec(text: string, rate: number): number {
  const safeRate = Math.max(0.5, rate);
  return Math.max(4, Math.round((text.length * 0.175) / safeRate));
}

/* ---------------- useSyncExternalStore 持久化桥 ---------------- */

const PLACEMENTS: readonly KidVoicePlacement[] = ['bottom-bar', 'audio-row', 'art-badge'];
const THEMES: readonly KidVoiceTheme[] = ['cream', 'leaf', 'peach'];
const TONES: readonly KidVoiceTone[] = ['curious', 'whisper', 'scout'];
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
