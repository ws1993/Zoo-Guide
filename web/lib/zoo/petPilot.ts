import { ANIMAL_PETS } from './assets.generated';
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
  readonly callStatusLabel: string;
  readonly moodLabels: Readonly<Record<TigerExpression, string>>;
  readonly shortMoodLabels: Readonly<Record<TigerExpression, string>>;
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

const PET_ASSETS_INDEX: ReadonlyMap<
  string,
  Readonly<Partial<Record<'idle' | 'happy' | 'roar' | 'cozy' | 'depth', string>>>
> = new Map(Object.entries(ANIMAL_PETS).map(([key, slots]) => [normalizeAssetKey(key), slots]));

function resolvePetAssets(
  animalId: string,
  fallbackIdle?: string | null,
): InteractivePetSpec['assets'] {
  const slots = PET_ASSETS_INDEX.get(normalizeAssetKey(animalId));
  return {
    idle: slots?.idle ?? fallbackIdle ?? `/assets/pets/${animalId}/idle.jpg`,
    happy: slots?.happy ?? `/assets/pets/${animalId}/happy.jpg`,
    roar: slots?.roar ?? `/assets/pets/${animalId}/roar.jpg`,
    cozy: slots?.cozy ?? `/assets/pets/${animalId}/cozy.jpg`,
    depth: slots?.depth ?? `/assets/pets/${animalId}/depth.png`,
  };
}

const tigerResolved = resolvePetAssets('tiger', zoneBadgeUrl('beast'));

export const TIGER_PET_ASSETS = {
  ...tigerResolved,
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
  callStatusLabel: '虎啸发声中',
  moodLabels: TIGER_EXPRESSION_LABELS,
  shortMoodLabels: TIGER_EXPRESSION_SHORT_LABELS,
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

const PANDA_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆头',
    expression: 'happy',
    bubble: '嘿嘿～摸摸圆脑袋！我两只黑耳朵像不像圆滚滚的小汤圆？',
    particles: ['💚', '✨', '🐾'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点鼻头',
    expression: 'roar',
    bubble: '嗯嗯～我在跟你打招呼呢！别看我胖乎乎，其实我可是爬树小能手哦！',
    particles: ['🎵', '🎋', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '点竹笋',
    expression: 'roar',
    bubble: '咔嚓咔嚓～这是我最爱的鲜嫩竹笋！一天能吃掉三十斤新鲜竹子呢！',
    particles: ['🎋', '💚', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '捏小爪',
    expression: 'happy',
    bubble: '瞧见我前爪多长的一根「伪拇指」了吗？靠它才能稳稳捏住竹竿！',
    particles: ['🐾', '🎋', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '挠脚心',
    expression: 'happy',
    bubble: '哈哈挠脚心好痒呀～吃饱竹子我最爱在竹林里滚来滚去睡午觉！',
    particles: ['🐾', '💛', '✨'],
    holdMs: 2400,
  },
};

function resolvePandaHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只坐姿大脚掌
  if (ny > 0.72) return 'tail';
  // 胸前抱着的翠绿竹笋
  if (nx > 0.38 && nx < 0.64 && ny > 0.5 && ny <= 0.72) return 'belly';
  // 两侧抱竹小黑爪
  if (ny > 0.5 && ny <= 0.72) return 'paw';
  // 鼻头与微笑嘴区
  if (nx > 0.38 && nx < 0.62 && ny > 0.36 && ny <= 0.5) return 'snout';
  // 圆脑袋与黑耳朵
  return 'head';
}

export const PANDA_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'panda',
  name: '大熊猫',
  bgColor: '#E6F2E1',
  callStatusLabel: '团子发声中',
  moodLabels: {
    idle: '乖巧抱竹',
    happy: '摸头眯笑',
    roar: '咔嚓啃竹',
    cozy: '竹林打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '啃竹',
    cozy: '打盹',
  },
  assets: resolvePetAssets('panda', zoneBadgeUrl('panda')),
  defaultBubble: '摸摸圆头、点点鼻头、戳戳我怀里的竹笋或挠挠脚心试试～',
  modalDefaultBubble: '摸摸圆脑袋、点点竹笋或挠挠脚心，点右边语音我还会跟着开口哦！',
  reactions: PANDA_REACTIONS,
  resolveHitZone: resolvePandaHitZone,
});

const GIRAFFE_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸小角',
    expression: 'happy',
    bubble: '嘿嘿～头顶这两根圆滚滚的小犄角暖暖的，摸起来很舒服吧！',
    particles: ['💛', '✨', '🌿'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点鼻头',
    expression: 'roar',
    bubble: '嗯哼～我最爱吃金合欢树梢最嫩的阳光新叶，轻轻一抬头就够到啦！',
    particles: ['🎵', '🌿', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠长脖子',
    expression: 'happy',
    bubble: '好痒呀～猜猜我长脖子有几块颈椎骨？和小朋友一样只有 7 块，只是每块拉得超级长！',
    particles: ['✨', '💛', '🌿'],
    holdMs: 2800,
  },
  tail: {
    zone: 'tail',
    label: '逗小尾巴',
    expression: 'roar',
    bubble: '别拽我带小毛球的尾巴呀～夏天在阳光大草原，我靠它赶走小蚊虫呢！',
    particles: ['⭐', '⚡', '✨'],
    holdMs: 2400,
  },
  paw: {
    zone: 'paw',
    label: '点小蹄子',
    expression: 'happy',
    bubble: '站起来我有足足 5 米高，4 个小朋友叠罗汉才差不多够到我的头顶哦！',
    particles: ['🐾', '💛', '✨'],
    holdMs: 2600,
  },
};

function resolveGiraffeHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两排坐姿小蹄子
  if (ny > 0.72) return 'paw';
  // 左侧翘起的小毛球尾巴
  if (nx < 0.38 && ny > 0.54 && ny <= 0.76) return 'tail';
  // 奶油小嘴吻与鼻头
  if (nx > 0.37 && nx < 0.63 && ny > 0.39 && ny <= 0.52) return 'snout';
  // 长脖子与斑点前胸
  if (ny > 0.52) return 'belly';
  // 头顶两根小犄角与耳朵
  return 'head';
}

export const GIRAFFE_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'giraffe',
  name: '长颈鹿',
  bgColor: '#FBF4E3',
  callStatusLabel: '长颈鹿发声中',
  moodLabels: {
    idle: '乖巧望远',
    happy: '摸角眯笑',
    roar: '嚼嫩树叶',
    cozy: '暖阳打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '嚼叶',
    cozy: '打盹',
  },
  assets: resolvePetAssets('giraffe'),
  defaultBubble: '摸摸小犄角、挠挠长脖子、点点鼻头或逗逗小毛尾试试～',
  modalDefaultBubble: '摸摸小犄角、挠挠长脖子或点点小蹄子，点右边语音我还会跟着开口哦！',
  reactions: GIRAFFE_REACTIONS,
  resolveHitZone: resolveGiraffeHitZone,
});

const CAPYBARA_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆头',
    expression: 'happy',
    bubble: '嗯～慢慢摸就好！小鸟和小乌龟都爱趴在我宽宽的头顶和背上一起晒太阳呢！',
    particles: ['🍊', '✨', '💛'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点鼻头',
    expression: 'roar',
    bubble: '噗噜噗噜～别看我平时淡定发呆，潜水憋气我能一口气坚持整整五分钟哦！',
    particles: ['🎵', '💦', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '搓圆肚皮',
    expression: 'happy',
    bubble: '嘿嘿好暖和～我是世界上体型最大的啮齿动物，最爱泡在清溪湿地湾的浅水里！',
    particles: ['💛', '💦', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '捏小前爪',
    expression: 'happy',
    bubble: '瞧见我小脚趾间连着的半蹼了吗？下水划起水来可稳当啦！',
    particles: ['🐾', '💦', '✨'],
    holdMs: 2500,
  },
  tail: {
    zone: 'tail',
    label: '挠小脚丫',
    expression: 'cozy',
    bubble: '呼～挠脚丫太舒服啦，我都快眯起眼睛泡汤打盹了……',
    particles: ['💤', '✨', '💛'],
    holdMs: 2500,
  },
};

function resolveCapybaraHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只坐姿小后脚丫
  if (ny > 0.72) return 'tail';
  // 胸前奶油圆肚皮
  if (nx > 0.38 && nx < 0.62 && ny > 0.56 && ny <= 0.72) return 'belly';
  // 两侧抱肚小前爪
  if (ny > 0.54 && ny <= 0.72) return 'paw';
  // 招牌方圆大鼻头与嘴吻区
  if (nx > 0.37 && nx < 0.63 && ny > 0.34 && ny <= 0.54) return 'snout';
  // 圆脑袋与高位小圆耳
  return 'head';
}

export const CAPYBARA_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'capybara',
  name: '水豚',
  bgColor: '#E9F5F7',
  callStatusLabel: '水豚发声中',
  moodLabels: {
    idle: '淡定发呆',
    happy: '摸头眯笑',
    roar: '噗噜冒泡',
    cozy: '泡汤打盹',
  },
  shortMoodLabels: {
    idle: '发呆',
    happy: '眯笑',
    roar: '冒泡',
    cozy: '打盹',
  },
  assets: resolvePetAssets('capybara'),
  defaultBubble: '摸摸圆脑袋、点点大鼻头、搓搓圆肚皮或挠挠小脚丫试试～',
  modalDefaultBubble: '摸摸圆脑袋、点点大鼻头或搓搓圆肚皮，点右边语音我还会跟着开口哦！',
  reactions: CAPYBARA_REACTIONS,
  resolveHitZone: resolveCapybaraHitZone,
});

const PEACOCK_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸小冠羽',
    expression: 'happy',
    bubble: '嘿嘿～头顶这三根蓝宝石小冠羽是不是很神气？轻轻摸一摸我就超开心！',
    particles: ['💙', '✨', '🦚'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小黄喙',
    expression: 'roar',
    bubble: '嘹亮打个招呼～我平时爱吃谷物、浆果和小虫子，声音在彩羽天空林里可响亮啦！',
    particles: ['🎵', '✨', '💙'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠蓝肚皮',
    expression: 'happy',
    bubble: '好痒呀～猜猜看谁能开大屏？其实是孔雀哥哥哦，把羽毛抖得沙沙响是在吸引大家注意呢！',
    particles: ['🦚', '💚', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '点大扇尾',
    expression: 'happy',
    bubble: '瞧我尾羽上像“大眼睛”一样的翡翠蓝金斑纹！开屏足足超过 1.5 米，还能吓退小天敌呢！',
    particles: ['🦚', '✨', '💛'],
    holdMs: 2800,
  },
  paw: {
    zone: 'paw',
    label: '挠小橙脚',
    expression: 'cozy',
    bubble: '嘻嘻挠脚丫好舒服～晒着暖暖的阳光，我都想合起眼睛打个小盹啦……',
    particles: ['💤', '✨', '🧡'],
    holdMs: 2500,
  },
};

function resolvePeacockHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只坐姿小橙脚丫
  if (ny > 0.76) return 'paw';
  // 两侧展开的翠绿大眼睛开屏尾羽
  if (ny > 0.44 && ny <= 0.8 && (nx < 0.34 || nx > 0.66)) return 'tail';
  // 居中暖黄色小喙
  if (nx > 0.42 && nx < 0.58 && ny > 0.44 && ny <= 0.56) return 'snout';
  // 宝蓝色圆肚皮与小翅膀
  if (ny > 0.56) return 'belly';
  // 三根小冠羽与宝蓝圆脑袋
  return 'head';
}

