import type { ActivityType, Animal, AnimalClass } from '@/lib/zoo/types';

/**
 * 博物画风格图形构件：卡片底纹、昼夜线性图标、动物插图（真实版画 / 待解锁印章）、Lucky 3D 萌宠。
 * 全部为内联 SVG，无第三方依赖、无额外网络请求。
 */

/** 按动物纲映射博物画框轮廓类名（卡片与详情页版画位共用）。 */
export function frameClassForAnimal(cls: AnimalClass): 'cls-mammal' | 'cls-bird' | 'cls-reptile' {
  if (cls === '鸟纲') return 'cls-bird';
  if (cls === '爬行纲' || cls === '两栖纲') return 'cls-reptile';
  return 'cls-mammal';
}

/** 极简线性昼/夜/晨昏作息图标（替代系统彩色 emoji，贴合博物手账纸感）。 */
export function ActiveTimeIcon({ active, size = 13 }: { active: ActivityType; size?: number }) {
  if (active === '昼行') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
      </svg>
    );
  }
  if (active === '夜行') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 6v3M5.6 10.6l2 2M18.4 10.6l-2 2" />
    </svg>
  );
}

/** 卡片特征底纹：按物种 pattern 生成低对比水印，体现"一类一格"。 */
export function CardMotif({ pattern, color }: { pattern: string; color: string }) {
  const c = color || '#2E2B26';

  switch (pattern) {
    case 'bamboo':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="2" fill="none" opacity="0.11">
            <line x1="94" y1="6" x2="94" y2="114" />
            <line x1="88" y1="36" x2="100" y2="36" />
            <line x1="88" y1="74" x2="100" y2="74" />
            <path d="M94 36C78 24 72 22 64 26c10 8 18 10 30 10Z" fill={c} />
            <path d="M94 74c12-10 18-12 23-9-8 7-15 9-23 9Z" fill={c} />
          </g>
        </svg>
      );
    case 'stripe':
    case 'zebra':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.09">
            <path d="M74 8q16 14 40 12" />
            <path d="M84 26q14 12 32 11" />
            <path d="M92 44q12 10 24 10" />
            <path d="M98 62q10 8 18 8" />
          </g>
        </svg>
      );
    case 'spot':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g fill={c} opacity="0.09">
            <circle cx="96" cy="22" r="9" />
            <circle cx="76" cy="36" r="5.5" />
            <circle cx="104" cy="46" r="6.5" />
            <circle cx="88" cy="58" r="4.5" />
            <circle cx="106" cy="70" r="5" />
          </g>
        </svg>
      );
    case 'feather':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="1.8" fill="none" opacity="0.12">
            <path d="M76 14c26 4 36 30 26 60-16-10-26-32-26-60Z" />
            <path d="M76 14q16 28 26 60" />
            <path d="M84 30l14-4M88 44l16-2M92 56l12 0" />
          </g>
        </svg>
      );
    case 'wave':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.12">
            <path d="M42 96q12-8 24 0t24 0 24 0" />
            <path d="M54 107q12-8 24 0t24 0 16 0" />
          </g>
        </svg>
      );
    case 'scale':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="1.5" fill="none" opacity="0.11">
            <path d="M76 18a12 12 0 0 0 24 0M100 18a12 12 0 0 0 24 0M64 32a12 12 0 0 0 24 0M88 32a12 12 0 0 0 24 0M76 46a12 12 0 0 0 24 0M100 46a12 12 0 0 0 24 0" />
          </g>
        </svg>
      );
    case 'mane':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="2" fill="none" opacity="0.11">
            <circle cx="106" cy="22" r="22" />
            <circle cx="106" cy="22" r="32" strokeDasharray="6 5" />
            <circle cx="106" cy="22" r="42" strokeDasharray="3 6" />
          </g>
        </svg>
      );
    case 'ring':
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g stroke={c} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.1">
            <path d="M78 14c16 10 26 28 28 52" />
            <path d="M76 26l14-4M84 38l14-4M90 50l14-2M94 62l13-1" />
          </g>
        </svg>
      );
    default:
      return (
        <svg className="card-motif" viewBox="0 0 120 120" aria-hidden="true">
          <g fill={c} opacity="0.08">
            <ellipse cx="96" cy="34" rx="10" ry="8" />
            <circle cx="84" cy="22" r="4" />
            <circle cx="94" cy="17" r="4.2" />
            <circle cx="105" cy="20" r="4" />
            <circle cx="111" cy="29" r="3.6" />
          </g>
        </svg>
      );
  }
}

