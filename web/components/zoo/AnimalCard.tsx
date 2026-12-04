'use client';

import type { KeyboardEvent, MouseEvent } from 'react';
import { AnimalAudioControls } from '@/components/audio/AnimalAudioControls';
import { AnimalArt, CardMotif } from '@/components/zoo/art';
import type { Animal } from '@/lib/zoo/types';

/**
 * 物种特征卡片。
 *
 * 装帧主题（.theme-*）按动物纲与栖息地类型分化，让同一列表里的卡片自然错落成画册质感。
 * 卡片整体可点击打开详情档案；卡内两个语音按钮独立触发（见 ADR 0001），
 * 因此卡片容器使用 role="button" 而非 <button>，避免嵌套按钮的非法结构。
 */
export function AnimalCard({ animal, onOpen }: { animal: Animal; onOpen: (id: string) => void }) {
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
      className={`acard theme-${animal.cardTheme}`}
      style={{ ['--ac-accent' as string]: animal.zoneAccent }}
      role="button"
      tabIndex={0}
      aria-label={`打开「${animal.name}」的档案`}
      data-animal-card={animal.id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <CardMotif pattern={animal.pattern} color={animal.palette[0]} />
      <AnimalArt animal={animal} />
      <div className="acard-body">
        <div className="acard-head">
          <h3 className="acard-name">{animal.name}</h3>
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
    </article>
  );
}