export const PEACOCK_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'peacock',
  name: '蓝孔雀',
  bgColor: '#FDF0EA',
  callStatusLabel: '孔雀鸣叫中',
  moodLabels: {
    idle: '优雅开屏',
    happy: '眯眼欢笑',
    roar: '清亮鸣叫',
    cozy: '暖阳打盹',
  },
  shortMoodLabels: {
    idle: '开屏',
    happy: '眯笑',
    roar: '鸣叫',
    cozy: '打盹',
  },
  assets: resolvePetAssets('peacock'),
  defaultBubble: '摸摸小冠羽、点点小黄喙、摸摸大扇尾或挠挠小橙脚试试～',
  modalDefaultBubble: '摸摸小冠羽、点点大扇尾或小黄喙，点右边语音我还会跟着开口哦！',
  reactions: PEACOCK_REACTIONS,
  resolveHitZone: resolvePeacockHitZone,
});

const ELEPHANT_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆额头',
    expression: 'happy',
    bubble: '嘿嘿～摸到我头顶圆圆的两个小鼓包了吗？这是我们亚洲象独有的温柔标志哦！',
    particles: ['💛', '✨', '🐘'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小长鼻',
    expression: 'roar',
    bubble: '呜——！我的长鼻子既能稳稳卷起粗树干，又能灵巧地拾起一颗小花生，还能吸水喷背洗澡呢！',
    particles: ['🎵', '💦', '✨'],
    playCall: true,
    holdMs: 2700,
  },
  belly: {
    zone: 'belly',
    label: '戳圆肚皮',
    expression: 'happy',
    bubble: '哈哈好痒呀～我肩高足足有 2.9 米，最爱吃脆脆的青草、甜甜的甘蔗和香喷喷的香蕉！',
    particles: ['🍌', '🌿', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '扇大耳朵',
    expression: 'happy',
    bubble: '呼啦呼啦～大耳朵里布满血管，天热扇一扇就像自带两把天然降温大蒲扇，超凉快！',
    particles: ['🌬️', '✨', '💛'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '捏粉脚垫',
    expression: 'cozy',
    bubble: '嗯～捏捏软乎乎的小脚垫太舒服啦！裹完泥巴防晒霜，我想在阳光下眯眼打个盹……',
    particles: ['🐾', '💤', '✨'],
    holdMs: 2600,
  },
};

function resolveElephantHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部坐姿小脚丫与粉色脚垫
  if (ny > 0.72) return 'paw';
  // 两侧宽大扇形降温大耳朵
  if (ny > 0.22 && ny <= 0.58 && (nx < 0.29 || nx > 0.71)) return 'tail';
  // 居中微卷小长鼻与小嘴
  if (nx > 0.38 && nx < 0.68 && ny > 0.44 && ny <= 0.68) return 'snout';
  // 圆润小肚皮与前腿
  if (ny > 0.54) return 'belly';
  // 双丘圆额头与大头区
  return 'head';
}

export const ELEPHANT_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'elephant',
  name: '亚洲象',
  bgColor: '#FBF4E3',
  callStatusLabel: '大象鸣叫中',
  moodLabels: {
    idle: '乖巧坐姿',
    happy: '摸头眯笑',
    roar: '长鼻欢鸣',
    cozy: '暖阳打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '欢鸣',
    cozy: '打盹',
  },
  assets: resolvePetAssets('elephant'),
  defaultBubble: '摸摸圆额头、点点小长鼻、扇扇大耳朵或捏捏粉脚垫试试～',
  modalDefaultBubble: '点点小长鼻、扇扇大耳朵或戳戳圆肚皮，点右边语音我还会跟着开口哦！',
  reactions: ELEPHANT_REACTIONS,
  resolveHitZone: resolveElephantHitZone,
});

const KOALA_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸大圆耳',
    expression: 'happy',
    bubble: '嘿嘿～我这对毛茸茸的大圆耳朵很灵敏哦！平时抱着桉树睡大觉，耳朵动一下就算好运气！',
    particles: ['💚', '✨', '🐨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点黑鼻头',
    expression: 'roar',
    bubble: '哇被你点醒啦！我这只乌黑大鼻头嗅觉超灵，一闻就能挑出最鲜嫩清香的桉树叶！',
    particles: ['🎵', '🌿', '✨'],
    playCall: true,
    holdMs: 2600,
  },
  belly: {
    zone: 'belly',
    label: '挠圆肚皮',
    expression: 'cozy',
    bubble: '嘘——轻一点呀！桉树叶能量不高，我一天要睡足二十个小时才能省力气呢……',
    particles: ['💤', '💚', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '摸桉树叶',
    expression: 'happy',
    bubble: '猜猜我为什么几乎不用喝水？因为身体需要的水分，全藏在我每天啃的新鲜桉树叶里啦！',
    particles: ['🌿', '💧', '✨'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '捏小脚丫',
    expression: 'cozy',
    bubble: '嗯～好舒服，我快要抱着最爱的桉树枝继续打个甜甜的午觉啦……',
    particles: ['🐾', '💤', '✨'],
    holdMs: 2500,
  },
};

function resolveKoalaHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只圆润小脚丫
  if (ny > 0.78) return 'paw';
  // 右侧怀抱的清新桉树枝
  if (nx > 0.56 && ny > 0.48 && ny <= 0.78) return 'tail';
  // 居中乌黑椭圆大鼻头与嘴区
  if (nx > 0.4 && nx < 0.6 && ny > 0.38 && ny <= 0.56) return 'snout';
  // 胸前抱枝小手与圆肚皮
  if (ny > 0.56) return 'belly';
  // 毛茸茸大圆耳与圆脑袋
  return 'head';
}

export const KOALA_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'koala',
  name: '考拉',
  bgColor: '#EBF5F2',
  callStatusLabel: '考拉发声中',
  moodLabels: {
    idle: '抱树微笑',
    happy: '开心咧笑',
    roar: '睁眼啃叶',
    cozy: '树梢打盹',
  },
  shortMoodLabels: {
    idle: '微笑',
    happy: '咧笑',
    roar: '啃叶',
    cozy: '打盹',
  },
  assets: resolvePetAssets('koala', zoneBadgeUrl('koala')),
  defaultBubble: '摸摸大圆耳、点点黑鼻头、摸摸桉树叶或挠挠圆肚皮试试～',
  modalDefaultBubble: '点点黑鼻头看我睁大眼睛，或摸摸桉树叶，点右边语音我还会跟着开口哦！',
  reactions: KOALA_REACTIONS,
  resolveHitZone: resolveKoalaHitZone,
});

const GOLDENMONKEY_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸金毛头',
    expression: 'happy',
    bubble: '嘻嘻～我这一身像阳光一样闪亮的金色长毛，住在高山森林里可暖和啦！',
    particles: ['✨', '💛', '🐵'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小仰鼻',
    expression: 'roar',
    bubble: '吱吱——你好呀！我淡蓝色小脸上这只俏皮的小仰鼻，在寒冷高山上可不容易被冻伤哦！',
    particles: ['🎵', '❄️', '✨'],
    playCall: true,
    holdMs: 2700,
  },
  belly: {
    zone: 'belly',
    label: '挠金肚皮',
    expression: 'happy',
    bubble: '好痒呀～下雪天冷的时候，我们会几十只抱在一起挤成一团互相取暖，超暖和！',
    particles: ['🧡', '✨', '💛'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '逗金尾巴',
    expression: 'roar',
    bubble: '别拽我卷卷的大尾巴呀！我在八米高的树梢上飞荡跳跃，全靠它稳稳掌握平衡呢！',
    particles: ['⭐', '🍃', '✨'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '击个掌',
    expression: 'happy',
    bubble: '啪！击个掌～我最爱吃清脆的树叶、松萝和甜甜的山间野果，一起去灵长树冠桥玩吧！',
    particles: ['🐾', '💛', '✨'],
    holdMs: 2600,
  },
};

function resolveGoldenMonkeyHitZone(nx: number, ny: number): TigerHitZoneId {
  // 右下角卷曲的金色大尾巴
  if (nx > 0.68 && ny > 0.62 && ny <= 0.86) return 'tail';
  // 左侧举起挥手打招呼的小手
  if (nx < 0.34 && ny > 0.4 && ny <= 0.68) return 'paw';
  // 居中俏皮小仰鼻与淡蓝嘴区
  if (nx > 0.38 && nx < 0.62 && ny > 0.36 && ny <= 0.52) return 'snout';
  // 胸腹圆肚皮与盘坐小脚
  if (ny > 0.54) return 'belly';
  // 阳光金色蓬松头顶与双耳
  return 'head';
}

export const GOLDENMONKEY_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'goldenmonkey',
  name: '川金丝猴',
  bgColor: '#F2EFF9',
  callStatusLabel: '金丝猴发声中',
  moodLabels: {
    idle: '挥手问好',
    happy: '眯眼欢笑',
    roar: '清脆吱吱',
    cozy: '树冠打盹',
  },
  shortMoodLabels: {
    idle: '问好',
    happy: '欢笑',
    roar: '吱吱',
    cozy: '打盹',
  },
  assets: resolvePetAssets('goldenmonkey', zoneBadgeUrl('primate')),
  defaultBubble: '和我击个掌、点点小仰鼻、摸摸金毛头或逗逗卷尾巴试试～',
  modalDefaultBubble: '举手击个掌、点点小仰鼻或逗逗卷尾巴，点右边语音我还会跟着开口哦！',
  reactions: GOLDENMONKEY_REACTIONS,
  resolveHitZone: resolveGoldenMonkeyHitZone,
});

