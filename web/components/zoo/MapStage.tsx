'use client';

import { useCallback, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import {
  animalsInZone,
  CLUSTERS,
  STATS,
  ZONES,
  zoneBadgeThumbUrl,
  zoneBadgeUrl,
  zoneCoverAnimal,
} from '@/lib/zoo/model';
import type { Cluster, Zone } from '@/lib/zoo/types';

/**
 * 2.5D 纸雕风格生态地图舞台。
 *
 * 背景地貌为固定矢量插画；12 个生态区由数据驱动渲染（坐标来自内容层），
 * 因此新增/移动展区只需改数据，无需改此组件。
 */

const VIEW_W = 1000;
const VIEW_H = 690;
const ZOOM_MIN = 0.85;
const ZOOM_MAX = 2.1;
const PAN_LIMIT = { x: 260, y: 180 };

/** 绘本微缩树丛：[x, y, 颜色] */
const TREES: readonly (readonly [number, number, string])[] = [
  [118, 176, '#7AA874'], [136, 192, '#5E8F5C'], [376, 120, '#6B9B68'], [396, 134, '#84B37E'],
  [678, 104, '#6B9B68'], [894, 160, '#77A272'], [906, 256, '#5E8F5C'], [728, 292, '#77A272'],
  [96, 396, '#86AF77'], [254, 368, '#8BB37C'], [494, 334, '#7CA672'], [748, 476, '#84A876'],
  [896, 464, '#6B996B'], [206, 576, '#79A574'], [732, 620, '#6B996B'],
];

const MAIN_LOOP =
  'M92 436C116 320 202 226 350 218c132-6 284-22 410 32 94 40 114 176 22 236-98 62-296 12-472 24-114 8-198-6-218-74Z';

interface Props {
  readonly activeZoneId: string;
  readonly clusterFilter: string;
  readonly visited: ReadonlySet<string>;
  readonly onSelectZone: (zoneId: string) => void;
  readonly onClusterChange: (clusterId: string) => void;
}

export function MapStage({ activeZoneId, clusterFilter, visited, onSelectZone, onClusterChange }: Props) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const clampZoom = (value: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(value.toFixed(2))));

  const camera = useMemo(
    () =>
      `translate(${VIEW_W / 2 + pan.x},${VIEW_H / 2 + pan.y}) scale(${zoom}) translate(${-VIEW_W / 2},${-VIEW_H / 2})`,
    [pan.x, pan.y, zoom],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('.zone-node')) return;
    dragRef.current = { sx: event.clientX, sy: event.clientY, px: pan.x, py: pan.y };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setPan({
      x: Math.max(-PAN_LIMIT.x, Math.min(PAN_LIMIT.x, drag.px + (event.clientX - drag.sx))),
      y: Math.max(-PAN_LIMIT.y, Math.min(PAN_LIMIT.y, drag.py + (event.clientY - drag.sy))),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    setZoom((current) => clampZoom(current + (event.deltaY < 0 ? 0.12 : -0.12)));
  };

  const resetCamera = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  return (
    <section className="map-stage-card" aria-label="Lucky动物园互动生态地图">
      <div className="stage-bar">
        <div className="cluster-pills" role="group" aria-label="按地貌群落筛选">
          <button
            type="button"
            className="cluster-pill"
            style={{ ['--c' as string]: '#2A2520' }}
            aria-pressed={clusterFilter === 'all'}
            onClick={() => onClusterChange('all')}
          >
            <i className="dot" />
            全园 {STATS.zones} 区
          </button>
          {CLUSTERS.map((cluster: Cluster) => (
            <button
              key={cluster.id}
              type="button"
              className="cluster-pill"
              style={{ ['--c' as string]: cluster.color }}
              aria-pressed={clusterFilter === cluster.id}
              onClick={() => onClusterChange(cluster.id)}
            >
              <i className="dot" />
              {cluster.name}
            </button>
          ))}
        </div>

        <div className="zoom-group" role="group" aria-label="地图缩放控制">
          <button type="button" className="zoom-btn" aria-label="缩小地图" onClick={() => setZoom((z) => clampZoom(z - 0.2))}>
            −
          </button>
          <span className="zoom-val">{Math.round(zoom * 100)}%</span>
          <button type="button" className="zoom-btn" aria-label="放大地图" onClick={() => setZoom((z) => clampZoom(z + 0.2))}>
            +
          </button>
          <button type="button" className="zoom-btn zoom-reset" onClick={resetCamera}>
            复位
          </button>
        </div>
      </div>

      <div
        className={`map-viewport${dragging ? ' dragging' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
        onWheel={onWheel}
      >
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-labelledby="zooMapTitle zooMapDesc">
          <title id="zooMapTitle">Lucky动物园全景生态地图</title>
          <desc id="zooMapDesc">
            包含北坡高地、林冠秘境、阳光原野与南岸水世界四大群落共 {STATS.zones} 个生态区的可点击导览地图
          </desc>

          <defs>
            <linearGradient id="zooLand" x1="0" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor="#E5EFE0" />
              <stop offset="52%" stopColor="#EDF2DF" />
              <stop offset="100%" stopColor="#E7ECDB" />
            </linearGradient>
            <linearGradient id="zooWater" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BCE3EE" />
              <stop offset="100%" stopColor="#8ECADB" />
            </linearGradient>
            <filter id="zooMedallionShadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#2A2520" floodOpacity="0.18" />
            </filter>
            <pattern id="zooDots" width="12" height="12" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.8" fill="#5D7052" opacity="0.16" />
            </pattern>
            {ZONES.map((zone) => (
              <clipPath key={zone.id} id={`zooClip-${zone.id}`}>
                <circle cx={zone.x} cy={zone.y} r="29" />
              </clipPath>
            ))}
          </defs>

          <g transform={camera}>
            <rect width={VIEW_W} height={VIEW_H} fill="#E3ECDC" />
            <path
              d="M56 128C78 58 232 32 496 36c274 4 440 38 460 132 22 104 12 318-34 416-44 82-202 88-414 82-248-6-420-18-456-118-28-80-18-350 4-420Z"
              fill="url(#zooLand)"
              stroke="#C8D5BC"
              strokeWidth="2.5"
            />
            <rect width={VIEW_W} height={VIEW_H} fill="url(#zooDots)" />

            {/* 四大地貌柔光色块（有机曲线，避免机械椭圆） */}
            <path d="M168 238C178 118 282 64 510 58c224-6 358 46 378 170-36 34-150 30-268 16-156-18-314 22-452-6Z" fill="#D4E6CD" opacity="0.78" />
            <path d="M402 186c26-90 118-120 246-94 70 14 104 60 88 104-76 22-250 22-334-10Z" fill="#C6DCBE" opacity="0.68" />
            <path d="M104 494c-4-96 138-132 326-138 186-6 326-34 338 76 8 70-116 86-300 82-186-4-356 48-364-20Z" fill="#F4EAD2" opacity="0.78" />
            <ellipse cx="164" cy="316" rx="92" ry="64" fill="#DCE9CF" opacity="0.75" />
            <ellipse cx="838" cy="356" rx="94" ry="74" fill="#DCE7D8" opacity="0.76" />

            {/* 蜿蜒溪流与星月天鹅湖 */}
            <path
              d="M312 246c36 64 76 124 30 194-44 66-66 116-24 172 54 34 154 44 276 34 104-8 136-58 94-108-42-46-160-34-232-4-54 22-102 20-120-18"
              fill="none"
              stroke="#9ED3E3"
              strokeWidth="18"
              strokeLinecap="round"
              opacity="0.52"
            />
            <path
              d="M438 594c8-60 84-86 176-78 80 8 110 60 74 106-36 36-174 42-232 10-16-10-21-22-18-38Z"
              fill="url(#zooWater)"
              stroke="#75B8CD"
              strokeWidth="2"
            />
            <path
              d="M512 568q14-6 28 0t28 0M586 608q12-5 24 0t24 0M484 612q10-4 20 0"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.62"
            />

            {TREES.map(([x, y, color]) => (
              <g key={`${x}-${y}`} opacity="0.72">
                <circle cx={x} cy={y} r="13" fill={color} />
                <circle cx={x + 10} cy={y + 4} r="9" fill={color} />
                <rect x={x + 2} y={y + 10} width="3.5" height="9" rx="1.5" fill="#8C6D4F" />
              </g>
            ))}

            {/* 沙石环线主步道 */}
            <path d={MAIN_LOOP} fill="none" stroke="#CDBB98" strokeWidth="18" strokeLinecap="round" opacity="0.45" />
            <path d={MAIN_LOOP} fill="none" stroke="#FBF7EC" strokeWidth="12" strokeLinecap="round" />
            <path d={MAIN_LOOP} fill="none" stroke="#D5C4A2" strokeWidth="1.8" strokeDasharray="5 8" strokeLinecap="round" />

            {/* 观景小缆车 */}
            <path d="M598 378Q562 256 525 148" fill="none" stroke="#8C6D4F" strokeWidth="1.8" strokeDasharray="6 5" opacity="0.7" />
            <rect x="556" y="254" width="14" height="11" rx="3" fill="#C7691E" stroke="#FBF7EC" strokeWidth="1.5" />

            {/* 园区主大门 */}
            <g transform="translate(88,434)">
              <rect x="-38" y="-15" width="76" height="28" rx="14" fill="#2D6A4F" stroke="#FBF7EC" strokeWidth="2" />
              <text x="0" y="4.5" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#FBF7EC">
                森林大门
              </text>
            </g>

            {ZONES.map((zone) => (
              <ZoneNode
                key={zone.id}
                zone={zone}
                active={activeZoneId === zone.id}
                visited={visited.has(zone.id)}
                dimmed={clusterFilter !== 'all' && zone.cluster !== clusterFilter}
                onSelect={onSelectZone}
              />
            ))}
          </g>
        </svg>
      </div>

      <div className="map-legend">
        <div className="legend-items">
          {CLUSTERS.map((cluster) => (
            <span key={cluster.id} className="legend-item">
              <i className="legend-swatch" style={{ background: cluster.color }} />
              {cluster.name}
            </span>
          ))}
        </div>
        <span>点击任意展区圆徽查看居民，滚轮缩放或拖动浏览</span>
      </div>
    </section>
  );
}

function ZoneNode({
  zone,
  active,
  visited,
  dimmed,
  onSelect,
}: {
  zone: Zone;
  active: boolean;
  visited: boolean;
  dimmed: boolean;
  onSelect: (zoneId: string) => void;
}) {
  const members = animalsInZone(zone.id);
  const cover = zoneCoverAnimal(zone);
  // 圆徽只显示 58px，优先 258px 预览图；没有预览图/徽章时回退动物封面（同样优先预览图）。
  const badgeHref =
    zoneBadgeThumbUrl(zone.id) ??
    zoneBadgeUrl(zone.id) ??
    cover?.thumbUrl ??
    cover?.artUrl ??
    null;
  const labelWidth = zone.name.length * 16 + 38;

  return (
    <g
      className={`zone-node${active ? ' active' : ''}${dimmed ? ' dimmed' : ''}`}
      data-zone={zone.id}
      tabIndex={0}
      role="button"
      aria-label={`${zone.name}，共 ${members.length} 种动物`}
      onClick={() => onSelect(zone.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(zone.id);
        }
      }}
    >
      <circle
        cx={zone.x}
        cy={zone.y}
        r={Math.round(zone.r * 0.72)}
        fill={zone.tint}
        stroke={zone.accent}
        strokeWidth="1.4"
        strokeDasharray="4 4"
        opacity="0.68"
      />

      <g className="zone-medallion" filter="url(#zooMedallionShadow)">
        <circle
          className="zone-ring"
          cx={zone.x}
          cy={zone.y}
          r="33"
          fill="#FBF7EC"
          stroke={active ? '#2D6A4F' : zone.accent}
          strokeWidth={active ? 3.5 : 2.2}
        />
        {badgeHref ? (
          <image
            href={badgeHref}
            x={zone.x - 29}
            y={zone.y - 29}
            width="58"
            height="58"
            clipPath={`url(#zooClip-${zone.id})`}
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <>
            <circle cx={zone.x} cy={zone.y} r="28" fill={zone.tint} />
            <text x={zone.x} y={zone.y + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill={zone.accent}>
              {zone.name.slice(0, 2)}
            </text>
          </>
        )}
        {visited && (
          <>
            <circle cx={zone.x + 24} cy={zone.y - 23} r="9.5" fill="#2D6A4F" stroke="#FBF7EC" strokeWidth="2" />
            <path
              d={`M${zone.x + 20.5} ${zone.y - 23}l2.4 2.4 4.6-4.6`}
              fill="none"
              stroke="#FBF7EC"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </g>

      <g transform={`translate(${zone.x},${zone.y + 46})`}>
        <rect
          x={-labelWidth / 2}
          y="-14"
          width={labelWidth}
          height="28"
          rx="14"
          fill={active ? '#2A2520' : '#FBF7EC'}
          stroke={active ? '#2A2520' : 'rgba(42,37,32,.2)'}
          strokeWidth="1.3"
        />
        <text x="0" y="5" textAnchor="middle" fontSize="15" fontWeight="700" fill={active ? '#FBF7EC' : '#2A2520'}>
          {zone.name} {members.length}
        </text>
      </g>
    </g>
  );
}