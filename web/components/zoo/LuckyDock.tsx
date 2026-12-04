'use client';

import { useState } from 'react';
import { LuckyMascotArt } from '@/components/zoo/LuckyMascotArt';
import { LUCKY_MASCOT_THUMB_URL, LUCKY_MASCOT_URL } from '@/lib/zoo/model';

/** 右下角 Lucky 电子导览萌宠：加载软陶生图并附带呼吸/轻摇/点击弹跳，缺失时自动回退 SVG。 */
export function LuckyDock({
  text,
  bubbleOpen,
  onToggleBubble,
  onCloseBubble,
  onNextTip,
  onOpenAnimal,
}: {
  text: string;
  bubbleOpen: boolean;
  onToggleBubble: () => void;
  onCloseBubble: () => void;
  onNextTip: () => void;
  onOpenAnimal: () => void;
}) {
  const [waveToken, setWaveToken] = useState(0);

  const handleToggle = () => {
    setWaveToken((n) => n + 1);
    onToggleBubble();
  };

  const handleNextTip = () => {
    setWaveToken((n) => n + 1);
    onNextTip();
  };

  return (
    <div className="lucky-dock">
      <div className={`lucky-bubble${bubbleOpen ? '' : ' hidden'}`} role="status">
        <div className="lucky-bubble-head">
          <span>Lucky 小队长</span>
          <button type="button" className="lucky-bubble-close" aria-label="收起提示" onClick={onCloseBubble}>
            ×
          </button>
        </div>
        <div>{text}</div>
        <div className="lucky-bubble-actions">
          <button type="button" className="lucky-mini-btn" onClick={handleNextTip}>
            换个小秘密
          </button>
          <button type="button" className="lucky-mini-btn" onClick={onOpenAnimal}>
            去看它
          </button>
        </div>
      </div>

      <button
        type="button"
        className="lucky-btn is-art-mascot"
        aria-label="点击和 Lucky 导览萌宠互动"
        onClick={handleToggle}
      >
        {/* 浮窗只显示 76px，用 208px 缩略图；缩略图缺失时回退原图。 */}
        <LuckyMascotArt
          size={76}
          bounceToken={waveToken}
          src={LUCKY_MASCOT_THUMB_URL ?? LUCKY_MASCOT_URL}
        />
        <span className="lucky-name-pill">Lucky</span>
      </button>
    </div>
  );
}