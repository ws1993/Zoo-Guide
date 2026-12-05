'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimalAudioControls } from '@/components/audio/AnimalAudioControls';
import { isPlaying, useAnimalAudio } from '@/components/audio/AudioProvider';
import { KidVoiceBar, KidVoiceBubble } from '@/components/audio/KidVoiceControls';
import { AnimalArt } from '@/components/zoo/art';
import { TigerPet25D } from '@/components/zoo/TigerPet25D';
import { getZone, heightCompare } from '@/lib/zoo/model';
import { getInteractivePet } from '@/lib/zoo/petPilot';
import type { Animal } from '@/lib/zoo/types';

/**
 * 对开博物详情弹卡：左页插图（试点物种默认切至可互动 2.5D 萌宠，可一键切回博物版画）与分类，
 * 右页档案、语音、身高对比与冷知识翻牌。
 * 左页版画位与卡片一样读 258px 预览图（不解码原图），点插图才按需打开原图查看器。
 * 语音按钮与卡片内的一致（独立触发 + 单通道互斥），萌宠自动与当前物种语音态联动。
 */
export function DetailModal({
  animal,
  onClose,
  onZoom,
}: {
  animal: Animal | null;
  onClose: () => void;
  onZoom?: ((id: string) => void) | undefined;
}) {
  const { activeKey, kidConfig, muted, toggleCall } = useAnimalAudio();
  // 冷知识展开态与「切回博物版画」态均按物种记录：切换物种自然重置，无需在 effect 里 setState。
  const [openFactId, setOpenFactId] = useState<string | null>(null);
  const [artModeAnimalId, setArtModeAnimalId] = useState<string | null>(null);
  const factOpen = animal !== null && openFactId === animal.id;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!animal) return;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    // 弹卡打开期间锁定背景滚动，关闭后恢复原值。
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [animal, onClose]);

  if (!animal) return null;

  const zone = getZone(animal.zone);
  const compare = heightCompare(animal);
  const petSpec = getInteractivePet(animal.id);
  const showingPet = petSpec !== null && artModeAnimalId !== animal.id;

  const activePetAudioKind = isPlaying(activeKey, 'call', animal.id)
    ? 'call'
    : isPlaying(activeKey, 'kid', animal.id)
      ? 'kid'
      : isPlaying(activeKey, 'name', animal.id)
        ? 'name'
        : null;

  return (
    <div
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="animalDetailName"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <article className="spread-card" style={{ ['--sp-tint' as string]: zone?.tint ?? '#E6F3EA' }}>
        <div className={`spread-left${showingPet ? ' is-pet-mode' : ''}`}>
          {petSpec ? (
            <div className="spread-mode-switch" role="tablist" aria-label="切换展示形态">
              <button
                type="button"
                role="tab"
                aria-selected={showingPet}
                className={`spread-mode-tab${showingPet ? ' is-active' : ''}`}
                onClick={() => setArtModeAnimalId(null)}
              >
                ✨ 3D 萌宠
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!showingPet}
                className={`spread-mode-tab${!showingPet ? ' is-active' : ''}`}
                onClick={() => setArtModeAnimalId(animal.id)}
              >
                博物版画
              </button>
            </div>
          ) : null}

          {showingPet && petSpec ? (
            <TigerPet25D
              key={animal.id}
              spec={petSpec}
              variant="modal"
              activeAudioKind={activePetAudioKind}
              onTriggerCall={
                animal.callUrl && !muted
                  ? () => {
                      if (!isPlaying(activeKey, 'call', animal.id)) {
                        toggleCall(animal);
                      }
                    }
                  : undefined
              }
            />
          ) : (
            <div className="spread-art">
              {/* 详情位 260px 用 258px 预览图（≈1:1 免放大），点插图才请求原图。 */}
              <AnimalArt animal={animal} onZoom={onZoom} />
            </div>
          )}

          <div className="spread-taxon">
            <span>{animal.cls}</span>
            <span>{animal.order}</span>
            <span>{animal.family}</span>
          </div>
        </div>

        <div className="spread-right">
          <button ref={closeRef} type="button" className="modal-close" aria-label="关闭动物档案" onClick={onClose}>
            ✕
          </button>

          <div className="spread-title-row">
            <h3 id="animalDetailName">{animal.name}</h3>
            <p className="spread-en">{animal.en}</p>
            <div className="spread-badges">
              <span className="spread-badge">{animal.zoneName}</span>
              <span className="spread-badge warm">{animal.status}</span>
              <span className="spread-badge lake">{animal.habitat}</span>
            </div>
          </div>

          <AnimalAudioControls animal={animal} variant="detail" />
          <div className="detail-kid-voice">
            <KidVoiceBar animal={animal} variant="detail" />
            {isPlaying(activeKey, 'kid', animal.id) && kidConfig.showBubble ? (
              <KidVoiceBubble animal={animal} />
            ) : null}
          </div>

          <p className="spread-intro">{animal.intro}</p>

          <div className="info-strip">
            <div className="info-cell">
              <span>爱吃什么</span>
              <strong>{animal.food}</strong>
            </div>
            <div className="info-cell">
              <span>活跃时间</span>
              <strong>{animal.active}活动</strong>
            </div>
            <div className="info-cell">
              <span>个性标签</span>
              <strong>{animal.tag}</strong>
            </div>
          </div>

          <div className="height-box">
            <div className="height-head">
              <b>和 6 岁小朋友比一比</b>
              <span>{compare.label}</span>
            </div>
            <div className="height-bars">
              <div className="hbar-row">
                <span>6 岁小朋友</span>
                <div className="hbar-track">
                  <div className="hbar-fill kid" style={{ width: `${compare.kidPct}%` }} />
                </div>
              </div>
              <div className="hbar-row">
                <span>{animal.name}</span>
                <div className="hbar-track">
                  <div className="hbar-fill" style={{ width: `${compare.aniPct}%` }} />
                </div>
              </div>
            </div>
            <p className="height-note">{compare.summary}</p>
          </div>

          <button
            type="button"
            className="fact-flip"
            aria-expanded={factOpen}
            onClick={() => setOpenFactId(factOpen ? null : animal.id)}
          >
            <div className="fact-flip-top">
              <span>神奇冷知识（点我揭晓秘密）</span>
              <span>{factOpen ? '收起' : '展开'}</span>
            </div>
            {factOpen && <p className="fact-flip-body">{animal.fact}</p>}
          </button>
        </div>
      </article>
    </div>
  );
}