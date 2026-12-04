'use client';

import { useState } from 'react';
import { LuckyMascot3D } from '@/components/zoo/LuckyMascot3D';

/** 右下角 Lucky 电子导览萌宠：默认收起气泡，点萌宠或换秘密时展开并触发 3D 挥手。 */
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

      <button type="button" className="lucky-btn" aria-label="点击或拖动和 Lucky 导览萌宠互动" onClick={handleToggle}>
        <LuckyMascot3D size={74} waveToken={waveToken} allowOrbit autoReturnOrbit />
        <span className="lucky-name-pill">Lucky</span>
      </button>
    </div>
  );
}