'use client';

import type { KeyboardEvent, MouseEvent } from 'react';
import { isPlaying, useAnimalAudio, useKidProgress } from '@/components/audio/AudioProvider';
import { canPlayKid } from '@/lib/audio/capability';
import {
  estimateKidDurationSec,
  getKidScript,
  TONE_META,
  type KidVoiceAvatar,
} from '@/lib/audio/kidVoice';
import type { Animal } from '@/lib/zoo/types';

/**
 * 小朋友口吻语音介绍组件集：
 *  - KidAvatarIcon：手绘小太阳 / 小熊猫耳朵 / 小小探险帽徽章
 *  - KidVoiceBar：卡片底部手账语音条（默认推荐）& 详情弹卡内展示
 *  - KidVoiceInlineButton：融入「读名字 / 听叫声」行的第 3 颗童趣胶囊
 *  - KidVoiceArtSticker：动物照片右下角贴纸徽章
 *  - KidVoiceBubble：播放时展开的「逐字跟读」童趣对话气泡
 */

export function KidAvatarIcon({ avatar, size = 20 }: { readonly avatar: KidVoiceAvatar; readonly size?: number }) {
  if (avatar === 'panda') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="6.8" cy="7.5" r="3" fill="#D96B38" stroke="#6E4707" strokeWidth="1.4" />
        <circle cx="17.2" cy="7.5" r="3" fill="#D96B38" stroke="#6E4707" strokeWidth="1.4" />
        <ellipse cx="12" cy="13.2" rx="7.2" ry="6.2" fill="#FFF8EC" stroke="#6E4707" strokeWidth="1.5" />
        <circle cx="9.6" cy="12.5" r="1.1" fill="#2A2520" />
        <circle cx="14.4" cy="12.5" r="1.1" fill="#2A2520" />
        <circle cx="7.4" cy="14.3" r="1.2" fill="#F4A582" opacity="0.75" />
        <circle cx="16.6" cy="14.3" r="1.2" fill="#F4A582" opacity="0.75" />
        <path d="M10.6 15.1C11.3 15.9 12.7 15.9 13.4 15.1" stroke="#6E4707" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (avatar === 'hat') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 14C5 9.8 8.1 6.8 12 6.8C15.9 6.8 19 9.8 19 14H5Z" fill="#76B86A" stroke="#22542B" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M2.8 14.4C6.5 13.5 17.5 13.5 21.2 14.4C21.8 14.6 21.8 15.8 21 16C16.8 17 7.2 17 3 16C2.2 15.8 2.2 14.6 2.8 14.4Z" fill="#E5B84B" stroke="#6E4707" strokeWidth="1.4" />
        <circle cx="12" cy="10.8" r="1.4" fill="#FFF6D9" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="5.2" fill="#F4B942" stroke="#6E4707" strokeWidth="1.5" />
      <path
        d="M12 2.5V4.8M12 19.2V21.5M2.5 12H4.8M19.2 12H21.5M5.3 5.3L6.9 6.9M17.1 17.1L18.7 18.7M18.7 5.3L17.1 6.9M6.9 17.1L5.3 18.7"
        stroke="#E0911B"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="10.4" cy="11.4" r="0.8" fill="#6E4707" />
      <circle cx="13.6" cy="11.4" r="0.8" fill="#6E4707" />
      <path d="M10.4 13.6C11 14.3 13 14.3 13.6 13.6" stroke="#6E4707" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function PlayTriIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M4.2 3.1a1 1 0 0 1 1.5-.86l7.2 4.4a1 1 0 0 1 0 1.72l-7.2 4.4a1 1 0 0 1-1.5-.86V3.1Z" />
    </svg>
  );
}

