import { describe, expect, it } from 'vitest';
import { canPlayKid, canPlayName } from '@/lib/audio/capability';
import type { Animal } from '@/lib/zoo/types';

/**
 * 语音可达性测试。
 *
 * 回归点：Web Speech 合成不可用的内核（微信 X5、夸克）只要还有预生成 mp3，
 * 按钮就不能置灰 —— 否则手上已有音频的用户一个音也听不到。
 */

const generated = {
  nameAudioUrl: '/assets/tts/name/panda.mp3',
  kidAudioUrls: { curious: '/assets/tts/curious/panda.mp3' },
} as unknown as Animal;

const bare = {
  nameAudioUrl: null,
  kidAudioUrls: {},
} as unknown as Animal;

describe('canPlayName', () => {
  it('TTS 可用时允许朗读', () => {
    expect(canPlayName(bare, true)).toBe(true);
  });

  it('TTS 不可用但有预生成名称音频时仍允许', () => {
    expect(canPlayName(generated, false)).toBe(true);
  });

  it('TTS 不可用且无预生成音频时禁用', () => {
    expect(canPlayName(bare, false)).toBe(false);
  });
});

describe('canPlayKid', () => {
  it('TTS 可用时允许播报', () => {
    expect(canPlayKid(bare, 'scout', true)).toBe(true);
  });

  it('TTS 不可用但该语气有预生成音频时允许', () => {
    expect(canPlayKid(generated, 'curious', false)).toBe(true);
  });

  it('按语气分别判定：缺失的语气仍然禁用', () => {
    expect(canPlayKid(generated, 'scout', false)).toBe(false);
  });
});
