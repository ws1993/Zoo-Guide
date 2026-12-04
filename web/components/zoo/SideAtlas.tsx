'use client';

import { AnimalCard } from '@/components/zoo/AnimalCard';
import { ANIMALS, animalsInZone, matchesQuery } from '@/lib/zoo/model';
import type { Animal, Zone } from '@/lib/zoo/types';

/**
 * 右侧"博物画栏"：展区横幅 + 动物纲筛选 + 卡片流。
 * 有搜索词时把数据源从"当前展区"切换为"全园"，横幅文案同步变化。
 */
export function SideAtlas({
  zone,
  query,
  clsFilter,
  onClsFilterChange,
  onReset,
  onOpen,
  onZoom,
}: {
  zone: Zone;
  query: string;
  clsFilter: string;
  onClsFilterChange: (cls: string) => void;
  onReset: () => void;
  onOpen: (id: string) => void;
  onZoom: (id: string) => void;
}) {
  const searching = query.trim().length > 0;
  const zoneAnimals = animalsInZone(zone.id);

  const pool: readonly Animal[] = searching
    ? ANIMALS.filter((animal) => matchesQuery(animal, query))
    : zoneAnimals;

  const classes = ['all', ...new Set(pool.map((animal) => animal.cls))];
  const filtered = clsFilter === 'all' ? pool : pool.filter((animal) => animal.cls === clsFilter);
  // 有真实插图的排前面，让首屏就能看到精美博物画。
  const sorted = [...filtered].sort((a, b) => Number(b.hasArt) - Number(a.hasArt));

  return (
    <aside className="side-atlas" aria-label="展区动物博物卡">
      <div className="zone-banner" style={{ ['--zb-tint' as string]: zone.tint }}>
        <div className="zone-banner-top">
          <h2>{searching ? '搜索结果' : zone.name}</h2>
          <span className="zone-count-tag">
            {searching ? `全园 ${sorted.length} 位` : `${zoneAnimals.length} 位邻居`}
          </span>
        </div>
        <p className="zone-slogan">
          {searching ? `正在全园寻找与「${query.trim()}」相关的动物朋友` : zone.slogan}
        </p>
        {!searching && (
          <div className="zone-meta-row">
            <span className="zone-meta-chip">地标：{zone.landmark}</span>
            <span className="zone-meta-chip">听见：{zone.sound}</span>
          </div>
        )}
      </div>

      <div className="class-filter-row" role="group" aria-label="按动物纲筛选">
        {classes.map((cls) => (
          <button
            key={cls}
            type="button"
            className="chip-btn"
            aria-pressed={clsFilter === cls}
            onClick={() => onClsFilterChange(cls)}
          >
            {cls === 'all' ? `全部 (${pool.length})` : cls}
          </button>
        ))}
      </div>

      <div className="card-stream">
        {sorted.length === 0 ? (
          <div className="gallery-empty">
            <p>这个筛选下暂时没有找到动物朋友。</p>
            <button type="button" onClick={onReset}>
              回到当前展区
            </button>
          </div>
        ) : (
          sorted.map((animal) => (
            <AnimalCard key={animal.id} animal={animal} onOpen={onOpen} onZoom={onZoom} />
          ))
        )}
      </div>
    </aside>
  );
}