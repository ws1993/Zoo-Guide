'use client';

import { useEffect, useRef, useState } from 'react';
import { LuckyMascot } from '@/components/zoo/art';
import { LUCKY_MASCOT_URL } from '@/lib/zoo/model';

export interface LuckyMascotArtProps {
  size?: number;
  /** 每次递增触发一次软萌弹跳 + 轻摇打招呼动效。 */
  bounceToken?: number;
  /** 可显式传入图片 URL，默认自动读取 public/assets/mascot/lucky-guide.*。 */
  src?: string | null;
  className?: string;
}

/**
 * Lucky 软陶盲盒渲染图 + 轻量呼吸/轻摇/悬停/点击弹跳动效（零 WebGL 负担）。
 * - 图像存在时自动加载展示，缺失或加载失败时无缝回退至原 SVG `LuckyMascot`
 * - 动效使用 GPU 合成层 transform + 按 dt 积分驱动，不受 Windows MinAnimate=0 冻结影响
 */
export function LuckyMascotArt({
  size = 76,
  bounceToken = 0,
  src = LUCKY_MASCOT_URL,
  className = '',
}: LuckyMascotArtProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const bounceStartRef = useRef<number>(-10);
  const bounceTokenRef = useRef<number>(bounceToken);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (bounceToken !== bounceTokenRef.current) {
      bounceTokenRef.current = bounceToken;
      bounceStartRef.current = performance.now() / 1000;
    }
  }, [bounceToken]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const img = imgRef.current;
    if (!wrap || !img || !src || imgError) return;

    let rafId = 0;
    let isHovered = false;
    let hoverEnergy = 0;
    let isVisible = true;
    let inViewport = true;
    let lastSec = performance.now() / 1000;
    let swayPhase = 0;

    const onEnter = () => {
      isHovered = true;
    };
    const onLeave = () => {
      isHovered = false;
    };
    const onVisibility = () => {
      isVisible = document.visibilityState === 'visible';
      lastSec = performance.now() / 1000;
    };

    wrap.addEventListener('pointerenter', onEnter);
    wrap.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) inViewport = entry.isIntersecting;
        },
        { threshold: 0.01 },
      );
      observer.observe(wrap);
    }

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (!isVisible || !inViewport) return;

      const nowSec = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0, nowSec - lastSec));
      lastSec = nowSec;

      const hoverAlpha = 1 - Math.exp(-6.0 * dt);
      hoverEnergy += ((isHovered ? 1 : 0) - hoverEnergy) * hoverAlpha;

      // 连续相位积分：呼吸与轻摇平顺无跳变
      swayPhase += dt * (1.7 + hoverEnergy * 0.65);

      const breath = Math.sin(swayPhase * 1.15);
      const swayDeg = Math.sin(swayPhase) * (2.2 + hoverEnergy * 1.1);

      // 点击弹跳 + 开心轻摆（0.95 秒）
      const elapsed = nowSec - bounceStartRef.current;
      let hopPx = 0;
      let wiggleDeg = 0;
      let squash = 0;
      if (elapsed >= 0 && elapsed <= 0.95) {
        const p = elapsed / 0.95;
        const env = Math.sin(p * Math.PI);
        const hopAmp = Math.max(4, size * 0.075);
        hopPx = Math.abs(Math.sin(p * Math.PI * 2)) * hopAmp * env;
        wiggleDeg = Math.sin(p * Math.PI * 4) * 6.5 * env;
        squash = Math.sin(p * Math.PI * 4) * 0.055 * env;
      }

      const floatPx = breath * Math.max(1.6, size * 0.022) + hoverEnergy * 2.5 + hopPx;
      const scaleBase = 1 + hoverEnergy * 0.035;
      const scaleX = scaleBase * (1 - breath * 0.01 - squash);
      const scaleY = scaleBase * (1 + breath * 0.014 + squash);
      const rot = swayDeg + wiggleDeg;

      img.style.transform = `translate3d(0, ${(-floatPx).toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, [size, src, imgError]);

  if (!src || imgError) {
    return <LuckyMascot size={size} />;
  }

  return (
    <div
      ref={wrapRef}
      className={`lucky-pet-visual lucky-art-shell${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      data-mascot-slot="lucky"
      data-mascot-engine="image-art"
    >
      {/* 静态导出无图片优化管线，直接使用固定尺寸位图 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt="Lucky 小熊猫软陶导览萌宠"
        className="lucky-art-img"
        draggable={false}
        decoding="async"
        onError={() => setImgError(true)}
      />
    </div>
  );
}
