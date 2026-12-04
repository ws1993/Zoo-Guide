import type { Animal } from '@/lib/zoo/types';
import type { KidVoiceTone } from './kidVoice';

/**
 * 语音可达性判定（UI 与调度层共用同一套条件）。
 *
 * 背景：Web Speech 合成不是所有移动端内核都暴露。腾讯 X5（微信 Android）、
 * 夸克等国产内核裁掉了 window.speechSynthesis，`isSpeechSupported()` 因此为 false。
 * 但项目里「读名字」与「小朋友介绍」都已有预生成 mp3（见 lib/zoo/model.ts 的
 * TTS_NAME_INDEX / TTS_KID_INDEX），channel.ts 也早已是「mp3 优先、合成兜底」。
 *
 * 所以按钮能不能点，必须是「合成可用 或 预生成音频存在」，只看内核能力会把
 * 手上已有 mp3 的用户一起禁掉。
 */

type NameCapable = Pick<Animal, 'nameAudioUrl'>;
type KidCapable = Pick<Animal, 'kidAudioUrls'>;

/** 「读名字」是否可触发：浏览器合成可用，或该物种有预生成名称音频。 */
export function canPlayName(animal: NameCapable, ttsSupported: boolean): boolean {
  return ttsSupported || animal.nameAudioUrl !== null;
}

/** 指定语气的「小朋友介绍」是否可触发：浏览器合成可用，或该语气有预生成音频。 */
export function canPlayKid(
  animal: KidCapable,
  tone: KidVoiceTone,
  ttsSupported: boolean,
): boolean {
  return ttsSupported || animal.kidAudioUrls?.[tone] !== undefined;
}
