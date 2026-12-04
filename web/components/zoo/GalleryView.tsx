'use client';

import { AnimalCard } from '@/components/zoo/AnimalCard';
import { ANIMALS, CLASSES, matchesQuery } from '@/lib/zoo/model';

/** 全屏博物图鉴大厅：按动物纲筛选 + 关键词检索，网格铺开全部物种。 */
export function GalleryView({
  query,
  clsFilter,
  onClsFilterChange,
  onReset,
  onOpen,
  onZoom,
}: {
  query: string;
  clsFilter: string;
  onClsFilterChange: (cls: string) => void;
  onReset: () => void;
  onOpen: (id: string) => void;
  onZoom: (id: string) => void;
}) {
  const list = ANIMALS.filter(
    (animal) =>
      (clsFilter === 'all' || animal.cls === clsFilter) && matchesQuery(animal, query),
  ).sort((a, b) => Number(b.hasArt) - Number(a.hasArt));

  const illustrated = ANIMALS.filter((animal) => animal.hasArt).length;

  return (
    <section className="gallery-view" aria-label="Lucky动物园全量动物图鉴">
      <div className="gallery-toolbar">
        <div className="cluster-pills" role="group" aria-label="图鉴分类筛选">
          <button
            type="button"
            className="cluster-pill"
            style={{ ['--c' as string]: '#2A2520' }}
            aria-pressed={clsFilter === 'all'}
            onClick={() => onClsFilterChange('all')}
          >
            <i className="dot" />
            全部 {ANIMALS.length}
          </button>
          {CLASSES.map((entry) => (
            <button
              key={entry.cls}
              type="button"
              className="cluster-pill"
              style={{ ['--c' as string]: '#2D6A4F' }}
              aria-pressed={clsFilter === entry.cls}
              onClick={() => onClsFilterChange(entry.cls)}
            >
              <i className="dot" />
              {entry.cls} {entry.count}
            </button>
          ))}
        </div>
        <div className="gallery-summary">
          共 {list.length} 种动物（已绘博物插图 {illustrated} 种，持续更新中）
        </div>
      </div>

      {list.length === 0 ? (
        <div className="gallery-empty">
          <p>没有找到匹配的动物朋友，换个关键词试试吧。</p>
          <button type="button" onClick={onReset}>
            查看全部动物
          </button>
        </div>
      ) : (
        <div className="gallery-grid">
          {list.map((animal) => (
            <AnimalCard key={animal.id} animal={animal} onOpen={onOpen} onZoom={onZoom} />
          ))}
        </div>
      )}
    </section>
  );
}