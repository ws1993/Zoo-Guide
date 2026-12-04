'use client';

import { KidVoiceSettings } from '@/components/audio/KidVoiceSettings';
import { SoundToggle } from '@/components/audio/SoundToggle';
import { STATS } from '@/lib/zoo/model';

/** 顶栏：品牌、视图切换、搜索、探索进度与声音总开关。 */
export function TopBar({
  mode,
  onModeChange,
  query,
  onQueryChange,
  visitedCount,
}: {
  mode: 'map' | 'gallery';
  onModeChange: (mode: 'map' | 'gallery') => void;
  query: string;
  onQueryChange: (query: string) => void;
  visitedCount: number;
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-seal" aria-hidden="true">
          <svg width="42" height="42" viewBox="0 0 96 96">
            <path d="M18 45 C12.5 34.5 14 21.5 22.5 19 C30 16.8 38.5 22.5 42 30.5 Z" fill="#FBF7EC" />
            <path d="M78 45 C83.5 34.5 82 21.5 73.5 19 C66 16.8 57.5 22.5 54 30.5 Z" fill="#FBF7EC" />
            <path d="M21 42 C17.5 34.5 18.5 25.5 24 24 C29 22.6 34.5 26.5 37.5 32 Z" fill="#C95E26" />
            <path d="M75 42 C78.5 34.5 77.5 25.5 72 24 C67 22.6 61.5 26.5 58.5 32 Z" fill="#C95E26" />
            <path d="M48 25.5 C66.5 25.5 79.5 35.5 80.5 51.5 C81.5 65.5 69.5 77.5 48 77.5 C26.5 77.5 14.5 65.5 15.5 51.5 C16.5 35.5 29.5 25.5 48 25.5 Z" fill="#DF7730" />
            <ellipse cx="36.5" cy="39.5" rx="4.6" ry="2.8" transform="rotate(-14 36.5 39.5)" fill="#FBF7EC" />
            <ellipse cx="59.5" cy="39.5" rx="4.6" ry="2.8" transform="rotate(14 59.5 39.5)" fill="#FBF7EC" />
            <path d="M18.5 53.5 C20 47.5 26.5 47.5 29.5 52.5 C31.5 56 32.5 63.5 36.5 63.5 C39.5 63.5 40 53.5 48 53.5 C56 53.5 56.5 63.5 59.5 63.5 C63.5 63.5 64.5 56 66.5 52.5 C69.5 47.5 76 47.5 77.5 53.5 C78.2 64.5 67 74.8 48 74.8 C29 74.8 17.8 64.5 18.5 53.5 Z" fill="#FBF7EC" />
            <path d="M32.8 51.5 C32.6 56.2 33.8 60.8 36.2 61.6 C38.5 60.8 38.6 56.2 38.2 51.5 Z" fill="#C45622" />
            <path d="M63.2 51.5 C63.4 56.2 62.2 60.8 59.8 61.6 C57.5 60.8 57.4 56.2 57.8 51.5 Z" fill="#C45622" />
            <circle cx="35.5" cy="49.5" r="4.3" fill="#1E4A36" />
            <circle cx="34.1" cy="48" r="1.35" fill="#FBF7EC" />
            <circle cx="60.5" cy="49.5" r="4.3" fill="#1E4A36" />
            <circle cx="59.1" cy="48" r="1.35" fill="#FBF7EC" />
            <path d="M43.4 58.2 C43.4 56.6 45 55.8 48 55.8 C51 55.8 52.6 56.6 52.6 58.2 C52.6 60.4 49.8 62.8 48 62.8 C46.2 62.8 43.4 60.4 43.4 58.2 Z" fill="#1E4A36" />
            <path d="M43.4 66 Q48 70 52.6 66" fill="none" stroke="#1E4A36" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 className="brand-name">Lucky动物园</h1>
          <p className="brand-sub">
            森屿手账 · {STATS.zones} 个自然生态区与 {STATS.animals} 位动物朋友
          </p>
        </div>
      </div>

      <nav className="nav-center">
        <div className="mode-switch" role="group" aria-label="页面视图切换">
          <button
            type="button"
            className="mode-btn"
            aria-pressed={mode === 'map'}
            onClick={() => onModeChange('map')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
              <line x1="9" y1="3" x2="9" y2="18" />
              <line x1="15" y1="6" x2="15" y2="21" />
            </svg>
            漫游地图
          </button>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={mode === 'gallery'}
            onClick={() => onModeChange('gallery')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            完整图鉴
          </button>
        </div>
      </nav>

      <div className="top-right">
        <label className="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <line x1="20" y1="20" x2="16.4" y2="16.4" />
          </svg>
          <input
            type="search"
            value={query}
            placeholder="找动物、食性或展区…"
            aria-label="搜索动物或展区"
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </label>

        <div className="footprint-pill" title="已探访的生态区数量">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <ellipse cx="12" cy="15.5" rx="5.2" ry="5.6" />
            <circle cx="6.5" cy="8.2" r="2.1" />
            <circle cx="10.2" cy="6.2" r="2.2" />
            <circle cx="14.2" cy="6.4" r="2.1" />
            <circle cx="17.6" cy="8.8" r="1.9" />
          </svg>
          已探索 {visitedCount} / {STATS.zones} 区
        </div>

        <KidVoiceSettings />
        <SoundToggle />
      </div>
    </header>
  );
}