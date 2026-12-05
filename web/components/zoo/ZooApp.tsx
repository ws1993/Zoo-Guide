'use client';

import { useCallback, useMemo, useState } from 'react';
import { AudioProvider } from '@/components/audio/AudioProvider';
import { ArtLightbox } from '@/components/zoo/ArtLightbox';
import { DetailModal } from '@/components/zoo/DetailModal';
import { GalleryView } from '@/components/zoo/GalleryView';
import { LuckyDock } from '@/components/zoo/LuckyDock';
import { MapStage } from '@/components/zoo/MapStage';
import { SideAtlas } from '@/components/zoo/SideAtlas';
import { TopBar } from '@/components/zoo/TopBar';
import {
  ANIMALS,
  ANIMAL_BY_ID,
  animalsInZone,
  CLUSTER_BY_ID,
  ZONES,
  ZONE_BY_ID,
} from '@/lib/zoo/model';

/**
 * 页面状态容器：集中持有视图、筛选、探索进度与弹卡状态，
 * 子组件全部无状态（受控），便于单独测试与复用。
 */

const INITIAL_ZONE_ID = 'panda';
const INITIAL_TIP = '欢迎来到 Lucky动物园！点击地图上的圆徽，看看谁住在翠绿竹谷和阳光草原里吧。';

export function ZooApp() {
  const [mode, setMode] = useState<'map' | 'gallery'>('map');
  const [cluster, setCluster] = useState('all');
  const [zoneId, setZoneId] = useState(INITIAL_ZONE_ID);
  const [clsFilter, setClsFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set([INITIAL_ZONE_ID]));
  const [detailId, setDetailId] = useState<string | null>(null);
  const [luckyAnimalId, setLuckyAnimalId] = useState(INITIAL_ZONE_ID);
  /** 正在查看原图的物种 id（与档案弹卡互不影响，原图层覆盖在最上面）。 */
  const [zoomId, setZoomId] = useState<string | null>(null);
  const [luckyText, setLuckyText] = useState(INITIAL_TIP);
  const [bubbleOpen, setBubbleOpen] = useState(false);

  const zone = ZONE_BY_ID[zoneId] ?? ZONES[0]!;
  const detailAnimal = detailId ? (ANIMAL_BY_ID[detailId] ?? null) : null;
  const zoomAnimal = zoomId ? (ANIMAL_BY_ID[zoomId] ?? null) : null;

  const selectZone = useCallback((nextZoneId: string) => {
    const nextZone = ZONE_BY_ID[nextZoneId];
    if (!nextZone) return;

    setZoneId(nextZoneId);
    setClsFilter('all');
    setVisited((previous) => {
      if (previous.has(nextZoneId)) return previous;
      const next = new Set(previous);
      next.add(nextZoneId);
      return next;
    });

    // 只同步 Lucky 的口吻与主角，不主动弹窗：气泡仅在用户点击 Lucky 时展开。
    const lead = animalsInZone(nextZoneId)[0];
    if (lead) {
      setLuckyAnimalId(lead.id);
      setLuckyText(lead.luckyTip);
    }
  }, []);

  const changeCluster = useCallback(
    (nextCluster: string) => {
      setCluster(nextCluster);
      setClsFilter('all');
      if (nextCluster === 'all') return;

      const clusterZones = CLUSTER_BY_ID[nextCluster]?.zones ?? [];
      if (!clusterZones.includes(zoneId)) {
        const first = clusterZones[0];
        if (first) setZoneId(first);
      }
    },
    [zoneId],
  );

  const changeMode = useCallback((nextMode: 'map' | 'gallery') => {
    setMode(nextMode);
    setClsFilter('all');
  }, []);

  const changeQuery = useCallback((nextQuery: string) => {
    setQuery(nextQuery);
    setClsFilter('all');
  }, []);

  const resetFilters = useCallback(() => {
    setQuery('');
    setClsFilter('all');
  }, []);

  const nextLuckyTip = useCallback(() => {
    const featured = ANIMALS.filter((animal) => animal.hasArt);
    const pool = featured.length > 0 ? featured : ANIMALS;
    const next = pool[Math.floor(Math.random() * pool.length)];
    if (!next) return;

    setLuckyAnimalId(next.id);
    setLuckyText(next.luckyTip);
    setZoneId(next.zone);
    setVisited((previous) => new Set(previous).add(next.zone));
    setBubbleOpen(true);
  }, []);

  const openDetail = useCallback((id: string) => setDetailId(id), []);
  const closeDetail = useCallback(() => setDetailId(null), []);
  const openZoom = useCallback((id: string) => setZoomId(id), []);
  const closeZoom = useCallback(() => setZoomId(null), []);

  const openLuckyAnimal = useCallback(() => {
    setDetailId(luckyAnimalId);
  }, [luckyAnimalId]);

  const workspace = useMemo(
    () => (
      <main className="workspace">
        <MapStage
          activeZoneId={zoneId}
          clusterFilter={cluster}
          visited={visited}
          onSelectZone={selectZone}
          onClusterChange={changeCluster}
        />
        <SideAtlas
          zone={zone}
          query={query}
          clsFilter={clsFilter}
          onClsFilterChange={setClsFilter}
          onReset={resetFilters}
          onOpen={openDetail}
          onZoom={openZoom}
        />
      </main>
    ),
    [
      changeCluster,
      clsFilter,
      cluster,
      openDetail,
      openZoom,
      query,
      resetFilters,
      selectZone,
      visited,
      zone,
      zoneId,
    ],
  );

  return (
    <AudioProvider>
      <div className={`app${mode === 'map' ? ' app--map' : ''}`}>
        <TopBar
          mode={mode}
          onModeChange={changeMode}
          query={query}
          onQueryChange={changeQuery}
          visitedCount={visited.size}
        />

        {mode === 'map' ? workspace : (
          <GalleryView
            query={query}
            clsFilter={clsFilter}
            onClsFilterChange={setClsFilter}
            onReset={resetFilters}
            onOpen={openDetail}
            onZoom={openZoom}
          />
        )}
      </div>

      <LuckyDock
        text={luckyText}
        bubbleOpen={bubbleOpen}
        onToggleBubble={() => setBubbleOpen((open) => !open)}
        onCloseBubble={() => setBubbleOpen(false)}
        onNextTip={nextLuckyTip}
        onOpenAnimal={openLuckyAnimal}
      />

      <DetailModal animal={detailAnimal} onClose={closeDetail} onZoom={openZoom} />

      {/* 原图查看器叠在档案弹卡之上：缩略图点开才请求原图，列表首屏保持轻量。 */}
      <ArtLightbox animal={zoomAnimal} onClose={closeZoom} />
    </AudioProvider>
  );
}