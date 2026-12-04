'use client';

import type { MouseEvent } from 'react';
import { useAnimalAudio, isPlaying } from '@/components/audio/AudioProvider';
import { CallIcon, SpeakerIcon, StopIcon } from '@/components/audio/icons';
import { canPlayName } from '@/lib/audio/capability';
import { KidVoiceInlineButton } from '@/components/audio/KidVoiceControls';
import type { Animal } from '@/lib/zoo/types';

/**
 * 动物卡片上的两个独立语音按钮（ADR 0001：独立触发 + 单通道互斥）。
 *
 *  - 「读名字」：预生成 mp3 优先，缺失时用浏览器 TTS 合成朗读；
 *  - 「听叫声」：播放该物种录音，资源未到位时显示「待补充」禁用态。
 *
 * 为何独立而不是合并成一个按钮：两路语音的资源可用性、时长与语义都不同，
 * 合并会让按钮行为随物种变化且无法单独重播叫声。详见 docs/ADR/0001。
 */

interface Props {
  readonly animal: Animal;
  /** card：列表卡片内的紧凑版；detail：详情弹卡内的舒展版。 */
  readonly variant?: 'card' | 'detail';
}

export function AnimalAudioControls({ animal, variant = 'card' }: Props) {
  const { activeKey, muted, ttsSupported, kidConfig, toggleName, toggleCall } = useAnimalAudio();

  const namePlaying = isPlaying(activeKey, 'name', animal.id);
  const callPlaying = isPlaying(activeKey, 'call', animal.id);
  const hasCall = animal.callUrl !== null;

  const nameDisabled = muted || !canPlayName(animal, ttsSupported);
  const callDisabled = muted || !hasCall;

  const nameTitle = muted
    ? '声音已关闭，点击顶栏喇叭开启'
    : !canPlayName(animal, ttsSupported)
      ? '当前浏览器无法朗读，且该物种暂无预生成语音'
      : namePlaying
        ? '停止朗读'
        : `朗读「${animal.name}」的中文名与英文名`;

  const callTitle = muted
    ? '声音已关闭，点击顶栏喇叭开启'
    : !hasCall
      ? `「${animal.name}」的叫声正在录制中，敬请期待`
      : callPlaying
        ? '停止播放叫声'
        : `播放「${animal.name}」的叫声`;

  // 卡片本身是 role=button，语音按钮必须阻止事件冒泡，避免误触发打开详情。
  const stop = (event: MouseEvent) => {
    event.stopPropagation();
  };

  return (
    <div className={`audio-row audio-row-${variant}`} data-testid={`audio-row-${animal.id}`}>
      <button
        type="button"
        className={`audio-btn audio-btn-name${namePlaying ? ' is-playing' : ''}`}
        aria-label={namePlaying ? `停止朗读 ${animal.name}` : `播放名称：${animal.name}（中文与英文）`}
        aria-pressed={namePlaying}
        disabled={nameDisabled}
        title={nameTitle}
        data-audio="name"
        data-animal={animal.id}
        onClick={(event) => {
          stop(event);
          toggleName(animal);
        }}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {namePlaying ? <StopIcon /> : <SpeakerIcon muted={muted} />}
        <span className="audio-btn-label">{namePlaying ? '停止' : '读名字'}</span>
      </button>

      <button
        type="button"
        className={`audio-btn audio-btn-call${callPlaying ? ' is-playing' : ''}${hasCall ? '' : ' is-pending'}`}
        aria-label={callPlaying ? `停止播放 ${animal.name} 的叫声` : `播放叫声：${animal.name}`}
        aria-pressed={callPlaying}
        disabled={callDisabled}
        title={callTitle}
        data-audio="call"
        data-animal={animal.id}
        onClick={(event) => {
          stop(event);
          toggleCall(animal);
        }}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {callPlaying ? <StopIcon /> : <CallIcon />}
        <span className="audio-btn-label">{hasCall ? (callPlaying ? '停止' : '听叫声') : '待补充'}</span>
      </button>

      {variant === 'card' && kidConfig.placement === 'audio-row' ? (
        <KidVoiceInlineButton animal={animal} />
      ) : null}
    </div>
  );
}