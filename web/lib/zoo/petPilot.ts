import { getAnimal, normalizeAssetKey, zoneBadgeUrl } from './model';

export type TigerExpression = 'idle' | 'happy' | 'roar' | 'cozy';

export type TigerHitZoneId = 'head' | 'snout' | 'belly' | 'tail' | 'paw';

export interface TigerReaction {
  readonly zone: TigerHitZoneId;
  readonly label: string;
  readonly expression: TigerExpression;
  readonly bubble: string;
  readonly particles: readonly string[];
  readonly playCall?: boolean;
  readonly holdMs: number;
}

export interface InteractivePetSpec {
  readonly animalId: string;
  readonly name: string;
  readonly bgColor: string;
  readonly assets: {
    readonly idle: string;
    readonly happy: string;
    readonly roar: string;
    readonly cozy: string;
    readonly depth: string;
  };
  readonly defaultBubble: string;
  readonly modalDefaultBubble: string;
  readonly reactions: Readonly<Record<TigerHitZoneId, TigerReaction>>;
  readonly resolveHitZone: (nx: number, ny: number) => TigerHitZoneId;
}

export const TIGER_PET_ASSETS = {
  idle: zoneBadgeUrl('beast') ?? '/assets/mascot/badge-beast.jpg',
  happy: '/assets/pets/tiger/happy.jpg',
  roar: '/assets/pets/tiger/roar.jpg',
  cozy: '/assets/pets/tiger/cozy.jpg',
  depth: '/assets/pets/tiger/depth.png?v=2',
  defaultModelUrl: '/assets/models/tiger.glb',
} as const;

export const TIGER_EXPRESSION_LABELS: Readonly<Record<TigerExpression, string>> = {
  idle: '乖巧待机',
  happy: '摸头眯笑',
  roar: '奶凶嗷呜',
  cozy: '闭眼打盹',
};

export const TIGER_EXPRESSION_SHORT_LABELS: Readonly<Record<TigerExpression, string>> = {
  idle: '乖巧',
  happy: '眯笑',
  roar: '嗷呜',
  cozy: '打盹',
};

export const TIGER_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸头',
    expression: 'happy',
    bubble: '呼噜呼噜～再摸摸头嘛！额头的“王”字花纹就像指纹一样独一无二！',
    particles: ['💛', '✨', '🐾'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点鼻头',
    expression: 'roar',
    bubble: '嗷呜——！别看我肉嘟嘟的，我可是青岩虎豹岭的小霸王！',
    particles: ['💥', '🎵', '✨'],
    playCall: true,
    holdMs: 2400,
  },
  belly: {
    zone: 'belly',
    label: '戳肚皮',
    expression: 'happy',
    bubble: '好痒呀～我走路有厚肉垫悄悄无声，夏天还超爱泡水游泳呢！',
    particles: ['🧡', '💦', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗尾巴',
    expression: 'roar',
    bubble: '哎呀别拽尾巴！奔跑急转弯全靠它帮我保持平衡啦～',
    particles: ['⭐', '⚡', '🐾'],
    holdMs: 2200,
  },
  paw: {
    zone: 'paw',
    label: '击掌',
    expression: 'happy',
    bubble: '啪！击个掌～点右边语音按钮，我还会跟着声音张嘴说话哦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2500,
  },
};

/** 根据归一化坐标 (0..1, 0..1，左上角为原点) 判定点击落在小老虎哪个部位。 */
export function resolveTigerHitZone(nx: number, ny: number): TigerHitZoneId {
  // 左侧卷曲的尾巴
  if (nx < 0.35 && ny > 0.56 && ny < 0.88) return 'tail';
  // 右侧抬爪/击掌区
  if (nx > 0.64 && ny > 0.5 && ny < 0.86) return 'paw';
  // 鼻头与嘴吻中心区
  if (nx > 0.38 && nx < 0.62 && ny > 0.41 && ny < 0.58) return 'snout';
  // 额头与双耳大头区
  if (ny <= 0.58) return 'head';
  // 坐姿小肚皮与前爪区
  return 'belly';
}

export const TIGER_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'tiger',
  name: '东北虎',
  bgColor: '#FDF2E7',
  assets: {
    idle: TIGER_PET_ASSETS.idle,
    happy: TIGER_PET_ASSETS.happy,
    roar: TIGER_PET_ASSETS.roar,
    cozy: TIGER_PET_ASSETS.cozy,
    depth: TIGER_PET_ASSETS.depth,
  },
  defaultBubble: '点我额头、鼻头、肚子或尾巴试试！鼠标移动我还会跟着看你哦～',
  modalDefaultBubble: '摸摸额头、点点鼻头或戳戳小肚子，我还会跟着语音张嘴哦！',
  reactions: TIGER_REACTIONS,
  resolveHitZone: resolveTigerHitZone,
});

/**
 * 全站 2.5D 互动萌宠注册表（按 animalId 归一化索引）。
 * 后续每补齐一只动物的四态图 + 深度图，只需在此注册一条即可在详情卡与卡片徽标自动生效。
 */
const INTERACTIVE_PET_REGISTRY: ReadonlyMap<string, InteractivePetSpec> = new Map([
  [normalizeAssetKey(TIGER_PET_SPEC.animalId), TIGER_PET_SPEC],
]);

export function getInteractivePet(animalId: string): InteractivePetSpec | null {
  return INTERACTIVE_PET_REGISTRY.get(normalizeAssetKey(animalId)) ?? null;
}

export function hasInteractivePet(animalId: string): boolean {
  return INTERACTIVE_PET_REGISTRY.has(normalizeAssetKey(animalId));
}

export function getTigerPilotAnimal() {
  return getAnimal('tiger') ?? getAnimal('southtiger') ?? null;
}
