'use client';

import { LuckyMascot } from '@/components/zoo/art';

/** 右下角 Lucky 电子导览萌宠：默认收起气泡，点萌宠或换秘密时展开。 */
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
          <button type="button" className="lucky-mini-btn" onClick={onNextTip}>
            换个小秘密
          </button>
          <button type="button" className="lucky-mini-btn" onClick={onOpenAnimal}>
            去看它
          </button>
        </div>
      </div>

      <button type="button" className="lucky-btn" aria-label="点击和 Lucky 导览萌宠互动" onClick={onToggleBubble}>
        <LuckyMascot size={64} />
        <span className="lucky-name-pill">Lucky</span>
      </button>
    </div>
  );
}