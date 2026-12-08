import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioChannel } from '@/lib/audio/channel';
import type { ClipPlayer, ClipProgressHandler, ClipStatus } from '@/lib/audio/clips';
import {
  CALL_VOLUME,
  SEGMENT_GAP_MS,
  audioKey,
  buildKidIntroSegments,
  buildNameSegments,
  IDLE_STATE,
  PROGRESS_STEPS,
  quantizeProgress,
  type SpeechSegment,
} from '@/lib/audio/plan';
import { CURATED_SCRIPTS, DEFAULT_KID_VOICE_CONFIG, estimateKidDurationSec, getKidScript } from '@/lib/audio/kidVoice';
import { buildNameTtsText, MIMO_TTS_CONFIG, MIMO_VOICE_PROFILES } from '@/lib/audio/mimoVoices';
import type { SpeechEngine, SpeechStatus } from '@/lib/audio/speech';
import { ANIMALS } from '@/lib/zoo/data';
import type { Animal } from '@/lib/zoo/types';

/**
 * 语音层测试：用注入的假引擎验证「独立触发 + 通道互斥」的契约，
 * 无需浏览器、无需真实音频设备。
 */

const panda = {
  id: 'panda',
  name: '大熊猫',
  en: 'Giant Panda',
  callUrl: '/assets/sounds/panda.mp3',
} as unknown as Animal;

const craneless = {
  id: 'kingfisher',
  name: '翠鸟',
  en: 'Kingfisher',
  callUrl: null,
} as unknown as Animal;

interface FakeSpeech extends SpeechEngine {
  readonly spoken: string[][];
  readonly pending: () => { resolve: (status: SpeechStatus) => void } | null;
}

function makeSpeech(): FakeSpeech {
  const spoken: string[][] = [];
  let pending: { resolve: (status: SpeechStatus) => void } | null = null;

  return {
    supported: true,
    spoken,
    pending: () => pending,
    speak: vi.fn((segments: readonly SpeechSegment[], signal: AbortSignal) => {
      spoken.push(segments.map((segment) => `${segment.lang}:${segment.text}`));
      return new Promise<SpeechStatus>((resolve) => {
        pending = { resolve };
        signal.addEventListener('abort', () => resolve('cancelled'), { once: true });
      });
    }),
    stop: vi.fn(),
  };
}

interface FakeClips extends ClipPlayer {
  readonly played: string[];
  readonly pending: () => { resolve: (status: ClipStatus) => void } | null;
  /** 模拟音频元素的媒体时钟上报（测试里直接给定播放位置）。 */
  readonly reportProgress: (ratio: number) => void;
}

function makeClips(): FakeClips {
  const played: string[] = [];
  let pending: { resolve: (status: ClipStatus) => void } | null = null;
  let progressHandler: ClipProgressHandler | undefined;

  return {
    played,
    pending: () => pending,
    reportProgress: (ratio: number) => progressHandler?.(ratio),
    play: vi.fn((url: string, signal: AbortSignal, onProgress?: ClipProgressHandler) => {
      played.push(url);
      progressHandler = onProgress;
      return new Promise<ClipStatus>((resolve) => {
        pending = { resolve };
        signal.addEventListener('abort', () => resolve('cancelled'), { once: true });
      });
    }),
    stop: vi.fn(),
  };
}

/** 让 promise 链推进到"等待外部 resolve"的位置。 */
const tick = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('名称播报序列（纯逻辑）', () => {
  it('先中文后英文，英文语速更慢', () => {
    const segments = buildNameSegments(panda);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({ text: '大熊猫', lang: 'zh-CN' });
    expect(segments[1]).toMatchObject({ text: 'Giant Panda', lang: 'en-US' });
    expect(segments[1]!.rate).toBeLessThan(segments[0]!.rate);
  });

  it('英文名缺失时退化为只播中文', () => {
    expect(buildNameSegments({ name: '丹顶鹤', en: '' })).toHaveLength(1);
  });

  it('两段之间存在可感知的自然停顿', () => {
    expect(SEGMENT_GAP_MS).toBeGreaterThan(0);
    expect(SEGMENT_GAP_MS).toBeLessThan(500);
  });

  it('通道 key 区分两种语音，互不覆盖', () => {
    expect(audioKey('name', 'panda')).toBe('name:panda');
    expect(audioKey('call', 'panda')).toBe('call:panda');
  });

  it('叫声音量做了压制，避免真实录音过响', () => {
    expect(CALL_VOLUME).toBeLessThanOrEqual(1);
    expect(CALL_VOLUME).toBeGreaterThan(0.5);
  });
});