const CRANE_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸绯红丹顶',
    expression: 'happy',
    bubble: '嘿嘿～头顶这一抹圆圆的绯红色就是我的招牌「丹顶」，雪白长羽配红冠是不是超优雅？',
    particles: ['❤️', '✨', '🕊️'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小黄喙',
    expression: 'roar',
    bubble: '唳——清亮打个招呼！我最爱在芦苇湿地里用灵巧的长喙捉小鱼、吃水草和小贝类！',
    particles: ['🎵', '✨', '💧'],
    playCall: true,
    holdMs: 2600,
  },
  belly: {
    zone: 'belly',
    label: '挠白肚皮',
    expression: 'happy',
    bubble: '好痒呀～我开心的时候会跳「鹤舞」哦：鞠个躬、抛起小草，再一起轻盈转圈圈！',
    particles: ['💃', '✨', '🌿'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拍小翅膀',
    expression: 'happy',
    bubble: '扑棱扑棱～黑白相间的飞羽展开超威风，我是住在清溪湿地里的优雅舞者！',
    particles: ['🪶', '✨', '💛'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '点大长腿',
    expression: 'cozy',
    bubble: '别看我现在小小一只，长大站直了足足有 1.55 米高，比 6 岁小朋友还要高一大截呢！',
    particles: ['✨', '💤', '❤️'],
    holdMs: 2700,
  },
};

function resolveCraneHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部纤细小长腿与脚爪
  if (ny > 0.78) return 'paw';
  // 两侧雪白配黑翼尖的小翅膀
  if (ny > 0.56 && ny <= 0.78 && (nx < 0.38 || nx > 0.62)) return 'tail';
  // 居中暖黄色微笑小喙
  if (nx > 0.41 && nx < 0.59 && ny > 0.42 && ny <= 0.56) return 'snout';
  // 雪白圆润小肚皮
  if (ny > 0.56) return 'belly';
  // 绯红丹顶圆冠与圆脑袋
  return 'head';
}

export const CRANE_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'crane',
  name: '丹顶鹤',
  bgColor: '#F8B6A6',
  callStatusLabel: '鹤鸣发声中',
  moodLabels: {
    idle: '优雅伫立',
    happy: '起舞眯笑',
    roar: '清亮鹤鸣',
    cozy: '湿地打盹',
  },
  shortMoodLabels: {
    idle: '优雅',
    happy: '眯笑',
    roar: '鹤鸣',
    cozy: '打盹',
  },
  assets: resolvePetAssets('crane'),
  defaultBubble: '摸摸绯红丹顶、点点小黄喙、拍拍小翅膀或点点大长腿试试～',
  modalDefaultBubble: '摸摸绯红丹顶、点点小黄喙或拍拍小翅膀，点右边语音我还会跟着开口哦！',
  reactions: CRANE_REACTIONS,
  resolveHitZone: resolveCraneHitZone,
});

const EAGLE_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸金羽顶',
    expression: 'happy',
    bubble: '嘿嘿～头顶和后颈这一抹阳光般的金棕色羽毛，就是我叫“金雕”的秘密勋章哦！',
    particles: ['💛', '✨', '🦅'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小弯喙',
    expression: 'roar',
    bubble: '嘹亮长鸣——！我可是彩羽天空林的小小天空王者，视力比人类还要强四到八倍呢！',
    particles: ['🎵', '✨', '⚡'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠圆肚皮',
    expression: 'happy',
    bubble: '好痒呀～别看我现在团子一样圆滚滚的，长大后展开翅膀足足有两米多宽！',
    particles: ['🦅', '💛', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拍小翅膀',
    expression: 'happy',
    bubble: '呼呼～借着山风我就能在云朵底下帅气滑翔，不用一直拍翅膀也能飞得又高又稳！',
    particles: ['🌬️', '✨', '🦅'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '挠小黄爪',
    expression: 'cozy',
    bubble: '嘻嘻挠脚丫好舒服～收起小爪子晒会儿太阳，我要合眼打个小盹啦……',
    particles: ['💤', '✨', '💛'],
    holdMs: 2500,
  },
};

function resolveEagleHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只圆润小黄脚
  if (ny > 0.78) return 'paw';
  // 两侧收拢的小翅膀
  if (ny > 0.52 && ny <= 0.78 && (nx < 0.34 || nx > 0.66)) return 'tail';
  // 居中暖黄色小弯喙
  if (nx > 0.42 && nx < 0.58 && ny > 0.4 && ny <= 0.54) return 'snout';
  // 棕色圆滚滚小肚皮
  if (ny > 0.54) return 'belly';
  // 金棕羽冠与圆脑袋
  return 'head';
}

export const EAGLE_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'eagle',
  name: '金雕',
  bgColor: '#FDF0EA',
  callStatusLabel: '雕鸣发声中',
  moodLabels: {
    idle: '神气栖息',
    happy: '眯眼欢笑',
    roar: '清亮雕鸣',
    cozy: '暖阳打盹',
  },
  shortMoodLabels: {
    idle: '神气',
    happy: '眯笑',
    roar: '雕鸣',
    cozy: '打盹',
  },
  assets: resolvePetAssets('eagle'),
  defaultBubble: '摸摸金羽顶、点点小弯喙、拍拍小翅膀或挠挠小黄爪试试～',
  modalDefaultBubble: '摸摸金羽顶、点点小弯喙或拍拍小翅膀，点右边语音我还会跟着开口哦！',
  reactions: EAGLE_REACTIONS,
  resolveHitZone: resolveEagleHitZone,
});

const BLACKBEAR_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆耳朵',
    expression: 'happy',
    bubble: '嘿嘿～我胸口这道 V 形白毛像一弯新月，所以科学家都亲切地叫我「月熊」！',
    particles: ['💛', '✨', '🐾'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点黑鼻头',
    expression: 'roar',
    bubble: '嗷呜——我站起来差不多有 1.6 米高，比大班小朋友排成一队还要高哦！',
    particles: ['🎵', '✨', '⚡'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '戳白月牙',
    expression: 'happy',
    bubble: '戳到啦～这道月牙白毛是我天生的记号，每只黑熊都挂着自己的一弯小月亮！',
    particles: ['🤍', '✨', '💛'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '摸蜂蜜罐',
    expression: 'happy',
    bubble: '这是我的小蜂蜜罐！别看我胖乎乎的，爬树找蜂蜜我可是一等一的高手～',
    particles: ['🍯', '✨', '💛'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '挠肉肉爪',
    expression: 'cozy',
    bubble: '嘻嘻好痒～我先抱着蜂蜜罐眯一会儿，等天黑再去树上找浆果吃……',
    particles: ['💤', '✨', '🐾'],
    holdMs: 2500,
  },
};

function resolveBlackbearHitZone(nx: number, ny: number): TigerHitZoneId {
  // 左下角那只小蜂蜜罐（标本物热区，拴在 tail 槽位）
  if (nx < 0.32 && ny > 0.70) return 'tail';
  // 底部两只毛茸茸的脚掌
  if (ny > 0.78) return 'paw';
  // 居中黑亮的鼻头与嘴吻
  if (nx > 0.36 && nx < 0.64 && ny > 0.40 && ny <= 0.53) return 'snout';
  // 圆耳朵与大脑袋
  if (ny <= 0.52) return 'head';
  // 胸口月牙白毛与小肚皮
  return 'belly';
}

export const BLACKBEAR_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'blackbear',
  name: '亚洲黑熊',
  bgColor: '#FDF2E7',
  callStatusLabel: '熊吼发声中',
  moodLabels: {
    idle: '乖巧抱罐',
    happy: '摸头眯笑',
    roar: '奶声熊吼',
    cozy: '抱罐打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '熊吼',
    cozy: '打盹',
  },
  assets: resolvePetAssets('blackbear'),
  defaultBubble: '摸摸圆耳朵、点点黑鼻头、戳戳胸前的月牙白毛，或摸摸那只小蜂蜜罐试试～',
  modalDefaultBubble: '摸摸圆耳朵、点点黑鼻头或戳戳月牙白毛，点右边语音我还会跟着开口哦！',
  reactions: BLACKBEAR_REACTIONS,
  resolveHitZone: resolveBlackbearHitZone,
});

const MACAW_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸红脑袋',
    expression: 'happy',
    bubble: '我这一身红黄蓝三色羽毛，是不是像把彩虹穿在身上啦？',
    particles: ['❤️', '💛', '✨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点弯钩嘴',
    expression: 'roar',
    bubble: '嘎——！我这个强壮的弯钩嘴能轻松咬开最硬的坚果壳哦！',
    particles: ['🎵', '✨', '💥'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '戳彩虹肚',
    expression: 'happy',
    bubble: '好痒呀～我住在热带雨林的树冠上，吵吵闹闹就是我们的日常啦！',
    particles: ['🧡', '✨', '💙'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '拍花翅膀',
    expression: 'happy',
    bubble: '呼呼～我这两只蓝黄色的小翅膀扇起来，飞过林间特别好看吧？',
    particles: ['💙', '💛', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '挠小灰爪',
    expression: 'cozy',
    bubble: '我会像小朋友拿苹果一样，用爪子抓起果子送到嘴边吃～现在先眯一会儿啦……',
    particles: ['💤', '✨', '🐾'],
    holdMs: 2500,
  },
};

function resolveMacawHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部一对灰色小爪
  if (ny > 0.80) return 'paw';
  // 两侧蓝黄色小翅膀
  if (ny > 0.52 && (nx < 0.34 || nx > 0.66)) return 'tail';
  // 居中奶油色弯钩嘴
  if (nx > 0.40 && nx < 0.60 && ny > 0.32 && ny <= 0.50) return 'snout';
  // 红脑袋与大眼睛
  if (ny <= 0.50) return 'head';
  // 红肚皮
  return 'belly';
}

export const MACAW_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'macaw',
  name: '金刚鹦鹉',
  bgColor: '#FDF0EA',
  callStatusLabel: '鹦嗓学话中',
  moodLabels: {
    idle: '乖巧站枝',
    happy: '眯眼欢笑',
    roar: '亮嗓学话',
    cozy: '树冠打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '学话',
    cozy: '打盹',
  },
  assets: resolvePetAssets('macaw'),
  defaultBubble: '摸摸红脑袋、点点弯钩嘴、拍拍花翅膀或挠挠小爪子试试～',
  modalDefaultBubble: '摸摸红脑袋、点点弯钩嘴或拍拍花翅膀，点右边语音我还会跟着开口哦！',
  reactions: MACAW_REACTIONS,
  resolveHitZone: resolveMacawHitZone,
});

