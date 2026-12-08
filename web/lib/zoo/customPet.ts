import { CUSTOM_PETS } from './assets.generated';
import type { InteractivePetSpec, TigerExpression, TigerHitZoneId, TigerReaction } from './petPilot';
import { normalizeAssetKey } from './model';

/**
 * 自定义萌宠（用户上传照片 → 生成）的规格工厂。
 *
 * 设计取舍
 * --------
 * 1. **不改渲染器**：`TigerPet25D` 已经接受 `spec?: InteractivePetSpec`，所以自定义形象
 *    只需要"造一个 spec"，WebGL 深度视差、四态交叉淡入、粒子、口型联动全部免费复用。
 * 2. **不进 `INTERACTIVE_PETS` 静态注册表**：那张表的要求是「必须是 data.ts 里的合法物种」
 *    （由 tests/model.test.ts 强制）。用户自己的猫不是动物园物种，因此走独立清单
 *    `public/assets/pets/_custom/pets.json` + 本文件的工厂函数。
 * 3. **资产 URL 仍由 `sync-assets.mjs` 统一发号**（`?v=<sha256前8位>`，唯一 owner）：
 *    清单只存"形象是谁"，URL 从构建期生成的 `CUSTOM_PETS` 取，因此新增一只仍遵循
 *    项目既有的"构建期生成"契约——生成完要重新构建才生效。
 */

/** 清单里的一只自定义萌宠（由 scripts/petgen/register.mjs 生成，可手工微调文案）。 */
export interface CustomPetManifestEntry {
  readonly id: string;
  readonly name: string;
  /** 展示用底色，建议与该形象的纯色底板一致（四角取色）。 */
  readonly bgColor: string;
  /** 生成来源：仅用于展示与审计，不影响渲染。 */
  readonly origin?: {
    readonly engine?: string;
    readonly createdAt?: string;
    readonly photoName?: string;
  };
  /** 四态心情长标签（4 字），缺省走默认文案。 */
  readonly moodLabels?: Partial<Record<TigerExpression, string>>;
  /** 四态心情短标签（2 字），缺省走默认文案。 */
  readonly shortMoodLabels?: Partial<Record<TigerExpression, string>>;
  /** 五个热区的台词，缺省走默认文案。 */
  readonly lines?: Partial<Record<TigerHitZoneId, string>>;
  /** 点鼻头时的叫声状态短标（如「喵喵」）。 */
  readonly callStatusLabel?: string;
}

export interface CustomPetManifest {
  readonly version: 1;
  readonly pets: readonly CustomPetManifestEntry[];
}

const DEFAULT_MOODS: Record<TigerExpression, string> = {
  idle: '乖巧以待',
  happy: '眯眯笑眼',
  roar: '出声回应',
  cozy: '打盹睡觉',
};

const DEFAULT_SHORT_MOODS: Record<TigerExpression, string> = {
  idle: '乖巧',
  happy: '眯笑',
  roar: '发声',
  cozy: '打盹',
};

const DEFAULT_LINES: Record<TigerHitZoneId, string> = {
  head: '摸摸头，毛好软好软',
  snout: '点点小鼻头，湿湿的',
  belly: '戳一下小肚子，弹弹的',
  tail: '逗逗小尾巴，它甩了一下',
  paw: '捏捏小爪子，肉垫热乎乎',
};

const ZONE_EXPRESSIONS: Record<TigerHitZoneId, TigerExpression> = {
  head: 'happy',
  snout: 'roar',
  belly: 'happy',
  tail: 'cozy',
  paw: 'happy',
};

const ZONE_PARTICLES: Record<TigerHitZoneId, readonly string[]> = {
  head: ['❤', '✨'],
  snout: ['🎵', '✨'],
  belly: ['💛', '✨'],
  tail: ['🍃', '✨'],
  paw: ['⭐', '✨'],
};

const ZONE_HOLD_MS: Record<TigerHitZoneId, number> = {
  head: 2600,
  snout: 3200,
  belly: 2600,
  tail: 2400,
  paw: 2200,
};

