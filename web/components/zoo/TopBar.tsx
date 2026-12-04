'use client';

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
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3c4.5 0 8 3.2 8 7.6 0 4.8-3.8 8.4-8 10.4-4.2-2-8-5.6-8-10.4C4 6.2 7.5 3 12 3z" />
            <circle cx="12" cy="10.2" r="2.6" />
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

        <SoundToggle />
      </div>
    </header>
  );
}