const REDPANDA_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆耳朵',
    expression: 'happy',
    bubble: '嘿嘿～我披着火红栗色的外套，脸上一圈花纹像是戴了小面具！',
    particles: ['🧡', '✨', '🐾'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小鼻头',
    expression: 'roar',
    bubble: '哼哼～我最爱吃嫩竹叶，苹果也是我的心头好哦！',
    particles: ['🎵', '✨', '🌿'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '戳软肚皮',
    expression: 'happy',
    bubble: '好痒呀～我体长还不到 60 厘米，比小朋友的课桌还矮一点点呢！',
    particles: ['💛', '✨', '🌿'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '捏九节尾巴',
    expression: 'happy',
    bubble: '我这九节环纹的大尾巴像一把蓬松的大刷子，天冷时还能卷成围巾盖住脸蛋！',
    particles: ['🧣', '✨', '🧡'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '挠小爪',
    expression: 'cozy',
    bubble: '嘻嘻～爬树我最拿手了，先抱紧大尾巴打个盹……',
    particles: ['💤', '✨', '🐾'],
    holdMs: 2500,
  },
};

function resolveRedpandaHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只小脚
  if (ny > 0.85) return 'paw';
  // 右下方蓬松的九节大尾巴
  if (nx > 0.60 && ny > 0.62) return 'tail';
  // 居中鼻头与嘴吻
  if (nx > 0.40 && nx < 0.64 && ny > 0.36 && ny <= 0.52) return 'snout';
  // 圆耳朵与小尖脸
  if (ny <= 0.52) return 'head';
  // 深棕色的软肚皮
  return 'belly';
}

export const REDPANDA_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'redpanda',
  name: '小熊猫',
  bgColor: '#DEEBDB',
  callStatusLabel: '小熊猫发声中',
  moodLabels: {
    idle: '乖巧坐好',
    happy: '眯眼欢笑',
    roar: '轻轻哼叫',
    cozy: '卷尾打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '哼叫',
    cozy: '打盹',
  },
  assets: resolvePetAssets('redpanda'),
  defaultBubble: '摸摸圆耳朵、点点小鼻头、捏捏九节大尾巴或挠挠小爪子试试～',
  modalDefaultBubble: '摸摸圆耳朵、点点小鼻头或捏捏大尾巴，点右边语音我还会跟着开口哦！',
  reactions: REDPANDA_REACTIONS,
  resolveHitZone: resolveRedpandaHitZone,
});

const GOLDENPHEASANT_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸金冠',
    expression: 'happy',
    bubble: '看我头顶这撮金色小冠！脖子后面还有一圈金色披肩，像不像穿了小斗篷？',
    particles: ['💛', '✨', '🧡'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小尖喙',
    expression: 'roar',
    bubble: '咯咯～我在竹林灌丛里啄种子和浆果，小虫也是我的加餐哦！',
    particles: ['🎵', '✨', '🌿'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '戳红肚皮',
    expression: 'happy',
    bubble: '我这身金红锦缎礼服可漂亮啦，古代传说中的「凤凰」据说就是照着我画的！',
    particles: ['❤️', '✨', '💛'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '摸长尾羽',
    expression: 'happy',
    bubble: '连上这条长长的尾羽，我的全长差不多有 95 厘米呢！',
    particles: ['🧡', '✨', '💫'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '挠小黄爪',
    expression: 'cozy',
    bubble: '嘻嘻挠脚丫好舒服～我在竹林里慢慢走一走，晒着太阳眯一会儿……',
    particles: ['💤', '✨', '🌿'],
    holdMs: 2500,
  },
};

function resolveGoldenpheasantHitZone(nx: number, ny: number): TigerHitZoneId {
  // 底部两只小黄爪
  if (ny > 0.78) return 'paw';
  // 右侧拖出的长长尾羽
  if (nx > 0.60 && ny > 0.30 && ny <= 0.68) return 'tail';
  // 偏左的黄色小尖喙
  if (nx > 0.34 && nx < 0.55 && ny > 0.32 && ny <= 0.48) return 'snout';
  // 金色羽冠与圆脑袋
  if (ny <= 0.48) return 'head';
  // 蓬松的红肚皮
  return 'belly';
}

/**
 * 红腹锦鸡的 `idle` 已自建（`pets/goldenpheasant/idle.jpg`，与三态同一套出图、前景质心与底色像素对齐），
 * 因此不再复用 `badge-birds.jpg` 徽章；`depth.png` 也由该 idle 生成。
 */
export const GOLDENPHEASANT_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'goldenpheasant',
  name: '红腹锦鸡',
  bgColor: '#FCEBE3',
  callStatusLabel: '锦鸡鸣叫中',
  moodLabels: {
    idle: '优雅伫立',
    happy: '眯眼欢笑',
    roar: '咯咯鸣叫',
    cozy: '晒太阳打盹',
  },
  shortMoodLabels: {
    idle: '优雅',
    happy: '眯笑',
    roar: '鸣叫',
    cozy: '打盹',
  },
  assets: resolvePetAssets('goldenpheasant'),
  defaultBubble: '摸摸金色小冠、点点小尖喙、拍拍长尾羽或挠挠小黄爪试试～',
  modalDefaultBubble: '摸摸金色小冠、点点小尖喙或摸摸长尾羽，点右边语音我还会跟着开口哦！',
  reactions: GOLDENPHEASANT_REACTIONS,
  resolveHitZone: resolveGoldenpheasantHitZone,
});

const TAKIN_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸小弯角',
    expression: 'happy',
    bubble: '嘿嘿～轻轻摸摸我的弯弯小角和金色刘海！大家总笑我脸像牛、角像羚，叫我「六不像」呢！',
    particles: ['💛', '✨', '🌿'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点大鼻头',
    expression: 'roar',
    bubble: '哞呜——！我可是和大熊猫同住大熊猫竹谷的国宝邻居，高山岩壁上的小勇士！',
    particles: ['🎵', '✨', '💨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '摸金毛披风',
    expression: 'happy',
    bubble: '暖烘烘的吧～我这身金黄色长毛像一件厚披风，在高山吹风下雪也不怕冷！',
    particles: ['🧡', '✨', '💛'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '挠毛领巾',
    expression: 'cozy',
    bubble: '唔～好舒服呀，太阳晒得暖洋洋的，啃完嫩竹叶和树叶最想眯一会儿啦～',
    particles: ['🌿', '💤', '✨'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '点小铁蹄',
    expression: 'happy',
    bubble: '哒哒哒～我的前腿和蹄子超有力气，走在几乎垂直的山崖上也稳稳当当不打滑！',
    particles: ['🐾', '⭐', '✨'],
    holdMs: 2600,
  },
};

function resolveTakinHitZone(nx: number, ny: number): TigerHitZoneId {
  if (ny > 0.77) return 'paw';
  if (nx > 0.37 && nx < 0.63 && ny > 0.42 && ny <= 0.56) return 'snout';
  if (ny > 0.56 && ny <= 0.77 && (nx < 0.34 || nx > 0.66)) return 'tail';
  if (ny > 0.56) return 'belly';
  return 'head';
}

export const TAKIN_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'takin',
  name: '羚牛',
  bgColor: '#EFF5EA',
  callStatusLabel: '羚牛发声中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸角眯笑',
    roar: '哞呜打招呼',
    cozy: '晒阳打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '哞呜',
    cozy: '打盹',
  },
  assets: resolvePetAssets('takin'),
  defaultBubble: '摸摸小弯角、点点大鼻头、摸摸金毛披风或点点小铁蹄试试～',
  modalDefaultBubble: '摸摸小弯角、点点大鼻头或摸摸金毛披风，点右边语音我还会跟着开口哦！',
  reactions: TAKIN_REACTIONS,
  resolveHitZone: resolveTakinHitZone,
});

const SNOWLEOPARD_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸小圆耳',
    expression: 'happy',
    bubble: '呼噜呼噜～我的灰白皮毛配黑色梅花斑，在雪山岩壁间就是最厉害的隐身衣！',
    particles: ['❄️', '✨', '💛'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点粉鼻头',
    expression: 'roar',
    bubble: '呜呼——！其实我不会像狮子那样大吼，平时只会发出温柔的呼噜和轻声低吟哦！',
    particles: ['🎵', '❄️', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠软肚皮',
    expression: 'happy',
    bubble: '好痒呀～我一跃就能轻松跳出十几米远，是青岩虎豹岭里最厉害的雪山跳远冠军！',
    particles: ['💙', '✨', '🐾'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '抱毛绒大尾',
    expression: 'cozy',
    bubble: '软乎乎吧～我的大尾巴跟身子差不多长，天冷睡觉时就会卷过来当围巾盖住小鼻子！',
    particles: ['❄️', '💤', '💛'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '拍雪地大爪',
    expression: 'happy',
    bubble: '啪！击个掌～宽宽毛茸茸的大脚掌像天然雪地靴，踩在厚雪上又轻又暖和！',
    particles: ['🐾', '✨', '❄️'],
    holdMs: 2500,
  },
};

function resolveSnowleopardHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.66 && ny > 0.56 && ny <= 0.86) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.4 && ny <= 0.54) return 'snout';
  if (ny > 0.54) return 'belly';
  return 'head';
}

export const SNOWLEOPARD_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'snowleopard',
  name: '雪豹',
  bgColor: '#FDF2E7',
  callStatusLabel: '雪豹低吟中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸头眯笑',
    roar: '轻声低吟',
    cozy: '抱尾打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '低吟',
    cozy: '打盹',
  },
  assets: resolvePetAssets('snowleopard'),
  defaultBubble: '摸摸小圆耳、点点粉鼻头、抱抱毛绒大尾巴或拍拍雪地大爪试试～',
  modalDefaultBubble: '摸摸小圆耳、抱抱毛绒大尾巴或拍拍大爪，点右边语音我还会跟着开口哦！',
  reactions: SNOWLEOPARD_REACTIONS,
  resolveHitZone: resolveSnowleopardHitZone,
});

const CLOUDEDLEOPARD_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸头顶',
    expression: 'happy',
    bubble: '呼噜呼噜～快看我身上大片像朵朵云彩一样的斑纹，藏在密林树影里超难被发现！',
    particles: ['☁️', '✨', '💛'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小鼻头',
    expression: 'roar',
    bubble: '嗷呜——！按体型比例算，我可是猫科家族里犬齿最长的小酷哥，是不是奶凶奶凶的？',
    particles: ['🎵', '⚡', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠云朵肚皮',
    expression: 'happy',
    bubble: '好痒呀～我最擅长在树冠间飞檐走壁，连倒挂在树枝上也能稳稳抓牢！',
    particles: ['🧡', '☁️', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗长环尾',
    expression: 'cozy',
    bubble: '别拽尾巴呀～在细树枝上奔跑平衡全靠这条又长又稳的环纹大尾巴呢！',
    particles: ['⭐', '💤', '✨'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '击攀树小爪',
    expression: 'happy',
    bubble: '啪！我的后脚踝能翻转几乎 180 度，还能头朝下顺着大树干嗖嗖冲下去哦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2700,
  },
};

function resolveCloudedleopardHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.66 && ny > 0.56 && ny <= 0.86) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.4 && ny <= 0.54) return 'snout';
  if (ny > 0.54) return 'belly';
  return 'head';
}

export const CLOUDEDLEOPARD_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'cloudedleopard',
  name: '云豹',
  bgColor: '#FDF2E7',
  callStatusLabel: '云豹发声中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸头眯笑',
    roar: '奶凶嗷呜',
    cozy: '树梢打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '嗷呜',
    cozy: '打盹',
  },
  assets: resolvePetAssets('cloudedleopard'),
  defaultBubble: '摸摸头顶、点点小鼻头、逗逗长环尾或击击攀树小爪试试～',
  modalDefaultBubble: '摸摸头顶、点点小鼻头或逗逗长环尾，点右边语音我还会跟着开口哦！',
  reactions: CLOUDEDLEOPARD_REACTIONS,
  resolveHitZone: resolveCloudedleopardHitZone,
});