/**
 * 通用热区判定：按归一化坐标把画面切成 5 块。
 *
 * 为什么可以通用：2.5D 萌宠的构图契约是「正面居中坐姿、主体占高 65%–70%、
 * 头顶留白 ≥16%」（interactive-pet-guide.md §1），因此头/吻/肚/爪的纵向分带
 * 对不同物种都成立，只有耳尖/角的位置会浮动，故把最上方 34% 整体判为 head。
 */
export function resolveGenericHitZone(nx: number, ny: number): TigerHitZoneId {
  const x = Math.min(Math.max(nx, 0), 1);
  const y = Math.min(Math.max(ny, 0), 1);
  if (x < 0.14 || x > 0.86) return 'tail';
  if (y < 0.34) return 'head';
  if (y < 0.54) return Math.abs(x - 0.5) < 0.3 ? 'snout' : 'head';
  if (y < 0.82) return 'belly';
  return 'paw';
}

/**
 * 把清单条目造成为渲染器可直接消费的 spec。
 * 资产缺失（`CUSTOM_PETS` 里没有该 id）时返回 null——调用方据此跳过，不渲染半成品。
 */
export function createCustomPetSpec(entry: CustomPetManifestEntry): InteractivePetSpec | null {
  const slots = CUSTOM_PETS[normalizeAssetKey(entry.id)] ?? CUSTOM_PETS[entry.id];
  if (!slots?.idle || !slots.happy || !slots.roar || !slots.cozy || !slots.depth) return null;

  const reactions = Object.fromEntries(
    (Object.keys(DEFAULT_LINES) as TigerHitZoneId[]).map((zone) => [
      zone,
      {
        zone,
        label: zoneLabelFor(zone),
        expression: ZONE_EXPRESSIONS[zone],
        bubble: entry.lines?.[zone] ?? DEFAULT_LINES[zone],
        particles: ZONE_PARTICLES[zone],
        playCall: zone === 'snout',
        holdMs: ZONE_HOLD_MS[zone],
      } satisfies TigerReaction,
    ]),
  ) as Record<TigerHitZoneId, TigerReaction>;

  const name = entry.name;
  return Object.freeze({
    animalId: entry.id,
    name,
    bgColor: entry.bgColor,
    callStatusLabel: entry.callStatusLabel ?? '出声回应',
    moodLabels: { ...DEFAULT_MOODS, ...entry.moodLabels },
    shortMoodLabels: { ...DEFAULT_SHORT_MOODS, ...entry.shortMoodLabels },
    assets: {
      idle: slots.idle,
      happy: slots.happy,
      roar: slots.roar,
      cozy: slots.cozy,
      depth: slots.depth,
    },
    defaultBubble: `我是${name}，点我试试？`,
    modalDefaultBubble: `戳戳${name}的身子，它会回应你`,
    reactions,
    resolveHitZone: resolveGenericHitZone,
  });
}

function zoneLabelFor(zone: TigerHitZoneId): string {
  switch (zone) {
    case 'head':
      return '摸圆头';
    case 'snout':
      return '点鼻头';
    case 'belly':
      return '戳肚皮';
    case 'tail':
      return '逗尾巴';
    default:
      return '捏小爪';
  }
}

/** 清单里能真正渲染的条目（资产齐全者）。 */
export function listRenderableCustomPets(manifest: CustomPetManifest | null): InteractivePetSpec[] {
  if (!manifest?.pets) return [];
  return manifest.pets
    .map((entry) => createCustomPetSpec(entry))
    .filter((spec): spec is InteractivePetSpec => spec !== null);
}

/** 运行期校验清单结构，坏数据直接丢弃而不是让页面崩掉。 */
export function parseCustomPetManifest(raw: unknown): CustomPetManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const pets = (raw as { pets?: unknown }).pets;
  if (!Array.isArray(pets)) return null;
  const valid = pets.filter((p): p is CustomPetManifestEntry => {
    if (!p || typeof p !== 'object') return false;
    const e = p as Record<string, unknown>;
    return typeof e.id === 'string' && e.id.length > 0 && typeof e.name === 'string' && typeof e.bgColor === 'string';
  });
  return { version: 1, pets: valid };
}