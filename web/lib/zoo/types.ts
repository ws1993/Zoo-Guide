/**
 * Lucky动物园领域模型类型。
 *
 * 内容源：本项目数据最初由 design-demos/lucky-data.js（三套设计方向共用的
 * 原型数据层）迁移而来，可经 `npm run gen:data` 重新生成。
 */

/** 动物纲，用于卡片筛选胶囊与图鉴统计。 */
export type AnimalClass = '哺乳纲' | '鸟纲' | '爬行纲' | '两栖纲';

/** 食性。 */
export type DietType = '草食' | '肉食' | '杂食';

/** 作息。 */
export type ActivityType = '昼行' | '夜行' | '晨昏';

/** 卡片底纹主题键，与 styles/cards.css 中的 .motif-* 一致。 */
export type MotifPattern =
  | 'bamboo'
  | 'stripe'
  | 'spot'
  | 'feather'
  | 'wave'
  | 'scale'
  | 'mane'
  | 'ring'
  | 'paw'
  | 'leaf'
  | 'zebra';

/** 大自然地貌群落：高地 / 林冠 / 原野 / 水世界。 */
export interface Cluster {
  readonly id: string;
  readonly name: string;
  readonly desc: string;
  /** 图例与胶囊主色。 */
  readonly color: string;
  /** 柔和底色。 */
  readonly soft: string;
  /** 该群落下的生态区 id。 */
  readonly zones: readonly string[];
}

/** 生态区（展区），带地图坐标。 */
export interface Zone {
  readonly id: string;
  readonly name: string;
  readonly cluster: string;
  readonly zoneNo: number;
  readonly landmark: string;
  /** 地图坐标系（viewBox 1000×690）中的圆徽圆心。 */
  readonly x: number;
  readonly y: number;
  /** 生态领地圈半径。 */
  readonly r: number;
  readonly accent: string;
  readonly tint: string;
  readonly weather: string;
  /** 该区可听到的自然声描述（文案，非音频）。 */
  readonly sound: string;
  readonly slogan: string;
  readonly desc: string;
  readonly tip: string;
  /** 地图圆徽封面所用的动物 id。 */
  readonly coverId: string;
}

/** 物种基础档案（不含派生字段）。 */
export interface AnimalBase {
  readonly id: string;
  readonly name: string;
  readonly en: string;
  /** 所属生态区 id。 */
  readonly zone: string;
  readonly cls: AnimalClass;
  readonly order: string;
  readonly family: string;
  readonly habitat: string;
  /** 保护等级文案。 */
  readonly status: string;
  readonly dietType: DietType;
  readonly food: string;
  readonly active: ActivityType;
  /** 代表体长/身高（cm），用于与 6 岁小朋友对比。 */
  readonly heightCm: number;
  readonly sizeLabel: string;
  readonly pattern: MotifPattern;
  /** 三色取色板，用于卡片底纹与印章。 */
  readonly palette: readonly [string, string, string];
  readonly traits: readonly string[];
  readonly tag: string;
  readonly intro: string;
  readonly fact: string;
  readonly luckyTip: string;
}

/** 内容记录：物种基础档案 + 所属生态区名称（内容层自带，便于文案阅读）。 */
export type AnimalRecord = AnimalBase & { readonly zoneName: string };

/** 物种保护印章层级（卡片票面朱砂/赭石/素印用）。 */
export type StatusTier = 'lvl-1' | 'lvl-2' | 'lvl-other';

/** 物种 + 构建期派生字段（区名、插图与叫声资源）。 */
export interface Animal extends AnimalBase {
  readonly zoneName: string;
  /** 票根竖排短名（2~3 字），由展区名派生。 */
  readonly zoneShortName: string;
  readonly clusterId: string;
  readonly zoneAccent: string;
  /** 展区柔和底色，用于票根纸染与食谱签。 */
  readonly zoneTint: string;
  /** 两位博物标本编号（01~68）。 */
  readonly specimenNo: string;
  /** 保护等级印章样式档位。 */
  readonly statusTier: StatusTier;
  /** 与物种中文名逐字一一对应的带声调汉语拼音（用于详情页 <ruby> 注音）。 */
  readonly namePinyin: readonly string[];
  /** 是否有真实博物插图。 */
  readonly hasArt: boolean;
  /** 插图 URL（有则为真实资源，无则为占位印章，不请求网络）。 */
  readonly artUrl: string | null;
  /**
   * 258px 预览图 URL（构建期由 scripts/gen-thumbs.mjs 生成，全站唯一一档）。
   * 卡片、图鉴、详情弹卡等所有展示位都用它避免解码整张原图；原始大图只在「查看原图」时按需请求。
   * 缺失时回退 artUrl。
   */
  readonly thumbUrl: string | null;
  /** 叫声资源 URL；缺失时为 null（按钮进入「待补充」降级态）。 */
  readonly callUrl: string | null;
  /** 预生成的拟人中英名称朗读音频 URL；缺失时自动回退浏览器 Web Speech。 */
  readonly nameAudioUrl: string | null;
  /** 预生成的拟人小朋友介绍音频 URL（按语气风格索引）；缺失时自动回退浏览器 Web Speech。 */
  readonly kidAudioUrls: Readonly<Partial<Record<'curious' | 'scout', string>>>;
}

/** 身高对比计算结果。 */
export interface HeightComparison {
  readonly kidPct: number;
  readonly aniPct: number;
  readonly label: string;
  readonly summary: string;
}