import rawSpec from './mimo-voices.json';
import type { Animal } from '@/lib/zoo/types';
import type { KidVoiceTone } from './kidVoice';

/**
 * 小米 MiMo-V2.5-TTS 音色规划清单（前后端/脚本唯一事实来源）。
 *
 * 与 scripts/gen-tts.mjs 共用 mimo-voices.json，避免音色描述在脚本与前端配置间漂移。
 */

export type MimoVoiceRole = KidVoiceTone | 'name';

export interface MimoVoiceProfile {
  readonly role: MimoVoiceRole;
  readonly label: string;
  readonly scene: string;
  readonly presetVoice?: string;
  readonly zhPresetVoice?: string;
  readonly enPresetVoice?: string;
  readonly gapMs?: number;
  readonly instruct: string;
  readonly sampleText: string;
}

export const MIMO_TTS_CONFIG = rawSpec;

export const MIMO_VOICE_PROFILES: Readonly<Record<MimoVoiceRole, MimoVoiceProfile>> = rawSpec.voices as Record<
  MimoVoiceRole,
  MimoVoiceProfile
>;

/** 拼接中英双语名称朗读文本（句号提供自然停顿，英文紧随其后便于儿童跟读）。 */
export function buildNameTtsText(animal: Pick<Animal, 'name' | 'en'>): string {
  const name = animal.name.trim();
  const en = animal.en.trim();
  if (name && en) return `${name}。${en}。`;
  return name || en;
}