function WaveDots() {
  return (
    <span className="kid-wave-dots" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function stopBubbleEvent(event: MouseEvent | KeyboardEvent) {
  event.stopPropagation();
}

function useKidVoiceMeta(animal: Animal) {
  const { activeKey, muted, ttsSupported, kidConfig, toggleKid } = useAnimalAudio();
  const playing = isPlaying(activeKey, 'kid', animal.id);
  const canPlay = canPlayKid(animal, kidConfig.tone, ttsSupported);
  const disabled = muted || !canPlay;
  const script = getKidScript(animal, kidConfig.tone);
  const estSec = estimateKidDurationSec(script, kidConfig.rate);
  const toneMeta = TONE_META[kidConfig.tone];
  const label = kidConfig.buttonLabel || '听小朋友讲';

  const title = muted
    ? '声音已关闭，点击顶栏喇叭开启'
    : !canPlay
      ? '当前浏览器无法朗读，且该语气暂无预生成语音'
      : playing
        ? '停止小朋友介绍'
        : `听小朋友介绍「${animal.name}」`;

  return { playing, disabled, script, estSec, toneMeta, label, title, kidConfig, toggleKid };
}

/** 位置 A：卡片底部 / 详情弹卡内的手账语音条。 */
export function KidVoiceBar({ animal, variant = 'card' }: { readonly animal: Animal; readonly variant?: 'card' | 'detail' }) {
  const { playing, disabled, script, estSec, toneMeta, label, title, kidConfig, toggleKid } = useKidVoiceMeta(animal);

  return (
    <button
      type="button"
      className={`kid-bar kid-theme-${kidConfig.theme} kid-bar-${variant}${playing ? ' is-playing' : ''}`}
      aria-label={playing ? `停止小朋友介绍 ${animal.name}` : `${label}：${animal.name}`}
      aria-pressed={playing}
      disabled={disabled}
      title={title}
      data-audio="kid"
      data-animal={animal.id}
      onClick={(event) => {
        stopBubbleEvent(event);
        toggleKid(animal);
      }}
      onKeyDown={stopBubbleEvent}
    >
      <span className="kid-avatar">
        <KidAvatarIcon avatar={kidConfig.avatar} size={variant === 'detail' ? 24 : 21} />
      </span>
      <span className="kid-bar-text">
        <span className="kid-bar-top">
          <span>{label}</span>
          <span className="kid-role-tag">{toneMeta.badge}</span>
        </span>
        <span className="kid-bar-sub">“{script}”</span>
      </span>
      <span className="kid-play-pill">
        {playing ? (
          <>
            <WaveDots />
            <span>停</span>
          </>
        ) : (
          <>
            <PlayTriIcon />
            <span>{estSec}″</span>
          </>
        )}
      </span>
    </button>
  );
}

/** 位置 B：融入「读名字 / 听叫声」按钮行的第 3 颗童趣胶囊。 */
export function KidVoiceInlineButton({ animal }: { readonly animal: Animal }) {
  const { playing, disabled, label, title, kidConfig, toggleKid } = useKidVoiceMeta(animal);

  return (
    <button
      type="button"
      className={`audio-btn audio-btn-kid kid-theme-${kidConfig.theme}${playing ? ' is-playing' : ''}`}
      aria-label={playing ? `停止小朋友介绍 ${animal.name}` : `${label}：${animal.name}`}
      aria-pressed={playing}
      disabled={disabled}
      title={title}
      data-audio="kid"
      data-animal={animal.id}
      onClick={(event) => {
        stopBubbleEvent(event);
        toggleKid(animal);
      }}
      onKeyDown={stopBubbleEvent}
    >
      <span className="kid-mini-avatar">
        <KidAvatarIcon avatar={kidConfig.avatar} size={15} />
      </span>
      {playing ? <WaveDots /> : null}
      <span className="audio-btn-label">{playing ? '停一下' : label}</span>
    </button>
  );
}

/** 位置 C：动物照片右下角的小贴纸按钮。 */
export function KidVoiceArtSticker({ animal }: { readonly animal: Animal }) {
  const { playing, disabled, label, title, kidConfig, toggleKid } = useKidVoiceMeta(animal);

  return (
    <button
      type="button"
      className={`kid-art-sticker kid-theme-${kidConfig.theme}${playing ? ' is-playing' : ''}`}
      aria-label={playing ? `停止小朋友介绍 ${animal.name}` : `${label}：${animal.name}`}
      aria-pressed={playing}
      disabled={disabled}
      title={title}
      data-audio="kid"
      data-animal={animal.id}
      onClick={(event) => {
        stopBubbleEvent(event);
        toggleKid(animal);
      }}
      onKeyDown={stopBubbleEvent}
    >
      {playing ? <WaveDots /> : <KidAvatarIcon avatar={kidConfig.avatar} size={16} />}
      <span>{playing ? '讲着呢' : label.slice(0, 4)}</span>
    </button>
  );
}

/**
 * 播放时展开的「逐字跟读」童趣对话气泡。
 *
 * 进度只吃真实信号（mp3 的媒体时钟 / 合成引擎的 boundary 事件），
 * 不再按字数估算时长自跑计时器——旧实现把总时长估短 26%~49%，
 * 字幕因此总是跑到声音前面。引擎不给位置时进入等待态，宁可不高亮也不抢跑。
 */
export function KidVoiceBubble({ animal }: { readonly animal: Animal }) {
  const { kidConfig } = useAnimalAudio();
  const progress = useKidProgress();
  const script = getKidScript(animal, kidConfig.tone);
  const toneMeta = TONE_META[kidConfig.tone];

  // progress 恒为 0 = 还没有任何真实发声位置（如合成引擎不派发 boundary）。
  const waiting = progress <= 0;
  const cut = waiting ? 0 : Math.min(script.length, Math.floor(script.length * progress));

  return (
    <div
      className={`kid-bubble kid-theme-${kidConfig.theme}${waiting ? ' is-waiting' : ''}`}
      onClick={stopBubbleEvent}
      onKeyDown={stopBubbleEvent}
      data-testid={`kid-bubble-${animal.id}`}
    >
      <div className="kid-bubble-head">
        <span className="kid-bubble-speaker">
          <KidAvatarIcon avatar={kidConfig.avatar} size={16} />
          <span>{toneMeta.speaker} 正在讲：</span>
        </span>
        <span>童声播报中</span>
      </div>
      <p className="kid-bubble-text">
        {waiting ? (
          script
        ) : (
          <>
            <span className="spoken">{script.slice(0, cut)}</span>
            {script.slice(cut)}
          </>
        )}
      </p>
      <div className={`kid-bubble-progress${waiting ? ' is-pending' : ''}`} aria-hidden="true">
        <div
          className="kid-bubble-fill"
          style={waiting ? undefined : { width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  );
}