const BROWNBEAR_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆耳朵',
    expression: 'happy',
    bubble: '嘿嘿～摸摸我圆滚滚的小棕耳！等我长大站起来，比爸爸妈妈还要高出一大截呢！',
    particles: ['💛', '✨', '🐻'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点巧克力鼻',
    expression: 'roar',
    bubble: '呜哇——！我的鼻子可灵啦，隔着老远就能闻到甜甜的野浆果和蜂蜜味儿！',
    particles: ['🎵', '🍯', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '揉胖肚皮',
    expression: 'happy',
    bubble: '哈哈好痒呀～秋天我要拼命吃浆果和小鱼把肚皮囤得圆滚滚，冬天就能安心冬眠啦！',
    particles: ['🧡', '🐟', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拍宽肩膀',
    expression: 'cozy',
    bubble: '别看我肩背肌肉壮壮的，晒着暖洋洋的太阳最想找个舒服山洞打个小盹儿～',
    particles: ['✨', '💤', '💛'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '击厚熊掌',
    expression: 'happy',
    bubble: '啪！击个掌～别被我圆滚滚的样子骗了，我短跑冲刺起来比短跑冠军还快哦！',
    particles: ['🐾', '⚡', '✨'],
    holdMs: 2600,
  },
};

function resolveBrownbearHitZone(nx: number, ny: number): TigerHitZoneId {
  if (ny > 0.76) return 'paw';
  if (nx > 0.37 && nx < 0.63 && ny > 0.41 && ny <= 0.56) return 'snout';
  if (ny > 0.56 && ny <= 0.76 && (nx < 0.34 || nx > 0.66)) return 'tail';
  if (ny > 0.56) return 'belly';
  return 'head';
}

export const BROWNBEAR_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'brownbear',
  name: '棕熊',
  bgColor: '#FDF2E7',
  callStatusLabel: '棕熊发声中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸耳眯笑',
    roar: '奶凶呜哇',
    cozy: '准备冬眠',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '呜哇',
    cozy: '打盹',
  },
  assets: resolvePetAssets('brownbear'),
  defaultBubble: '摸摸圆耳朵、点点巧克力鼻、揉揉胖肚皮或击击厚熊掌试试～',
  modalDefaultBubble: '摸摸圆耳朵、揉揉胖肚皮或击击厚熊掌，点右边语音我还会跟着开口哦！',
  reactions: BROWNBEAR_REACTIONS,
  resolveHitZone: resolveBrownbearHitZone,
});

const JAGUAR_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸大圆头',
    expression: 'happy',
    bubble: '呼噜呼噜～快看我身上大圆斑中间的小黑点，这就是一秒分清我和金钱豹的秘密暗号！',
    particles: ['💛', '✨', '🐾'],
    holdMs: 2700,
  },
  snout: {
    zone: 'snout',
    label: '点小鼻头',
    expression: 'roar',
    bubble: '嗷呜——！我可是猫科家族里咬合力最强的雨林小霸王，连硬硬的乌龟壳都不怕！',
    particles: ['💥', '🎵', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠结实肚皮',
    expression: 'happy',
    bubble: '好痒呀～我跟怕水的小猫可不一样，最爱扑通跳进雨林河里潜水游泳抓大鱼！',
    particles: ['💦', '🧡', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗斑点尾',
    expression: 'cozy',
    bubble: '游完泳甩甩斑点小尾巴，在河岸暖阳底下眯起眼睛晒毛毛最惬意啦～',
    particles: ['⭐', '💤', '✨'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '拍有力大爪',
    expression: 'happy',
    bubble: '啪！击个掌～我不仅会游泳，爬树也很拿手，点右边语音我还会跟着开口说话哦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveJaguarHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.66 && ny > 0.56 && ny <= 0.86) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.4 && ny <= 0.54) return 'snout';
  if (ny > 0.54) return 'belly';
  return 'head';
}

export const JAGUAR_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'jaguar',
  name: '美洲豹',
  bgColor: '#FDF2E7',
  callStatusLabel: '美洲豹发声中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸头眯笑',
    roar: '奶凶嗷呜',
    cozy: '岸边打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '嗷呜',
    cozy: '打盹',
  },
  assets: resolvePetAssets('jaguar'),
  defaultBubble: '摸摸大圆头、点点小鼻头、逗逗斑点尾或拍拍有力大爪试试～',
  modalDefaultBubble: '摸摸大圆头、点点小鼻头或拍拍大爪，点右边语音我还会跟着开口哦！',
  reactions: JAGUAR_REACTIONS,
  resolveHitZone: resolveJaguarHitZone,
});

const ARCTICFOX_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸雪白圆头',
    expression: 'happy',
    bubble: '嘿嘿好暖和～我冬天穿雪白厚绒衣，夏天会换成灰褐色短外套哦！',
    particles: ['❄️', '💛', '✨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小黑鼻',
    expression: 'roar',
    bubble: '嗷呜～别看我像团小雪球，我在北极苔原跑起来可灵活啦！',
    particles: ['🎵', '❄️', '✨'],
    playCall: true,
    holdMs: 2400,
  },
  belly: {
    zone: 'belly',
    label: '揉毛绒肚皮',
    expression: 'happy',
    bubble: '嘻嘻好痒～我一身厚绒毛超级保暖，零下几十度也不怕发抖！',
    particles: ['🤍', '✨', '❄️'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '捏毛线大尾',
    expression: 'cozy',
    bubble: '这条像毛线团一样蓬松的大尾巴，天冷打盹时能盖住鼻子当小被子～',
    particles: ['💤', '❄️', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '拍雪地小爪',
    expression: 'happy',
    bubble: '啪！击个掌～我的脚底也长满厚绒毛，就像自带防滑雪地靴呢！',
    particles: ['🐾', '❄️', '💛'],
    holdMs: 2600,
  },
};

function resolveArcticfoxHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.56 && ny > 0.64 && ny <= 0.92) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.40 && nx < 0.60 && ny > 0.44 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const ARCTICFOX_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'arcticfox',
  name: '北极狐',
  bgColor: '#EEF2F4',
  callStatusLabel: '北极狐发声中',
  moodLabels: {
    idle: '雪球待机',
    happy: '摸头眯笑',
    roar: '雪地轻唤',
    cozy: '盖尾打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '轻唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('arcticfox'),
  defaultBubble: '摸摸雪白圆头、点点小黑鼻、捏捏毛线大尾或拍拍雪地小爪试试～',
  modalDefaultBubble: '摸摸圆头、捏捏蓬松大尾巴或拍拍雪地靴小爪，点右边语音我还会开口哦！',
  reactions: ARCTICFOX_REACTIONS,
  resolveHitZone: resolveArcticfoxHitZone,
});

const FENNECFOX_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸超大雷达耳',
    expression: 'happy',
    bubble: '嘻嘻～我的大耳朵不只能听见沙子底下的小虫，还能当小扇子帮身体散热呢！',
    particles: ['✨', '💛', '👂'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点娇小鼻头',
    expression: 'roar',
    bubble: '嘤嘤～我是世界上个头最小的狐狸，可是耳朵快赶上身子一半长啦！',
    particles: ['🎵', '✨', '⭐'],
    playCall: true,
    holdMs: 2400,
  },
  belly: {
    zone: 'belly',
    label: '挠奶白胸毛',
    expression: 'happy',
    bubble: '好痒呀～白天沙漠太晒我会钻进凉快沙洞里，等太阳落山再出来玩！',
    particles: ['🧡', '✨', '🌟'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗沙漠蓬松尾',
    expression: 'cozy',
    bubble: '晚上沙漠变凉的时候，把毛茸茸的大尾巴卷过来暖呼呼地打个盹～',
    particles: ['💤', '⭐', '✨'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '击小小沙地掌',
    expression: 'happy',
    bubble: '啪！击个掌～我的小爪底也有隔热软毛，踩在热热的沙丘上不怕烫脚！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveFennecfoxHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.62 && ny > 0.68 && ny <= 0.92) return 'tail';
  if (ny > 0.78) return 'paw';
  if (nx > 0.41 && nx < 0.59 && ny > 0.48 && ny <= 0.62) return 'snout';
  if (ny > 0.62) return 'belly';
  return 'head';
}

export const FENNECFOX_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'fennecfox',
  name: '耳廓狐',
  bgColor: '#EEF2F4',
  callStatusLabel: '耳廓狐发声中',
  moodLabels: {
    idle: '竖耳待机',
    happy: '摸耳眯笑',
    roar: '沙漠小声',
    cozy: '沙洞打盹',
  },
  shortMoodLabels: {
    idle: '竖耳',
    happy: '眯笑',
    roar: '轻唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('fennecfox'),
  defaultBubble: '摸摸超大雷达耳、点点娇小鼻头、逗逗蓬松尾或击击沙地掌试试～',
  modalDefaultBubble: '摸摸我的大雷达耳或点点小鼻头，点右边语音我还会跟着开口哦！',
  reactions: FENNECFOX_REACTIONS,
  resolveHitZone: resolveFennecfoxHitZone,
});

const PORCUPINE_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸小圆耳',
    expression: 'happy',
    bubble: '嘿嘿～轻轻摸我的小脑袋不怕扎手，我对温柔的小朋友可友好啦！',
    particles: ['💛', '✨', '🌟'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点圆钝鼻头',
    expression: 'roar',
    bubble: '呼哧呼哧～天黑了我最爱去灌木林里找香香的树根、块茎和野果吃！',
    particles: ['🎵', '✨', '🌰'],
    playCall: true,
    holdMs: 2400,
  },
  belly: {
    zone: 'belly',
    label: '揉软软肚皮',
    expression: 'happy',
    bubble: '嘻嘻好痒～我背上虽然长满黑白棘刺，肚皮和小爪子可是软乎乎的哦！',
    particles: ['🧡', '✨', '💛'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '轻触黑白长刺',
    expression: 'roar',
    bubble: '沙沙沙！我可不会把刺像飞镖一样射出去哦，只是竖起长刺摇尾巴吓退大坏蛋！',
    particles: ['⚡', '⭐', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '拍肉垫脚掌',
    expression: 'cozy',
    bubble: '啪！击个掌～白天我就缩在凉爽的岩洞里舒舒服服打盹，晚上再出来巡逻～',
    particles: ['🐾', '💤', '✨'],
    holdMs: 2500,
  },
};

function resolvePorcupineHitZone(nx: number, ny: number): TigerHitZoneId {
  if ((nx < 0.28 || nx > 0.72) && ny > 0.22 && ny <= 0.80) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.40 && nx < 0.60 && ny > 0.46 && ny <= 0.60) return 'snout';
  if (ny > 0.60) return 'belly';
  return 'head';
}

export const PORCUPINE_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'porcupine',
  name: '豪猪',
  bgColor: '#EEF2F4',
  callStatusLabel: '豪猪发声中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸头眯笑',
    roar: '沙沙亮刺',
    cozy: '岩洞打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '亮刺',
    cozy: '打盹',
  },
  assets: resolvePetAssets('porcupine'),
  defaultBubble: '摸摸小圆耳、点点圆鼻头、轻触黑白长刺或拍拍肉垫脚掌试试～',
  modalDefaultBubble: '摸摸小圆耳或轻触黑白长刺听听小秘密，点右边语音我还会跟着开口哦！',
  reactions: PORCUPINE_REACTIONS,
  resolveHitZone: resolvePorcupineHitZone,
});

