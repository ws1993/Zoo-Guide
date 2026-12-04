'use client';

import { useAnimalAudio } from '@/components/audio/AudioProvider';
import { SoundOffIcon, SoundOnIcon } from '@/components/audio/icons';

/** 顶栏声音总开关：关闭后所有语音按钮进入静音态（状态持久化在 localStorage）。 */
export function SoundToggle() {
  const { muted, toggleMuted } = useAnimalAudio();

  return (
    <button
      type="button"
      className={`sound-toggle${muted ? ' is-muted' : ''}`}
      aria-pressed={!muted}
      aria-label={muted ? '开启声音' : '关闭声音'}
      title={muted ? '开启声音' : '关闭声音'}
      onClick={toggleMuted}
      data-testid="sound-toggle"
    >
      {muted ? <SoundOffIcon /> : <SoundOnIcon />}
      <span className="sound-toggle-label">{muted ? '静音' : '有声'}</span>
    </button>
  );
}