'use client';

import type { KeyboardEvent, MouseEvent } from 'react';
import { AnimalAudioControls } from '@/components/audio/AnimalAudioControls';
import { isPlaying, useAnimalAudio } from '@/components/audio/AudioProvider';
import {
  KidVoiceArtSticker,
  KidVoiceBar,
  KidVoiceBubble,
} from '@/components/audio/KidVoiceControls';
import { AnimalArt, CardMotif } from '@/components/zoo/art';
import { hasInteractivePet } from '@/lib/zoo/petPilot';
import type { Animal } from '@/lib/zoo/types';

/**
 * 物种特征卡片。
 *
 * 全站统一装帧（博物邮票压痕卡面），视觉差异只由数据驱动：底纹纹样、三色取色板、
 * 展区强调色与是否已有插图。卡片整体可点击打开详情档案；卡内语音按钮独立触发
 * （见 ADR 0001），因此容器使用 role="button" 而非 <button>，避免嵌套按钮的非法结构。
 *
 * 插图位使用 208px 缩略图，点击插图可单独查看原图（onZoom），避免同一次点击既开原图又开档案。
 */
export function AnimalCard({
  animal,
  onOpen,
  onZoom,
}: {
  animal: Animal;
  onOpen: (id: string) => void;
  onZoom?: (id: string) => void;
}) {
  const { activeKey, kidConfig } = useAnimalAudio();
  const kidPlaying = isPlaying(activeKey, 'kid', animal.id);
  const hasPet = hasInteractivePet(animal.id);
  const open = () => onOpen(animal.id);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  };

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    // 语音按钮已 stopPropagation，这里只处理卡片本体。
    event.stopPropagation();
    open();
  };

  return (
    <article
      className={`acard kid-theme-${kidConfig.theme}${kidPlaying ? ' is-kid-playing' : ''}`}
      style={{ ['--ac-accent' as string]: animal.zoneAccent }}
      role="button"
      tabIndex={0}
      aria-label={`打开「${animal.name}」的档案`}
      data-animal-card={animal.id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <CardMotif pattern={animal.pattern} color={animal.palette[0]} />
      <div className="acard-main">
        <div className="acard-art-slot">
          <AnimalArt animal={animal} onZoom={onZoom} />
          {kidConfig.placement === 'art-badge' ? <KidVoiceArtSticker animal={animal} /> : null}
        </div>
        <div className="acard-body">
          <div className="acard-head">
            <div className="acard-title-group">
              <h3 className="acard-name">{animal.name}</h3>
              {hasPet ? <span className="acard-pet-badge">✨ 3D萌宠</span> : null}
            </div>
            <span className="acard-swatch" aria-hidden="true">
              {animal.palette.slice(0, 3).map((color) => (
                <i key={color} style={{ background: color }} />
              ))}
            </span>
          </div>
          <div className="acard-tag">{animal.tag}</div>
          <p className="acard-intro">{animal.intro}</p>
          <div className="acard-pills">
            <span className="mini-pill">{animal.cls}</span>
            <span className="mini-pill">{animal.dietType}</span>
            <span className="mini-pill status">{animal.status}</span>
          </div>
          <AnimalAudioControls animal={animal} />
        </div>
      </div>

      {kidConfig.placement === 'bottom-bar' ? <KidVoiceBar animal={animal} /> : null}
      {kidPlaying && kidConfig.showBubble ? <KidVoiceBubble animal={animal} /> : null}
    </article>
  );
}