describe('AudioChannel：独立触发 + 单通道互斥', () => {
  let speech: FakeSpeech;
  let clips: FakeClips;
  let channel: AudioChannel;

  beforeEach(() => {
    speech = makeSpeech();
    clips = makeClips();
    channel = new AudioChannel({ speech, clips });
  });

  it('初始为空闲态', () => {
    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('播放名称：进入 name 态，播完回到空闲', async () => {
    const seen: (string | null)[] = [];
    channel.subscribe((state) => seen.push(state.key));

    const done = channel.playName(panda);
    await tick();
    expect(channel.getState()).toEqual({ key: 'name:panda', kind: 'name' });
    expect(speech.spoken[0]).toEqual(['zh-CN:大熊猫', 'en-US:Giant Panda']);

    speech.pending()!.resolve('done');
    await done;
    expect(channel.getState()).toEqual(IDLE_STATE);
    expect(seen).toEqual(['name:panda', null]);
  });

  it('播放叫声：走音频通道而非 TTS', async () => {
    const done = channel.playCall(panda);
    await tick();

    expect(channel.getState()).toEqual({ key: 'call:panda', kind: 'call' });
    expect(clips.played).toEqual(['/assets/sounds/panda.mp3']);
    expect(speech.spoken).toHaveLength(0);

    clips.pending()!.resolve('done');
    await done;
    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('互斥：播放叫声会中断正在朗读的名称', async () => {
    const nameDone = channel.playName(panda);
    await tick();
    expect(channel.getState().kind).toBe('name');

    const callDone = channel.playCall(panda);
    await tick();

    // 名称线程被 abort，通道切到叫声，二者不会叠音
    await expect(nameDone).resolves.toBeUndefined();
    expect(channel.getState()).toEqual({ key: 'call:panda', kind: 'call' });
    expect(speech.stop).toHaveBeenCalled();

    clips.pending()!.resolve('done');
    await callDone;
    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('互斥：播放名称会中断正在播放的叫声', async () => {
    const callDone = channel.playCall(panda);
    await tick();

    const nameDone = channel.playName(panda);
    await tick();

    await expect(callDone).resolves.toBeUndefined();
    expect(clips.stop).toHaveBeenCalled();
    expect(channel.getState()).toEqual({ key: 'name:panda', kind: 'name' });

    speech.pending()!.resolve('done');
    await nameDone;
    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('toggle：同一按钮再次点击等于停止', async () => {
    const done = channel.playName(panda);
    await tick();

    await channel.toggle('name', panda);
    await done;

    expect(channel.getState()).toEqual(IDLE_STATE);
    expect(speech.stop).toHaveBeenCalled();
  });

  it('toggle：不同按钮则切换过去（而非停止）', async () => {
    const nameDone = channel.playName(panda);
    await tick();

    const switching = channel.toggle('call', panda);
    await tick();
    expect(channel.getState()).toEqual({ key: 'call:panda', kind: 'call' });

    clips.pending()!.resolve('done');
    await switching;
    await nameDone;
  });

  it('无叫声资源的物种：调用播放什么都不做', async () => {
    await channel.playCall(craneless);
    expect(channel.getState()).toEqual(IDLE_STATE);
    expect(clips.played).toHaveLength(0);
  });

  it('浏览器不支持语音合成时不进入播放态', async () => {
    speech = makeSpeech();
    Object.defineProperty(speech, 'supported', { value: false });
    channel = new AudioChannel({ speech, clips });

    await channel.playName(panda);
    expect(channel.getState()).toEqual(IDLE_STATE);
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it('stop() 幂等，且能反复调用', async () => {
    const done = channel.playName(panda);
    await tick();

    channel.stop();
    channel.stop();
    await done;

    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('订阅取消后不再收到状态事件', async () => {
    const listener = vi.fn();
    const unsubscribe = channel.subscribe(listener);
    unsubscribe();

    const done = channel.playName(panda);
    await tick();
    speech.pending()!.resolve('done');
    await done;

    expect(listener).not.toHaveBeenCalled();
  });

  it('小朋友语音介绍：使用配置音调语速播报，且与读名字/听叫声互斥', async () => {
    const segments = buildKidIntroSegments('哇！大团子在啃竹子！', { pitch: 1.45, rate: 1 });
    expect(segments).toEqual([{ text: '哇！大团子在啃竹子！', lang: 'zh-CN', rate: 1, pitch: 1.45 }]);

    const kidDone = channel.playKid(panda, '哇！大团子在啃竹子！', { pitch: 1.45, rate: 1 });
    await tick();
    expect(channel.getState()).toEqual({ key: 'kid:panda', kind: 'kid' });

    // 切到叫声应立刻中断小朋友介绍
    const callDone = channel.playCall(panda);
    await tick();
    expect(channel.getState()).toEqual({ key: 'call:panda', kind: 'call' });
    expect(speech.stop).toHaveBeenCalled();

    clips.pending()!.resolve('done');
    await callDone;
    await kidDone;
    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('小朋友语音默认配置与脚本生成符合预期', () => {
    expect(DEFAULT_KID_VOICE_CONFIG).toMatchObject({
      placement: 'bottom-bar',
      theme: 'cream',
      tone: 'curious',
      avatar: 'sun',
      buttonLabel: '听小朋友讲',
      showBubble: true,
      pitch: 1.45,
      rate: 1,
    });
    expect(getKidScript({ ...panda, tag: '', intro: '', fact: '', food: '' }, 'curious')).toContain('黑白大团子');
    expect(Object.keys(CURATED_SCRIPTS)).toHaveLength(ANIMALS.length);
    for (const animal of ANIMALS) {
      const entry = CURATED_SCRIPTS[animal.id];
      expect(entry, `${animal.id} 缺少个性化童声文案`).toBeTruthy();
      expect(entry!.curious.length, `${animal.id}.curious 过短`).toBeGreaterThan(25);
      expect(entry!.scout.length, `${animal.id}.scout 过短`).toBeGreaterThan(25);
      expect(entry!.curious).not.toContain('大家都叫它“');
      expect(entry!.scout).not.toContain('小观察家来播报啦！');
      expect(getKidScript({ ...animal }, 'curious')).toBe(entry!.curious);
      expect(getKidScript({ ...animal }, 'scout')).toBe(entry!.scout);
    }
    expect(
      getKidScript(
        {
          id: 'unknown_animal',
          name: '长颈鹿',
          tag: '草原望远镜',
          intro: '脖子长长的温柔大高个。',
          fact: '它的舌头是紫黑色的，不怕晒伤。',
          food: '嫩树叶',
        },
        'scout',
      ),
    ).toContain('小观察家来播报啦！长颈鹿');
  });

  it('存在预生成拟人音频时优先走 ClipPlayer，加载失败自动降级 Web Speech', async () => {
    const pandaWithTts = { ...panda, nameAudioUrl: '/assets/tts/name/panda.mp3' };

    // 1) 名称预生成音频成功播放，不触发 Web Speech
    const nameDone = channel.playName(pandaWithTts);
    await tick();
    expect(clips.played).toEqual(['/assets/tts/name/panda.mp3']);
    expect(speech.spoken).toHaveLength(0);
    clips.pending()!.resolve('done');
    await nameDone;
    expect(channel.getState()).toEqual(IDLE_STATE);

    // 2) 小朋友介绍预生成音频失败（如 404/解码失败），无缝回退 Web Speech
    const kidDone = channel.playKid(
      panda,
      '哇！大团子在啃竹子！',
      { pitch: 1.45, rate: 1 },
      '/assets/tts/curious/panda.mp3',
    );
    await tick();
    expect(clips.played).toEqual(['/assets/tts/name/panda.mp3', '/assets/tts/curious/panda.mp3']);
    clips.pending()!.resolve('error');
    await tick();
    expect(speech.spoken).toEqual([['zh-CN:哇！大团子在啃竹子！']]);
    speech.pending()!.resolve('done');
    await kidDone;
    expect(channel.getState()).toEqual(IDLE_STATE);
  });

  it('小米 MiMo 音色规划清单完整且中英名拼接格式正确', () => {
    expect(MIMO_TTS_CONFIG.models.voiceDesign).toBe('mimo-v2.5-tts-voicedesign');
    for (const role of ['curious', 'scout', 'name'] as const) {
      expect(MIMO_VOICE_PROFILES[role].instruct.length).toBeGreaterThan(20);
      expect(MIMO_VOICE_PROFILES[role].sampleText.length).toBeGreaterThan(5);
    }
    expect(buildNameTtsText({ name: '大熊猫', en: 'Giant Panda' })).toBe('大熊猫。Giant Panda。');
    expect(buildNameTtsText({ name: '丹顶鹤', en: '' })).toBe('丹顶鹤');
  });
});

describe('播放进度：只认真实信号，不按字数估算', () => {
  it('量化：越界夹紧、非法归零、步长稳定', () => {
    expect(quantizeProgress(-0.4)).toBe(0);
    expect(quantizeProgress(1.7)).toBe(1);
    expect(quantizeProgress(Number.NaN)).toBe(0);
    expect(quantizeProgress(0.3333)).toBe(Math.round(0.3333 * PROGRESS_STEPS) / PROGRESS_STEPS);
  });

  it('小朋友介绍：逐字进度来自音频媒体时钟，播完自动归零', async () => {
    const speech = makeSpeech();
    const clips = makeClips();
    const channel = new AudioChannel({ speech, clips });
    const seen: number[] = [];
    channel.subscribeProgress(() => seen.push(channel.getProgress()));

    const done = channel.playKid(
      panda,
      '哇！大团子在啃竹子！',
      { pitch: 1.45, rate: 1 },
      '/assets/tts/curious/panda.mp3',
    );
    await tick();

    // 音频刚开始、媒体时钟还没报到位置：进度保持 0，气泡因此不会抢跑。
    expect(channel.getProgress()).toBe(0);
    expect(seen).toEqual([]);

    clips.reportProgress(0.5);
    expect(channel.getProgress()).toBe(0.5);

    // 量化后同值不再广播，避免逐帧重渲染整棵卡片树。
    clips.reportProgress(0.501);
    expect(seen).toEqual([0.5]);

    clips.pending()!.resolve('done');
    await done;
    expect(channel.getProgress()).toBe(0);
    expect(seen).toEqual([0.5, 0]);
  });

  it('停止播放立刻把进度清零', async () => {
    const speech = makeSpeech();
    const clips = makeClips();
    const channel = new AudioChannel({ speech, clips });

    const done = channel.playKid(
      panda,
      '哇！大团子在啃竹子！',
      { pitch: 1.45, rate: 1 },
      '/assets/tts/curious/panda.mp3',
    );
    await tick();
    clips.reportProgress(0.42);
    expect(channel.getProgress()).toBe(0.42);

    channel.stop();
    await done;
    expect(channel.getProgress()).toBe(0);
  });

  it('合成引擎不给发声位置时进度恒为 0（宁可等待也不抢先高亮）', async () => {
    const speech = makeSpeech();
    const clips = makeClips();
    const channel = new AudioChannel({ speech, clips });

    const done = channel.playKid(panda, '哇！大团子在啃竹子！', { pitch: 1.45, rate: 1 });
    await tick();
    expect(channel.getState()).toEqual({ key: 'kid:panda', kind: 'kid' });
    expect(channel.getProgress()).toBe(0);

    speech.pending()!.resolve('done');
    await done;
    expect(channel.getProgress()).toBe(0);
  });

  it('时长估算只用于徽章，且已按真实预生成音频标定', () => {
    // 54 字台词的实际 mp3 时长为 14.3s（curious/panda），旧系数 0.175 只给 9s。
    const est = estimateKidDurationSec('字'.repeat(54), 1);
    expect(est).toBeGreaterThan(13);
    expect(est).toBeLessThan(16);
  });
});