const MANDRILL_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸酷酷头冠',
    expression: 'happy',
    bubble: '嘿嘿～我是猴科家族里个头最大的一位，威风又爱热闹，最喜欢和大家一起逛雨林！',
    particles: ['👑', '💛', '✨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点红蓝彩绘鼻',
    expression: 'roar',
    bubble: '哇呜——！我脸上的红蓝彩绘越鲜亮就越神气，开心激动时颜色还会更亮呢！',
    particles: ['🎨', '🎵', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '拍结实小肚皮',
    expression: 'happy',
    bubble: '哈哈吃饱啦～甜甜的热带水果、嫩叶和种子我都爱吃，两腮还能暂存小零食！',
    particles: ['🍌', '🧡', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '撸金黄大颊髯',
    expression: 'cozy',
    bubble: '顺顺这圈金黄大胡子好舒服～在雨林树影里打个小盹最惬意啦～',
    particles: ['✨', '💤', '🌿'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '拍灵巧猴脚掌',
    expression: 'happy',
    bubble: '啪！击个掌～我白天在雨林地面找吃的，天黑也能稳稳爬上高树休息哦！',
    particles: ['🐾', '🌿', '💛'],
    holdMs: 2600,
  },
};

function resolveMandrillHitZone(nx: number, ny: number): TigerHitZoneId {
  if ((nx < 0.30 || nx > 0.70) && ny > 0.38 && ny <= 0.66) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.38 && ny <= 0.56) return 'snout';
  if (ny > 0.62) return 'belly';
  return 'head';
}

export const MANDRILL_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'mandrill',
  name: '山魈',
  bgColor: '#F2EFF9',
  callStatusLabel: '山魈发声中',
  moodLabels: {
    idle: '威风待机',
    happy: '彩脸眯笑',
    roar: '雨林呼喊',
    cozy: '林荫打盹',
  },
  shortMoodLabels: {
    idle: '威风',
    happy: '眯笑',
    roar: '呼喊',
    cozy: '打盹',
  },
  assets: resolvePetAssets('mandrill'),
  defaultBubble: '摸摸酷酷头冠、点点红蓝彩绘鼻、撸撸金黄大颊髯或拍拍猴脚掌试试～',
  modalDefaultBubble: '点点我的红蓝彩绘鼻或撸撸金黄颊髯，点右边语音我还会跟着开口哦！',
  reactions: MANDRILL_REACTIONS,
  resolveHitZone: resolveMandrillHitZone,
});

