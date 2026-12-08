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
import type { ActivityType, Animal, AnimalClass } from '@/lib/zoo/types';

function frameClassForAnimal(cls: AnimalClass): 'cls-mammal' | 'cls-bird' | 'cls-reptile' {
  if (cls === '鸟纲') return 'cls-bird';
  if (cls === '爬行纲' || cls === '两栖纲') return 'cls-reptile';
  return 'cls-mammal';
}

/** 极简线性昼/夜/晨昏作息图标（替代系统彩色 emoji，贴合博物手账纸感）。 */
function ActiveTimeIcon({ active }: { active: ActivityType }) {
  if (active === '昼行') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
      </svg>
    );
  }
  if (active === '夜行') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 6v3M5.6 10.6l2 2M18.4 10.6l-2 2" />
    </svg>
  );
}

/**
 * 物种特征卡片（方案 A · 田野标本票据）。
 *
 * 在全站统一暖纸体系下，由数据驱动四层差异化表达：
 * 1. 左侧展区撕票票根（展区柔和纸染 + 标本编号 + 竖排展区短名 + 昼夜图标）；
 * 2. 插图画框按动物纲微变（哺乳拍立得 / 鸟纲林冠拱门 / 爬行两栖切角标本）；
 * 3. 右上角保护等级博物印章（国家一级朱砂印 / 国家二级赭石印）+ 底纹角印；
 * 4. 具象食谱签与作息签替代枯燥文字胶囊。
 *
 * 卡片整体可点击打开详情档案；卡内语音按钮独立触发（见 ADR 0001），
 * 因此容器使用 role="button" 而非 <button>，避免嵌套按钮的非法结构。
 * 插图位读 258px 预览图，点击插图可单独查看原图（onZoom）。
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
  const frameClass = frameClassForAnimal(animal.cls);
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
      style={{
        ['--ac-accent' as string]: animal.zoneAccent,
        ['--ac-tint' as string]: animal.zoneTint,
      }}
      role="button"
      tabIndex={0}
      aria-label={`打开「${animal.name}」的档案`}
      data-animal-card={animal.id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="acard-ticket">
        <div className="acard-stub" aria-hidden="true">
          <span className="acard-stub-no">{animal.specimenNo}</span>
          <span className="acard-stub-zone">{animal.zoneShortName}</span>
          <span className="acard-stub-active" title={`${animal.active}活动`}>
            <ActiveTimeIcon active={animal.active} />
          </span>
        </div>

        <div className="acard-content">
          <CardMotif pattern={animal.pattern} color={animal.palette[0]} />

          <div className="acard-main">
            <div className={`acard-art-slot ${frameClass}`}>
              <AnimalArt animal={animal} onZoom={onZoom} />
              <span className="acard-class-tag" aria-hidden="true">
                {animal.cls}
              </span>
              {kidConfig.placement === 'art-badge' ? <KidVoiceArtSticker animal={animal} /> : null}
            </div>

            <div className="acard-body">
              <div className="acard-head">
                <div className="acard-title-group">
                  <h3 className="acard-name">{animal.name}</h3>
                  {hasPet ? <span className="acard-pet-badge">✨ 3D萌宠</span> : null}
                </div>
                <span className={`acard-seal is-${animal.statusTier}`}>{animal.status}</span>
              </div>
              <div className="acard-tag">{animal.tag}</div>
              <p className="acard-intro">{animal.intro}</p>
              <div className="acard-facts">
                <span className="acard-fact-chip is-food">食谱 · {animal.food}</span>
                <span className="acard-fact-chip">
                  <ActiveTimeIcon active={animal.active} />
                  {animal.active}出没
                </span>
              </div>
            </div>
          </div>

          <div className="acard-audio-bar">
            <AnimalAudioControls animal={animal} />
          </div>

          {kidConfig.placement === 'bottom-bar' ? <KidVoiceBar animal={animal} /> : null}
          {kidPlaying && kidConfig.showBubble ? <KidVoiceBubble animal={animal} /> : null}
        </div>
      </div>
    </article>
  );
}