/** 未画物种的待解锁印章占位（不发请求、不产生 404）。 */
function PendingStamp({ animal }: { animal: Animal }) {
  const col0 = animal.palette[0] || animal.zoneAccent;
  const col1 = animal.palette[1] || '#C98A3D';
  return (
    <div className="art-stamp" style={{ ['--st-c0' as string]: col0, ['--st-c1' as string]: col1 }}>
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="58" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 5" opacity="0.42" />
        <line x1="80" y1="12" x2="80" y2="28" stroke="currentColor" strokeWidth="1.6" opacity="0.48" />
        <line x1="80" y1="132" x2="80" y2="148" stroke="currentColor" strokeWidth="1.6" opacity="0.48" />
        <line x1="12" y1="80" x2="28" y2="80" stroke="currentColor" strokeWidth="1.6" opacity="0.48" />
        <line x1="132" y1="80" x2="148" y2="80" stroke="currentColor" strokeWidth="1.6" opacity="0.48" />
        <circle cx="80" cy="80" r="36" fill="var(--st-c1)" opacity="0.16" />
        <text x="80" y="90" textAnchor="middle" fontSize="34" fontWeight="700" fill="var(--st-c0)" opacity="0.88">
          {animal.name.slice(0, 2)}
        </text>
      </svg>
    </div>
  );
}

/**
 * 动物插图：有版画资源时无缝嵌入，否则显示印章占位。
 *
 * 全站只有一档 258px 预览图（卡片位、详情卡、图鉴共用），不再区分 thumb/full 两档；
 * 传 onZoom 时整块插图变成「查看原图」按钮（预览图 → 原图按需请求的唯一入口）。
 */
