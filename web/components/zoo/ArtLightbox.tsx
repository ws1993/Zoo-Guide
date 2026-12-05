'use client';

import { useEffect, useRef } from 'react';
import type { Animal } from '@/lib/zoo/types';

/**
 * 原图查看器：卡片/详情卡上的 258px 预览图 → 点开看原图。
 *
 * 设计取舍：原图只在用户主动点开时才发起请求，因此首屏列表只下载缩略图，
 * 「加载慢」的根因（列表位解码整张 300KB 版画）被彻底移除，同时不牺牲细节查看能力。
 * 交互与 DetailModal 保持一致：Esc / 点遮罩 / 关闭按钮均可退出，打开期间锁定背景滚动。
 */
export function ArtLightbox({ animal, onClose }: { animal: Animal | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!animal) return;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [animal, onClose]);

  if (!animal || !animal.artUrl) return null;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${animal.name} 博物插图原图`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <figure className="lightbox-card">
        <button ref={closeRef} type="button" className="lightbox-close" aria-label="关闭原图" onClick={onClose}>
          ✕
        </button>
        {/* 原图按需加载：仅在用户点开时请求，列表首屏不受影响。 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lightbox-img" src={animal.artUrl} alt={`${animal.name}博物插图原图`} decoding="async" />
        <figcaption className="lightbox-cap">
          <strong>{animal.name}</strong>
          <span>{animal.en} · 原图</span>
        </figcaption>
      </figure>
    </div>
  );
}
