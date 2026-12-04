'use client';

import { useEffect, useRef, useState } from 'react';
import { useAnimalAudio } from '@/components/audio/AudioProvider';
import { KidAvatarIcon } from '@/components/audio/KidVoiceControls';
import type {
  KidVoiceAvatar,
  KidVoicePlacement,
  KidVoiceTheme,
  KidVoiceTone,
} from '@/lib/audio/kidVoice';

/**
 * 顶栏「童声设置」入口与弹出配置面板：
 * 支持实时调整摆放位置、童趣配色、小朋友口吻、徽章、按钮文案、逐字气泡与音调/语速。
 */

const PLACEMENT_OPTIONS: readonly { readonly id: KidVoicePlacement; readonly label: string }[] = [
  { id: 'bottom-bar', label: '底部语音条' },
  { id: 'audio-row', label: '并排第3钮' },
  { id: 'art-badge', label: '照片角贴纸' },
];

const THEME_OPTIONS: readonly { readonly id: KidVoiceTheme; readonly label: string }[] = [
  { id: 'cream', label: '奶油手账' },
  { id: 'leaf', label: '嫩叶贴纸' },
  { id: 'peach', label: '蜜桃磁带' },
];

const TONE_OPTIONS: readonly { readonly id: KidVoiceTone; readonly label: string }[] = [
  { id: 'curious', label: '6岁好奇宝宝' },
  { id: 'whisper', label: '5岁悄悄话' },
  { id: 'scout', label: '8岁小观察家' },
];

const AVATAR_OPTIONS: readonly { readonly id: KidVoiceAvatar; readonly label: string }[] = [
  { id: 'sun', label: '手绘小太阳' },
  { id: 'panda', label: '小熊猫耳朵' },
  { id: 'hat', label: '小小探险帽' },
];

export function KidVoiceSettings() {
  const { kidConfig, updateKid, resetKid } = useAnimalAudio();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="kid-settings-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`kid-settings-trigger kid-theme-${kidConfig.theme}${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="配置卡片上的小朋友语音样式、口吻与语速"
        onClick={() => setOpen((prev) => !prev)}
      >
        <KidAvatarIcon avatar={kidConfig.avatar} size={18} />
        <span>童声设置</span>
      </button>

      {open ? (
        <section className="kid-settings-popover" role="dialog" aria-label="小朋友语音配置">
          <header className="kid-settings-head">
            <div>
              <h3>小小讲解员配置</h3>
              <p>所有调整实时生效，并自动保存在本机</p>
            </div>
            <button type="button" className="kid-settings-reset" onClick={resetKid}>
              恢复默认
            </button>
          </header>

          <div className="kid-settings-body">
            <div className="kid-cfg-group">
              <span className="kid-cfg-label">摆放位置</span>
              <div className="kid-seg-grid">
                {PLACEMENT_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`kid-seg-btn${kidConfig.placement === item.id ? ' active' : ''}`}
                    onClick={() => updateKid({ placement: item.id })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="kid-cfg-group">
              <span className="kid-cfg-label">童趣手账配色</span>
              <div className="kid-seg-grid">
                {THEME_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`kid-seg-btn kid-theme-chip kid-theme-${item.id}${kidConfig.theme === item.id ? ' active' : ''}`}
                    onClick={() => updateKid({ theme: item.id })}
                  >
                    <i className="kid-theme-dot" aria-hidden="true" />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="kid-cfg-group">
              <span className="kid-cfg-label">小朋友口吻</span>
              <div className="kid-seg-grid">
                {TONE_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`kid-seg-btn${kidConfig.tone === item.id ? ' active' : ''}`}
                    onClick={() => updateKid({ tone: item.id })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="kid-cfg-group">
              <span className="kid-cfg-label">小讲解员徽章</span>
              <div className="kid-seg-grid">
                {AVATAR_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`kid-seg-btn${kidConfig.avatar === item.id ? ' active' : ''}`}
                    onClick={() => updateKid({ avatar: item.id })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="kid-cfg-group">
              <span className="kid-cfg-label">按钮文案</span>
              <input
                type="text"
                className="kid-cfg-input"
                maxLength={10}
                value={kidConfig.buttonLabel}
                placeholder="例如：听小朋友讲"
                onChange={(event) => updateKid({ buttonLabel: event.target.value })}
              />
            </label>

            <button
              type="button"
              className="kid-toggle-row"
              aria-pressed={kidConfig.showBubble}
              onClick={() => updateKid({ showBubble: !kidConfig.showBubble })}
            >
              <span>播放时展开「逐字跟读」对话气泡</span>
              <span className={`kid-switch${kidConfig.showBubble ? ' on' : ''}`} aria-hidden="true" />
            </button>

            <div className="kid-slider-row">
              <label className="kid-slider-box">
                <span className="kid-cfg-label">
                  <span>童声音调</span>
                  <small>{kidConfig.pitch.toFixed(2)}</small>
                </span>
                <input
                  type="range"
                  min="1.0"
                  max="1.8"
                  step="0.05"
                  value={kidConfig.pitch}
                  onChange={(event) => updateKid({ pitch: parseFloat(event.target.value) })}
                />
              </label>

              <label className="kid-slider-box">
                <span className="kid-cfg-label">
                  <span>说话语速</span>
                  <small>{kidConfig.rate.toFixed(2)}x</small>
                </span>
                <input
                  type="range"
                  min="0.8"
                  max="1.3"
                  step="0.05"
                  value={kidConfig.rate}
                  onChange={(event) => updateKid({ rate: parseFloat(event.target.value) })}
                />
              </label>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