export function AnimalArt({
  animal,
  className,
  onZoom,
}: {
  animal: Animal;
  className?: string;
  onZoom?: ((id: string) => void) | undefined;
}) {
  const extra = className ? ` ${className}` : '';

  if (animal.artUrl) {
    // 预览图缺失（例如刚补的原图还没跑 gen:thumbs）时回退原图，保证永远有图可看。
    const src = animal.thumbUrl ?? animal.artUrl;
    const frame = (
      <div className={`animal-art-frame has-art${extra}`}>
        {/* 静态导出无图片优化管线，直接使用固定尺寸位图 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`${animal.name}博物插图`} loading="lazy" decoding="async" />
        {onZoom ? (
          <span className="art-zoom-hint" aria-hidden="true" title="查看原图">
            ⤢
          </span>
        ) : null}
      </div>
    );

    if (!onZoom) return frame;

    return (
      <button
        type="button"
        className="art-zoom"
        aria-label={`查看「${animal.name}」原图`}
        onClick={(event) => {
          // 卡片本体也响应点击（打开档案），这里必须截断冒泡。
          event.stopPropagation();
          onZoom(animal.id);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
        }}
      >
        {frame}
      </button>
    );
  }

  return (
    <div className={`animal-art-frame pending-art${extra}`}>
      <div className="art-stamp-wrap">
        <PendingStamp animal={animal} />
      </div>
    </div>
  );
}

/** Lucky 3D 软陶电子萌宠（SVG 分层形象，含呼吸与眨眼微动效）。 */
export function LuckyMascot({ size = 76 }: { size?: number }) {
  return (
    <div className="lucky-pet-visual" style={{ width: size, height: size }} data-mascot-slot="lucky">
      <svg
        className="lucky-pet-fallback"
        viewBox="0 0 120 120"
        width={size}
        height={size}
        role="img"
        aria-label="Lucky 小熊猫导览萌宠"
      >
        <defs>
          <radialGradient id="lkHead" cx="38%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#F18D4E" />
            <stop offset="58%" stopColor="#D36330" />
            <stop offset="100%" stopColor="#9A3E1B" />
          </radialGradient>
          <radialGradient id="lkBody" cx="40%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#E77B3E" />
            <stop offset="65%" stopColor="#BD5226" />
            <stop offset="100%" stopColor="#7E3114" />
          </radialGradient>
          <radialGradient id="lkCream" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="72%" stopColor="#F7EAD6" />
            <stop offset="100%" stopColor="#E1CBA8" />
          </radialGradient>
          <radialGradient id="lkScarf" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#58A878" />
            <stop offset="68%" stopColor="#2E7450" />
            <stop offset="100%" stopColor="#1E4D35" />
          </radialGradient>
          <radialGradient id="lkShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2A2018" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#2A2018" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lkGloss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <ellipse cx="60" cy="108" rx="32" ry="7" fill="url(#lkShadow)" />

        <g className="lk-tail">
          <path d="M77 92c21 2 34-15 27-31-5-12-21-7-26 8Z" fill="url(#lkBody)" />
          <path d="M89 83c8-3 14-10 13-17" stroke="#F7E7CF" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.88" />
          <path d="M83 89c8-1 13-5 16-11" stroke="#4D2414" strokeWidth="4.2" strokeLinecap="round" fill="none" opacity="0.58" />
        </g>

        <ellipse cx="59" cy="87" rx="25" ry="20" fill="url(#lkBody)" />
        <ellipse cx="59" cy="91" rx="14" ry="12" fill="url(#lkCream)" opacity="0.92" />
        <ellipse cx="44" cy="102" rx="8.5" ry="5.5" fill="#462519" />
        <ellipse cx="74" cy="102" rx="8.5" ry="5.5" fill="#462519" />
        <g className="lk-paw">
          <ellipse cx="33" cy="82" rx="8" ry="6.2" transform="rotate(-28 33 82)" fill="#4A271A" />
          <circle cx="31" cy="81" r="2.2" fill="#F2C8B6" opacity="0.6" />
        </g>
        <ellipse cx="83" cy="86" rx="7.5" ry="5.8" transform="rotate(24 83 86)" fill="#4A271A" />

        <path d="M41 72q18 12 36 0l-4 10q-14 9-28 0Z" fill="url(#lkScarf)" />
        <path d="M55 78h9l-3 12-4-2Z" fill="#3B8960" />

        <g className="lk-head">
          <path d="M27 42C20 22 36 16 46 29Z" fill="url(#lkHead)" />
          <path d="M30 39c-4-13 6-17 12-8Z" fill="url(#lkCream)" />
          <path d="M91 42c7-20-9-26-19-13Z" fill="url(#lkHead)" />
          <path d="M88 39c4-13-6-17-12-8Z" fill="url(#lkCream)" />
          <ellipse cx="59" cy="50" rx="34" ry="28" fill="url(#lkHead)" />
          <ellipse cx="52" cy="31" rx="18" ry="8" fill="url(#lkGloss)" />
          <ellipse cx="46" cy="40" rx="5.5" ry="3.2" transform="rotate(-10 46 40)" fill="url(#lkCream)" />
          <ellipse cx="72" cy="40" rx="5.5" ry="3.2" transform="rotate(10 72 40)" fill="url(#lkCream)" />
          <path d="M31 53c1 14 14 21 28 21s27-7 28-21c-8 3-15-1-28-1s-20 4-28 1Z" fill="url(#lkCream)" />
          <ellipse cx="38" cy="59" rx="5.5" ry="3.2" fill="#F29486" opacity="0.52" />
          <ellipse cx="80" cy="59" rx="5.5" ry="3.2" fill="#F29486" opacity="0.52" />
          <g className="lk-eyes">
            <circle cx="46" cy="51" r="5.6" fill="#231915" />
            <circle cx="44.2" cy="49" r="2.1" fill="#FFFFFF" />
            <circle cx="48" cy="53" r="1" fill="#FFFFFF" opacity="0.75" />
            <circle cx="72" cy="51" r="5.6" fill="#231915" />
            <circle cx="70.2" cy="49" r="2.1" fill="#FFFFFF" />
            <circle cx="74" cy="53" r="1" fill="#FFFFFF" opacity="0.75" />
          </g>
          <ellipse cx="59" cy="58" rx="4.2" ry="3.1" fill="#2A1D18" />
          <ellipse cx="58" cy="57" rx="1.4" ry="0.8" fill="#FFFFFF" opacity="0.45" />
          <path d="M53.5 63q5.5 5 11 0" stroke="#3D261C" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </g>
      </svg>
    </div>
  );
}