const BABOON_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸银白毛茸头',
    expression: 'happy',
    bubble: '嘿嘿好舒服～公阿拉伯狒狒长大了会披上一身银白色长毛，像不像帅气小斗篷？',
    particles: ['✨', '💛', '🌟'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点粉红小鼻头',
    expression: 'roar',
    bubble: '哇啊——！我是高原岩石上的大家庭首领，每天带伙伴们一起找草籽和野果！',
    particles: ['🎵', '✨', '🌸'],
    playCall: true,
    holdMs: 2400,
  },
  belly: {
    zone: 'belly',
    label: '摸银毛小斗篷',
    expression: 'happy',
    bubble: '嘻嘻～这件银白大披风既保暖又威风，伙伴们互相梳毛就是最好的打招呼方式！',
    particles: ['🤍', '🧡', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗卷卷小尾巴',
    expression: 'cozy',
    bubble: '天黑后我们全家会一起爬上陡峭的悬崖岩壁睡觉，地上的猛兽根本爬不上来～',
    particles: ['💤', '⭐', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '拍悬崖攀岩掌',
    expression: 'happy',
    bubble: '啪！击个掌～我爬陡峭悬崖可稳啦，点右边语音按钮我还会跟着张嘴说话哦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveBaboonHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.65 && ny > 0.72 && ny <= 0.90) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.40 && nx < 0.60 && ny > 0.42 && ny <= 0.56) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const BABOON_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'baboon',
  name: '阿拉伯狒狒',
  bgColor: '#F2EFF9',
  callStatusLabel: '阿拉伯狒狒发声中',
  moodLabels: {
    idle: '斗篷待机',
    happy: '粉脸眯笑',
    roar: '高原呼唤',
    cozy: '岩壁打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '呼唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('baboon'),
  defaultBubble: '摸摸银白毛茸头、点点粉红小鼻头、逗逗卷卷小尾巴或拍拍攀岩掌试试～',
  modalDefaultBubble: '摸摸银白斗篷、点点粉红鼻头或拍拍攀岩掌，点右边语音我还会跟着开口哦！',
  reactions: BABOON_REACTIONS,
  resolveHitZone: resolveBaboonHitZone,
});

const SPIDERMONKEY_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸圆圆脑袋',
    expression: 'happy',
    bubble: '嘻嘻好痒呀～我住在高高的热带雨林树冠里，最爱和小伙伴一起在树梢间荡秋千！',
    particles: ['🌿', '💛', '✨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点黑脸小鼻',
    expression: 'roar',
    bubble: '呜哇——！我的小脸和小手黑乎乎的，像戴着酷酷的露指手套，超好认吧！',
    particles: ['🎵', '✨', '🌟'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠暖棕肚皮',
    expression: 'happy',
    bubble: '哈哈别挠啦～甜甜的熟果、嫩叶和花朵都是我最爱的树冠自助餐！',
    particles: ['🥭', '🧡', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗第五只手',
    expression: 'cozy',
    bubble: '别小看我的长尾巴哦～尾尖内侧自带防滑指纹，能像第五只手一样稳稳勾住树枝打盹！',
    particles: ['💤', '🌿', '✨'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '拍酷黑小掌',
    expression: 'happy',
    bubble: '啪！击个掌～用尾巴勾住树枝，我就能腾出两只黑黑小手摘高处的甜果子啦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveSpidermonkeyHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.65 && ny > 0.50 && ny <= 0.86) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.37 && nx < 0.63 && ny > 0.40 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const SPIDERMONKEY_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'spidermonkey',
  name: '黑掌蜘蛛猴',
  bgColor: '#F2EFF9',
  callStatusLabel: '黑掌蜘蛛猴发声中',
  moodLabels: {
    idle: '乖巧待机',
    happy: '摸头眯笑',
    roar: '树冠轻唤',
    cozy: '卷尾打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '轻唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('spidermonkey'),
  defaultBubble: '摸摸圆圆脑袋、点点黑脸小鼻、逗逗第五只手长尾或拍拍酷黑小掌试试～',
  modalDefaultBubble: '摸摸圆脑袋、逗逗能当第五只手的长尾巴，点右边语音我还会跟着开口哦！',
  reactions: SPIDERMONKEY_REACTIONS,
  resolveHitZone: resolveSpidermonkeyHitZone,
});

const HORNBILL_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸双角头盔',
    expression: 'happy',
    bubble: '嘿嘿～我头顶这块亮黄色双角大盔突，像不像一顶超威风的雨林冒险小头盔？',
    particles: ['👑', '💛', '✨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点大黄弯嘴',
    expression: 'roar',
    bubble: '嘎嘎——！我的弯弯大黄嘴最擅长采无花果和野果，还能稳稳接住空中抛来的果子！',
    particles: ['🎵', '🍇', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '挠奶白绒胸',
    expression: 'happy',
    bubble: '暖呼呼的吧～孵蛋时犀鸟妈妈会住进封好泥巴的树洞，全靠爸爸每天飞回来递鲜果！',
    particles: ['🧡', '✨', '🌿'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拍黑白大翼',
    expression: 'cozy',
    bubble: '呼呼——我的大翅膀展开能有一米半宽，飞过树冠时风声隔老远都能听见，先歇会儿～',
    particles: ['🪶', '💤', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '点小小鸟爪',
    expression: 'happy',
    bubble: '哒哒～别看我圆滚滚的，抓在高大乔木的树梢上可稳啦，点右边语音听我讲故事吧！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveHornbillHitZone(nx: number, ny: number): TigerHitZoneId {
  if ((nx < 0.34 && ny > 0.56 && ny <= 0.86) || (nx > 0.66 && ny > 0.56 && ny <= 0.82)) return 'tail';
  if (ny > 0.78) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.34 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const HORNBILL_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'hornbill',
  name: '双角犀鸟',
  bgColor: '#FDF0EA',
  callStatusLabel: '双角犀鸟鸣叫中',
  moodLabels: {
    idle: '头盔待机',
    happy: '眯眼微笑',
    roar: '雨林鸣叫',
    cozy: '树冠打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '鸣叫',
    cozy: '打盹',
  },
  assets: resolvePetAssets('hornbill'),
  defaultBubble: '摸摸双角头盔、点点大黄弯嘴、拍拍黑白大翼或点点小鸟爪试试～',
  modalDefaultBubble: '摸摸我的黄色双角头盔、点点大弯嘴，点右边语音我还会跟着开口哦！',
  reactions: HORNBILL_REACTIONS,
  resolveHitZone: resolveHornbillHitZone,
});

const BINTURONG_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸白边圆耳',
    expression: 'happy',
    bubble: '嘿嘿～别看我圆滚滚像小熊，我既不是熊也不是狐狸，而是灵猫家族里的大个子！',
    particles: ['💛', '✨', '🌿'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小黑鼻头',
    expression: 'roar',
    bubble: '呜呼——！闻一闻，我身上是不是飘着一股甜甜的黄油爆米花香味呀？',
    particles: ['🍿', '🎵', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '揉爆米花肚',
    expression: 'happy',
    bubble: '哈哈好痒～那种热腾腾的爆米花香味其实是我的气味名片，用来和雨林同伴打招呼！',
    particles: ['🍿', '🧡', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '逗卷枝大尾',
    expression: 'cozy',
    bubble: '这条粗粗的长尾巴能紧紧卷住高树枝，像自带了爬树安全绳，天亮我就抱着尾巴打盹～',
    particles: ['💤', '🌿', '✨'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '击攀树熊掌',
    expression: 'happy',
    bubble: '啪！击个掌～晚上我最爱在树冠里慢慢溜达，找香甜的无花果和野果吃！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveBinturongHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.64 && ny > 0.68 && ny <= 0.90) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.40 && ny <= 0.56) return 'snout';
  if (ny > 0.56) return 'belly';
  return 'head';
}

export const BINTURONG_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'binturong',
  name: '熊狸',
  bgColor: '#EBF5F2',
  callStatusLabel: '熊狸发声中',
  moodLabels: {
    idle: '软萌待机',
    happy: '摸耳眯笑',
    roar: '树梢轻唤',
    cozy: '卷尾打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '轻唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('binturong'),
  defaultBubble: '摸摸白边圆耳、点点小黑鼻头、揉揉爆米花肚或逗逗卷枝大尾试试～',
  modalDefaultBubble: '摸摸圆耳或逗逗卷枝大尾巴，点右边语音我还会跟着开口哦！',
  reactions: BINTURONG_REACTIONS,
  resolveHitZone: resolveBinturongHitZone,
});

const SHEEP_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸卷毛云顶',
    expression: 'happy',
    bubble: '嘿嘿软绵绵的吧～我记性可好啦，能记住几十张小伙伴和饲养员的脸呢！',
    particles: ['☁️', '💛', '✨'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点软软鼻头',
    expression: 'roar',
    bubble: '咩——！凑近看看我的眼睛，黑瞳孔是横着的小长条，低头啃青草也能看清四周！',
    particles: ['🎵', '🌿', '✨'],
    playCall: true,
    holdMs: 2600,
  },
  belly: {
    zone: 'belly',
    label: '揉暖绒羊毛',
    expression: 'happy',
    bubble: '好舒服呀～我这身卷卷羊毛又厚又蓬松，像不像一朵会吃草的牧场小白云？',
    particles: ['🤍', '☁️', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '捏小绒球尾',
    expression: 'cozy',
    bubble: '晒着暖暖的牧场太阳，吃饱香甜的三叶草和青草，最适合眯起眼睛打个小盹儿～',
    particles: ['💤', '🌼', '✨'],
    holdMs: 2500,
  },
  paw: {
    zone: 'paw',
    label: '点哒哒小蹄',
    expression: 'happy',
    bubble: '哒哒哒～和伙伴们一起在软萌牧场坡散步最开心啦，点右边语音听我讲更多秘密！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveSheepHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.65 && ny > 0.64 && ny <= 0.84) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.40 && nx < 0.60 && ny > 0.42 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const SHEEP_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'sheep',
  name: '绵羊',
  bgColor: '#FDF1EB',
  callStatusLabel: '绵羊咩咩叫',
  moodLabels: {
    idle: '云朵待机',
    happy: '摸毛眯笑',
    roar: '咩咩打招呼',
    cozy: '草坡打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '咩咩',
    cozy: '打盹',
  },
  assets: resolvePetAssets('sheep'),
  defaultBubble: '摸摸卷毛云顶、点点软软鼻头、揉揉暖绒羊毛或捏捏小绒球尾试试～',
  modalDefaultBubble: '摸摸卷毛云顶或点点小鼻头听我咩咩叫，点右边语音我还会跟着开口哦！',
  reactions: SHEEP_REACTIONS,
  resolveHitZone: resolveSheepHitZone,
});

const TOUCAN_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸乌黑小圆头',
    expression: 'happy',
    bubble: '嘿嘿～别看我顶着比脑袋还长的橘黄色大嘴，里面其实是蜂窝状空心骨架，轻巧极了！',
    particles: ['💛', '✨', '🍊'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点空心大橘嘴',
    expression: 'roar',
    bubble: '呱呱——！我的大橘嘴伸一伸就能摘到细树枝尖上的甜水果，天热时还能帮身体散热呢！',
    particles: ['🎵', '🍓', '✨'],
    playCall: true,
    holdMs: 2600,
  },
  belly: {
    zone: 'belly',
    label: '挠雪白小围兜',
    expression: 'happy',
    bubble: '嘻嘻好痒～乌黑羽毛配雪白小围兜，再加上亮眼大橘嘴，在雨林里一眼就能认出我！',
    particles: ['🤍', '🧡', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '拍圆润小黑翼',
    expression: 'cozy',
    bubble: '晚上睡觉的时候，我会把长长的大橘嘴折到背上盖住保暖，缩成一颗黑毛球打盹～',
    particles: ['💤', '🪶', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '点蓝灰小鸟爪',
    expression: 'happy',
    bubble: '哒哒～我的小爪两趾朝前、两趾朝后，稳稳抓紧树枝摇呀摇，点右边语音听我讲故事！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveToucanHitZone(nx: number, ny: number): TigerHitZoneId {
  if ((nx < 0.34 || nx > 0.66) && ny > 0.56 && ny <= 0.80) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.32 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const TOUCAN_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'toucan',
  name: '托哥巨嘴鸟',
  bgColor: '#FDF0EA',
  callStatusLabel: '托哥巨嘴鸟鸣叫中',
  moodLabels: {
    idle: '橘嘴待机',
    happy: '眯眼微笑',
    roar: '雨林轻唤',
    cozy: '折嘴打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '鸣叫',
    cozy: '打盹',
  },
  assets: resolvePetAssets('toucan'),
  defaultBubble: '摸摸乌黑小圆头、点点空心大橘嘴、挠挠雪白围兜或拍拍小黑翼试试～',
  modalDefaultBubble: '点点我的空心大橘嘴或摸摸小圆头，点右边语音我还会跟着开口哦！',
  reactions: TOUCAN_REACTIONS,
  resolveHitZone: resolveToucanHitZone,
});

const DONKEY_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸超长竖耳朵',
    expression: 'happy',
    bubble: '嘻嘻好痒呀～我这对大长耳朵像两把小雷达，既能听见远处动静，天热还能帮身体散热！',
    particles: ['💛', '✨', '👂'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点奶白软鼻头',
    expression: 'roar',
    bubble: '咿呀——！我个子小小的，眼睛周围还画着一圈白白的眼环，是不是软萌又好认？',
    particles: ['🎵', '🥕', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '揉暖灰小肚皮',
    expression: 'happy',
    bubble: '哈哈好舒服～啃完香甜的干草和脆胡萝卜，我最爱贴着牧场小伙伴一起晒太阳啦！',
    particles: ['🧡', '🌿', '✨'],
    holdMs: 2600,
  },
  tail: {
    zone: 'tail',
    label: '逗毛簇小尾巴',
    expression: 'cozy',
    bubble: '甩甩带毛簇的小尾巴赶走小飞虫，在暖融融的牧场草坡上眯起眼睛打个盹儿～',
    particles: ['💤', '🌼', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '点哒哒小黑蹄',
    expression: 'happy',
    bubble: '哒哒哒～我记路本领一流、步子走得可稳啦，点右边语音我还会跟着开口说话哦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveDonkeyHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.65 && ny > 0.72 && ny <= 0.88) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.39 && nx < 0.61 && ny > 0.45 && ny <= 0.60) return 'snout';
  if (ny > 0.60) return 'belly';
  return 'head';
}

export const DONKEY_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'donkey',
  name: '迷你驴',
  bgColor: '#FDF1EB',
  callStatusLabel: '迷你驴发声中',
  moodLabels: {
    idle: '竖耳待机',
    happy: '摸耳眯笑',
    roar: '牧场咿呀',
    cozy: '草坡打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '咿呀',
    cozy: '打盹',
  },
  assets: resolvePetAssets('donkey'),
  defaultBubble: '摸摸超长竖耳朵、点点奶白软鼻头、逗逗毛簇小尾巴或点点小黑蹄试试～',
  modalDefaultBubble: '摸摸我的大长耳朵或点点小鼻头，点右边语音我还会跟着开口哦！',
  reactions: DONKEY_REACTIONS,
  resolveHitZone: resolveDonkeyHitZone,
});

const PONY_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸瀑布长刘海',
    expression: 'happy',
    bubble: '嘿嘿好痒呀～我额头上这撮像小瀑布一样的厚厚长鬃毛，一甩头是不是帅气极了？',
    particles: ['✨', '💛', '🐴'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点奶白软鼻头',
    expression: 'roar',
    bubble: '嘶律律——！别看我只有小朋友那么高，按体型比例算，我可是马家族里的小大力士！',
    particles: ['🎵', '⭐', '✨'],
    playCall: true,
    holdMs: 2600,
  },
  belly: {
    zone: 'belly',
    label: '揉暖厚双层毛',
    expression: 'happy',
    bubble: '暖烘烘的吧～我老家在风大的苏格兰海岛，冬天会长出防风又防水的双层厚毛衣！',
    particles: ['🧡', '🌿', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '梳蓬松马尾巴',
    expression: 'cozy',
    bubble: '梳梳大尾巴真舒服呀～嚼完香喷喷的燕麦和嫩青草，在海风草坡上打个小盹儿～',
    particles: ['💤', '🌼', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '拍结实小短蹄',
    expression: 'happy',
    bubble: '哒哒哒～四条小短腿结实又有劲，跑起来稳当当的，点右边语音听我讲更多故事！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolvePonyHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.65 && ny > 0.70 && ny <= 0.88) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.39 && nx < 0.61 && ny > 0.44 && ny <= 0.59) return 'snout';
  if (ny > 0.59) return 'belly';
  return 'head';
}

export const PONY_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'pony',
  name: '设特兰矮马',
  bgColor: '#FDF1EB',
  callStatusLabel: '设特兰矮马嘶鸣中',
  moodLabels: {
    idle: '甩鬃待机',
    happy: '摸头眯笑',
    roar: '牧场嘶鸣',
    cozy: '草坡打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '嘶鸣',
    cozy: '打盹',
  },
  assets: resolvePetAssets('pony'),
  defaultBubble: '摸摸瀑布长刘海、点点奶白软鼻头、梳梳蓬松马尾巴或拍拍小短蹄试试～',
  modalDefaultBubble: '摸摸我的瀑布长鬃毛或点点小鼻头，点右边语音我还会跟着开口哦！',
  reactions: PONY_REACTIONS,
  resolveHitZone: resolvePonyHitZone,
});

const PIG_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸花斑小垂耳',
    expression: 'happy',
    bubble: '嘻嘻好痒呀～别看我圆滚滚的，其实我超聪明，能记住小伙伴的声音和自己的小名字！',
    particles: ['💛', '✨', '🐷'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点粉嫩圆鼻盘',
    expression: 'roar',
    bubble: '哼哧哼哧——！我的大圆软鼻子嗅觉超灵，走哪儿都要拱一拱找藏在土里的香甜红薯！',
    particles: ['🎵', '🍠', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '揉圆滚小肚皮',
    expression: 'happy',
    bubble: '哈哈好舒服～其实小猪一点也不邋遢，我最爱干净啦，睡觉和上厕所分得清清楚楚！',
    particles: ['🌸', '🧡', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拉弹簧卷尾巴',
    expression: 'cozy',
    bubble: '轻轻摇摇小卷尾巴，吃饱青菜和甜瓜果，在树荫草地上舒舒服服打个小盹儿～',
    particles: ['💤', '🌼', '✨'],
    holdMs: 2600,
  },
  paw: {
    zone: 'paw',
    label: '点哒哒小黑蹄',
    expression: 'happy',
    bubble: '哒哒～我还会听懂饲养员的小口令呢，点右边语音按钮我还会跟着开口说话哦！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolvePigHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.66 && ny > 0.65 && ny <= 0.84) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.39 && nx < 0.61 && ny > 0.42 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const PIG_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'pig',
  name: '小香猪',
  bgColor: '#FDF1EB',
  callStatusLabel: '小香猪哼哧中',
  moodLabels: {
    idle: '软萌待机',
    happy: '摸耳眯笑',
    roar: '哼哧撒娇',
    cozy: '树荫打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '哼哧',
    cozy: '打盹',
  },
  assets: resolvePetAssets('pig'),
  defaultBubble: '摸摸花斑小垂耳、点点粉嫩圆鼻盘、拉拉弹簧卷尾巴或点点小黑蹄试试～',
  modalDefaultBubble: '点点我的粉嫩圆鼻盘或拉拉卷尾巴，点右边语音我还会跟着开口哦！',
  reactions: PIG_REACTIONS,
  resolveHitZone: resolvePigHitZone,
});

const WALLABY_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸深尖大竖耳',
    expression: 'happy',
    bubble: '嘻嘻好痒呀～我是红大袋鼠的迷你娇小版，在密密的红土灌木丛里拐弯比大袋鼠还灵活！',
    particles: ['✨', '💛', '🌿'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点小棕软鼻头',
    expression: 'roar',
    bubble: '噗嗤——！早晨和黄昏是我最爱蹦出来找嫩青草和甜甜树叶吃的时候啦！',
    particles: ['🎵', '🌿', '✨'],
    playCall: true,
    holdMs: 2500,
  },
  belly: {
    zone: 'belly',
    label: '摸暖暖育儿袋',
    expression: 'happy',
    bubble: '暖呼呼的吧～沙袋鼠妈妈肚皮上也有育儿袋，刚出生的小宝宝要在里面喝奶长大哦！',
    particles: ['🧡', '⭐', '✨'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拍平衡大尾巴',
    expression: 'cozy',
    bubble: '蹦累了就把粗粗的长尾巴往地上一撑当小板凳，靠着尾巴晒太阳打个小盹最舒服啦～',
    particles: ['💤', '🌼', '✨'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '点弹簧大后脚',
    expression: 'happy',
    bubble: '蹦、蹦、蹦！两条大后脚像装了轻巧小弹簧，点右边语音听我讲更多红土原秘密！',
    particles: ['🐾', '⚡', '💛'],
    holdMs: 2600,
  },
};

function resolveWallabyHitZone(nx: number, ny: number): TigerHitZoneId {
  if (nx > 0.65 && ny > 0.64 && ny <= 0.86) return 'tail';
  if (ny > 0.76) return 'paw';
  if (nx > 0.39 && nx < 0.61 && ny > 0.43 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const WALLABY_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'wallaby',
  name: '沙袋鼠',
  bgColor: '#FDF3E5',
  callStatusLabel: '沙袋鼠发声中',
  moodLabels: {
    idle: '竖耳待机',
    happy: '摸耳眯笑',
    roar: '红土轻唤',
    cozy: '撑尾打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '轻唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('wallaby'),
  defaultBubble: '摸摸深尖大竖耳、点点小棕鼻头、摸摸暖暖育儿袋或拍拍平衡大尾巴试试～',
  modalDefaultBubble: '摸摸我的育儿袋或拍拍平衡大尾巴，点右边语音我还会跟着开口哦！',
  reactions: WALLABY_REACTIONS,
  resolveHitZone: resolveWallabyHitZone,
});

const WOMBAT_REACTIONS: Readonly<Record<TigerHitZoneId, TigerReaction>> = {
  head: {
    zone: 'head',
    label: '摸憨憨小圆耳',
    expression: 'happy',
    bubble: '嘿嘿～别看我圆滚滚像只憨憨小棕熊，其实我跟袋鼠和考拉才是住在澳洲的近亲呢！',
    particles: ['💛', '✨', '🌿'],
    holdMs: 2600,
  },
  snout: {
    zone: 'snout',
    label: '点巧克力扁鼻',
    expression: 'roar',
    bubble: '呼哧呼哧——！我是全世界唯一会拉出正方体小方块便便的动物，叠在石头上不会滚下来！',
    particles: ['🎵', '🧊', '✨'],
    playCall: true,
    holdMs: 2700,
  },
  belly: {
    zone: 'belly',
    label: '揉朝后育儿袋',
    expression: 'happy',
    bubble: '猜猜为什么我的育儿袋是朝屁股方向开口的？这样拼命挖洞时才不会把泥沙扬进袋里！',
    particles: ['🧡', '✨', '🌟'],
    holdMs: 2700,
  },
  tail: {
    zone: 'tail',
    label: '拍结实圆屁股',
    expression: 'cozy',
    bubble: '我厚实的软骨圆屁股可硬啦，遇到坏家伙就往洞口一堵，白天缩在凉快地道里打盹～',
    particles: ['💤', '🛡️', '✨'],
    holdMs: 2700,
  },
  paw: {
    zone: 'paw',
    label: '击挖洞小短爪',
    expression: 'happy',
    bubble: '啪！击个掌～我的短腿和结实小爪子像自带挖掘机，能挖出好几十米长的地下大房子！',
    particles: ['🐾', '✨', '💛'],
    holdMs: 2600,
  },
};

function resolveWombatHitZone(nx: number, ny: number): TigerHitZoneId {
  if ((nx < 0.32 || nx > 0.68) && ny > 0.58 && ny <= 0.84) return 'tail';
  if (ny > 0.74) return 'paw';
  if (nx > 0.38 && nx < 0.62 && ny > 0.42 && ny <= 0.58) return 'snout';
  if (ny > 0.58) return 'belly';
  return 'head';
}

export const WOMBAT_PET_SPEC: InteractivePetSpec = Object.freeze({
  animalId: 'wombat',
  name: '袋熊',
  bgColor: '#FDF3E5',
  callStatusLabel: '袋熊发声中',
  moodLabels: {
    idle: '憨萌待机',
    happy: '摸耳眯笑',
    roar: '地道轻唤',
    cozy: '洞穴打盹',
  },
  shortMoodLabels: {
    idle: '乖巧',
    happy: '眯笑',
    roar: '轻唤',
    cozy: '打盹',
  },
  assets: resolvePetAssets('wombat'),
  defaultBubble: '摸摸憨憨小圆耳、点点巧克力扁鼻、拍拍结实圆屁股或击击挖洞小短爪试试～',
  modalDefaultBubble: '点点我的巧克力扁鼻或拍拍圆屁股听秘密，点右边语音我还会跟着开口哦！',
  reactions: WOMBAT_REACTIONS,
  resolveHitZone: resolveWombatHitZone,
});

/**
 * 全站 2.5D 互动萌宠注册表（按 animalId 归一化索引）。
 * 后续每补齐一只动物的四态图 + 深度图，只需在此注册一条即可在详情卡与卡片徽标自动生效。
 */
const INTERACTIVE_PET_REGISTRY: ReadonlyMap<string, InteractivePetSpec> = new Map([
  [normalizeAssetKey(TIGER_PET_SPEC.animalId), TIGER_PET_SPEC],
  [normalizeAssetKey(PANDA_PET_SPEC.animalId), PANDA_PET_SPEC],
  [normalizeAssetKey(GIRAFFE_PET_SPEC.animalId), GIRAFFE_PET_SPEC],
  [normalizeAssetKey(CAPYBARA_PET_SPEC.animalId), CAPYBARA_PET_SPEC],
  [normalizeAssetKey(PEACOCK_PET_SPEC.animalId), PEACOCK_PET_SPEC],
  [normalizeAssetKey(ELEPHANT_PET_SPEC.animalId), ELEPHANT_PET_SPEC],
  [normalizeAssetKey(KOALA_PET_SPEC.animalId), KOALA_PET_SPEC],
  [normalizeAssetKey(GOLDENMONKEY_PET_SPEC.animalId), GOLDENMONKEY_PET_SPEC],
  [normalizeAssetKey(CRANE_PET_SPEC.animalId), CRANE_PET_SPEC],
  [normalizeAssetKey(EAGLE_PET_SPEC.animalId), EAGLE_PET_SPEC],
  [normalizeAssetKey(BLACKBEAR_PET_SPEC.animalId), BLACKBEAR_PET_SPEC],
  [normalizeAssetKey(MACAW_PET_SPEC.animalId), MACAW_PET_SPEC],
  [normalizeAssetKey(REDPANDA_PET_SPEC.animalId), REDPANDA_PET_SPEC],
  [normalizeAssetKey(GOLDENPHEASANT_PET_SPEC.animalId), GOLDENPHEASANT_PET_SPEC],
  [normalizeAssetKey(TAKIN_PET_SPEC.animalId), TAKIN_PET_SPEC],
  [normalizeAssetKey(SNOWLEOPARD_PET_SPEC.animalId), SNOWLEOPARD_PET_SPEC],
  [normalizeAssetKey(CLOUDEDLEOPARD_PET_SPEC.animalId), CLOUDEDLEOPARD_PET_SPEC],
  [normalizeAssetKey(BROWNBEAR_PET_SPEC.animalId), BROWNBEAR_PET_SPEC],
  [normalizeAssetKey(JAGUAR_PET_SPEC.animalId), JAGUAR_PET_SPEC],
  [normalizeAssetKey(ARCTICFOX_PET_SPEC.animalId), ARCTICFOX_PET_SPEC],
  [normalizeAssetKey(FENNECFOX_PET_SPEC.animalId), FENNECFOX_PET_SPEC],
  [normalizeAssetKey(PORCUPINE_PET_SPEC.animalId), PORCUPINE_PET_SPEC],
  [normalizeAssetKey(MANDRILL_PET_SPEC.animalId), MANDRILL_PET_SPEC],
  [normalizeAssetKey(BABOON_PET_SPEC.animalId), BABOON_PET_SPEC],
  [normalizeAssetKey(SPIDERMONKEY_PET_SPEC.animalId), SPIDERMONKEY_PET_SPEC],
  [normalizeAssetKey(HORNBILL_PET_SPEC.animalId), HORNBILL_PET_SPEC],
  [normalizeAssetKey(BINTURONG_PET_SPEC.animalId), BINTURONG_PET_SPEC],
  [normalizeAssetKey(SHEEP_PET_SPEC.animalId), SHEEP_PET_SPEC],
  [normalizeAssetKey(TOUCAN_PET_SPEC.animalId), TOUCAN_PET_SPEC],
  [normalizeAssetKey(DONKEY_PET_SPEC.animalId), DONKEY_PET_SPEC],
  [normalizeAssetKey(PONY_PET_SPEC.animalId), PONY_PET_SPEC],
  [normalizeAssetKey(PIG_PET_SPEC.animalId), PIG_PET_SPEC],
  [normalizeAssetKey(WALLABY_PET_SPEC.animalId), WALLABY_PET_SPEC],
  [normalizeAssetKey(WOMBAT_PET_SPEC.animalId), WOMBAT_PET_SPEC],
]);

export const INTERACTIVE_PETS: readonly InteractivePetSpec[] = Object.freeze([
  ...INTERACTIVE_PET_REGISTRY.values(),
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
