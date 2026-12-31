import {
  ANIMAL_ART,
  ANIMAL_ART_THUMBS,
  ANIMAL_CALLS,
  ANIMAL_TTS,
  ASSET_STATS,
  MASCOT_ASSETS,
  MASCOT_THUMBS,
} from './assets.generated';
import { ANIMALS as ANIMAL_RECORDS, CLUSTERS, ZONES } from './data';
import type { Animal, Cluster, HeightComparison, StatusTier, Zone } from './types';

/**
 * 领域模型层：把静态内容（data.ts）与资产清单（assets.generated.ts）组合成
 * 页面直接可用的只读视图模型。所有派生在此集中，组件内不再做数据推断。
 */

/** 资产文件名归一化：忽略大小写与分隔符（red_panda.jpg ↔ id=redpanda）。 */
export function normalizeAssetKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function indexAssets(map: Readonly<Record<string, string>>): ReadonlyMap<string, string> {
  const index = new Map<string, string>();
  for (const [key, url] of Object.entries(map)) index.set(normalizeAssetKey(key), url);
  return index;
}

const ART_INDEX = indexAssets(ANIMAL_ART);
const ART_THUMB_INDEX = indexAssets(ANIMAL_ART_THUMBS);
const CALL_INDEX = indexAssets(ANIMAL_CALLS);
const MASCOT_INDEX = indexAssets(MASCOT_ASSETS);
const MASCOT_THUMB_INDEX = indexAssets(MASCOT_THUMBS);
const TTS_NAME_INDEX = indexAssets(ANIMAL_TTS.name);
const TTS_KID_INDEX = {
  curious: indexAssets(ANIMAL_TTS.curious),
  scout: indexAssets(ANIMAL_TTS.scout),
} as const;

/** Lucky 全园 3D 软陶导览萌宠静态图（放入 public/assets/mascot/lucky-guide.* 后自动生效）。 */
export const LUCKY_MASCOT_URL: string | null = MASCOT_INDEX.get('luckyguide') ?? null;

/** 同上的 258px 预览图：萌宠浮窗（76px）等展示位使用，缺图时调用方回退原图。 */
export const LUCKY_MASCOT_THUMB_URL: string | null = MASCOT_THUMB_INDEX.get('luckyguide') ?? null;

/** 生态区 3D 软萌微缩徽章（放入 public/assets/mascot/badge-<zoneId>.* 后自动生效）。 */
export function zoneBadgeUrl(zoneId: string): string | null {
  return MASCOT_INDEX.get(normalizeAssetKey(`badge-${zoneId}`)) ?? null;
}

/** 展区徽章的 258px 预览图（地图圆徽 58px、检视页 92px 等展示位使用）；缺图时回退原图。 */
export function zoneBadgeThumbUrl(zoneId: string): string | null {
  return MASCOT_THUMB_INDEX.get(normalizeAssetKey(`badge-${zoneId}`)) ?? null;
}

export const ZONE_BY_ID: Readonly<Record<string, Zone>> = Object.freeze(
  Object.fromEntries(ZONES.map((zone) => [zone.id, zone])),
);

export const CLUSTER_BY_ID: Readonly<Record<string, Cluster>> = Object.freeze(
  Object.fromEntries(CLUSTERS.map((cluster) => [cluster.id, cluster])),
);

const ZONE_SHORT_NAMES: Readonly<Record<string, string>> = Object.freeze({
  panda: '竹谷',
  beast: '虎豹岭',
  wolf: '狼谷',
  birds: '天空林',
  koala: '考拉屋',
  primate: '树冠桥',
  farm: '牧场坡',
  austral: '跳跳原',
  savanna: '大草原',
  wetland: '湿地湾',
  lake: '天鹅湖',
  reptile: '两爬馆',
});

/** 83 个物种中文名的逐字带声调汉语拼音（人工审校多音字与生僻字，如 貉 hé、小爪 zhǎo、高冠 guān）。 */
const ANIMAL_NAME_PINYIN: Readonly<Record<string, readonly string[]>> = Object.freeze({
  panda: ['dà', 'xióng', 'māo'],
  redpanda: ['xiǎo', 'xióng', 'māo'],
  goldenpheasant: ['hóng', 'fù', 'jǐn', 'jī'],
  southtiger: ['huá', 'nán', 'hǔ'],
  tiger: ['dōng', 'běi', 'hǔ'],
  leopard: ['jīn', 'qián', 'bào'],
  lynx: ['shē', 'lì'],
  blackbear: ['yà', 'zhōu', 'hēi', 'xióng'],
  wolf: ['huī', 'láng'],
  fox: ['chì', 'hú'],
  raccoondog: ['hé'],
  dhole: ['chái'],
  badger: ['gǒu', 'huān'],
  crane: ['dān', 'dǐng', 'hè'],
  peacock: ['lán', 'kǒng', 'què'],
  macaw: ['jīn', 'gāng', 'yīng', 'wǔ'],
  owl: ['diāo', 'xiāo'],
  flamingo: ['huǒ', 'liè', 'niǎo'],
  eagle: ['jīn', 'diāo'],
  koala: ['kǎo', 'lā'],
  sloth: ['èr', 'zhǐ', 'shù', 'lǎn'],
  goldenmonkey: ['chuān', 'jīn', 'sī', 'hóu'],
  macaque: ['mí', 'hóu'],
  chimp: ['hēi', 'xīng', 'xing'],
  orangutan: ['hóng', 'máo', 'xīng', 'xing'],
  gibbon: ['cháng', 'bì', 'yuán'],
  lemur: ['huán', 'wěi', 'hú', 'hóu'],
  squirrelmonkey: ['sōng', 'shǔ', 'hóu'],
  alpaca: ['yáng', 'tuó'],
  sikadeer: ['méi', 'huā', 'lù'],
  mildeer: ['mí', 'lù'],
  rabbit: ['chuí', 'ěr', 'tù'],
  goat: ['xiǎo', 'shān', 'yáng'],
  guineapig: ['tún', 'shǔ'],
  squirrel: ['hóng', 'sōng', 'shǔ'],
  hedgehog: ['cì', 'wei'],
  kangaroo: ['hóng', 'dà', 'dài', 'shǔ'],
  emu: ['ér', 'miáo'],
  cockatoo: ['kuí', 'huā', 'fèng', 'tóu', 'yīng', 'wǔ'],
  lion: ['fēi', 'zhōu', 'shī'],
  zebra: ['bān', 'mǎ'],
  giraffe: ['cháng', 'jǐng', 'lù'],
  elephant: ['yà', 'zhōu', 'xiàng'],
  hippo: ['hé', 'mǎ'],
  rhino: ['bái', 'xī'],
  ostrich: ['fēi', 'zhōu', 'tuó', 'niǎo'],
  meerkat: ['xì', 'wěi', 'měng'],
  camel: ['shuāng', 'fēng', 'luò', 'tuo'],
  otter: ['yà', 'zhōu', 'xiǎo', 'zhǎo', 'shuǐ', 'tǎ'],
  seal: ['bān', 'hǎi', 'bào'],
  crocmonitor: ['zé', 'jù', 'xī'],
  penguin: ['bān', 'zuǐ', 'huán', 'qǐ', 'é'],
  capybara: ['shuǐ', 'tún'],
  swan: ['yóu', 'bí', 'tiān', 'é'],
  mandarinduck: ['yuān', 'yang'],
  pelican: ['bái', 'tí', 'hú'],
  blackswan: ['hēi', 'tiān', 'é'],
  alligator: ['yáng', 'zǐ', 'è'],
  python: ['miǎn', 'diàn', 'mǎng'],
  tortoise: ['yà', 'dá', 'bó', 'lā', 'xiàng', 'guī'],
  chameleon: ['gāo', 'guān', 'biàn', 'sè', 'lóng'],
  treefrog: ['hóng', 'yǎn', 'shù', 'wā'],
  kingsnake: ['yǎn', 'jìng', 'wáng', 'shé'],
  takin: ['líng', 'niú'],
  snowleopard: ['xuě', 'bào'],
  cloudedleopard: ['yún', 'bào'],
  brownbear: ['zōng', 'xióng'],
  jaguar: ['měi', 'zhōu', 'bào'],
  arcticfox: ['běi', 'jí', 'hú'],
  fennecfox: ['ěr', 'kuò', 'hú'],
  porcupine: ['háo', 'zhū'],
  mandrill: ['shān', 'xiāo'],
  baboon: ['ā', 'lā', 'bó', 'fèi', 'fèi'],
  spidermonkey: ['hēi', 'zhǎng', 'zhī', 'zhū', 'hóu'],
  hornbill: ['shuāng', 'jiǎo', 'xī', 'niǎo'],
  toucan: ['tuō', 'gē', 'jù', 'zuǐ', 'niǎo'],
  binturong: ['xióng', 'lí'],
  sheep: ['mián', 'yáng'],
  donkey: ['mí', 'nǐ', 'lǘ'],
  pony: ['shè', 'tè', 'lán', 'ǎi', 'mǎ'],
  pig: ['xiǎo', 'xiāng', 'zhū'],
  wallaby: ['shā', 'dài', 'shǔ'],
  wombat: ['dài', 'xióng'],
});

function deriveStatusTier(status: string): StatusTier {
  if (status.includes('一级') || status.includes('极危') || status.includes('濒危')) {
    return 'lvl-1';
  }
  if (status.includes('二级') || status.includes('易危')) {
    return 'lvl-2';
  }
  return 'lvl-other';
}

/** 物种视图模型：内容字段 + 派生字段 + 资源解析结果。 */
export const ANIMALS: readonly Animal[] = Object.freeze(
  ANIMAL_RECORDS.map((record, index) => {
    const zone = ZONE_BY_ID[record.zone];
    const key = normalizeAssetKey(record.id);
    const artUrl = ART_INDEX.get(key) ?? null;
    // 预览图在全站所有展示位使用（含详情卡）；缺失时由组件回退到原图，不影响可用性。
    const thumbUrl = ART_THUMB_INDEX.get(key) ?? null;
    const callUrl = CALL_INDEX.get(key) ?? null;
    const nameAudioUrl = TTS_NAME_INDEX.get(key) ?? null;
    const kidAudioUrls: Partial<Record<'curious' | 'scout', string>> = {};
    for (const tone of ['curious', 'scout'] as const) {
      const url = TTS_KID_INDEX[tone].get(key);
      if (url) kidAudioUrls[tone] = url;
    }
    return {
      ...record,
      zoneName: record.zoneName,
      zoneShortName: ZONE_SHORT_NAMES[record.zone] ?? record.zoneName.slice(-3),
      clusterId: zone?.cluster ?? 'highland',
      zoneAccent: zone?.accent ?? '#2D6A4F',
      zoneTint: zone?.tint ?? '#E6F3EA',
      specimenNo: String(index + 1).padStart(2, '0'),
      statusTier: deriveStatusTier(record.status),
      namePinyin: ANIMAL_NAME_PINYIN[record.id] ?? [],
      hasArt: artUrl !== null,
      artUrl,
      thumbUrl,
      callUrl,
      nameAudioUrl,
      kidAudioUrls: Object.freeze(kidAudioUrls),
    } satisfies Animal;
  }),
);

export const ANIMAL_BY_ID: Readonly<Record<string, Animal>> = Object.freeze(
  Object.fromEntries(ANIMALS.map((animal) => [animal.id, animal])),
);

export function getAnimal(id: string): Animal | undefined {
  return ANIMAL_BY_ID[id];
}

export function getZone(id: string): Zone | undefined {
  return ZONE_BY_ID[id];
}

export function animalsInZone(zoneId: string): readonly Animal[] {
  return ANIMALS.filter((animal) => animal.zone === zoneId);
}

export function animalsInCluster(clusterId: string): readonly Animal[] {
  return ANIMALS.filter((animal) => animal.clusterId === clusterId);
}

/** 生态区封面动物（地图圆徽用），缺失时回退该区第一位成员。 */
export function zoneCoverAnimal(zone: Zone): Animal | undefined {
  return getAnimal(zone.coverId) ?? animalsInZone(zone.id)[0];
}

/** 动物纲分组（用于筛选胶囊，顺序按数据出现顺序）。 */
export const CLASSES: readonly { readonly cls: string; readonly count: number }[] = Object.freeze(
  [...new Set(ANIMALS.map((animal) => animal.cls))].map((cls) => ({
    cls,
    count: ANIMALS.filter((animal) => animal.cls === cls).length,
  })),
);

/** 科分组（图鉴统计与后续"按科浏览"扩展点）。 */
export const FAMILIES: readonly {
  readonly family: string;
  readonly cls: string;
  readonly order: string;
  readonly count: number;
}[] = Object.freeze(
  [...new Set(ANIMALS.map((animal) => animal.family))].map((family) => {
    const members = ANIMALS.filter((animal) => animal.family === family);
    const first = members[0];
    return {
      family,
      cls: first?.cls ?? '',
      order: first?.order ?? '',
      count: members.length,
    };
  }),
);

/** 搜索：名称 / 英文名 / 展区 / 科 / 纲 / 食性 / 标签 / 栖息地。 */
export function matchesQuery(animal: Animal, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  return [
    animal.name,
    animal.en,
    animal.zoneName,
    animal.family,
    animal.order,
    animal.cls,
    animal.food,
    animal.dietType,
    animal.tag,
    animal.habitat,
    ...animal.traits,
  ]
    .join(' ')
    .toLowerCase()
    .includes(query);
}

const KID_HEIGHT_CM = 115;

/** 与 6 岁小朋友（115cm）的身高/体长对比。 */
export function heightCompare(animal: Animal): HeightComparison {
  const value = animal.heightCm || 100;
  const max = Math.max(KID_HEIGHT_CM, value);
  const kidPct = Math.max(16, Math.round((KID_HEIGHT_CM / max) * 100));
  const aniPct = Math.max(12, Math.round((value / max) * 100));

  let summary = '个头和 6 岁小朋友差不多';
  if (value >= 280) summary = `大约有 ${(value / KID_HEIGHT_CM).toFixed(1)} 个小朋友叠起来那么大！`;
  else if (value >= 145) summary = '比 6 岁小朋友高大不少';
  else if (value <= 50) summary = '娇小玲珑，可以轻松捧在怀里看';
  else if (value < 95) summary = '大约到小朋友的膝盖或腰部';

  return { kidPct, aniPct, label: animal.sizeLabel || `${value} cm`, summary };
}

/** 站点统计，用于顶栏/图鉴文案与构建自检。 */
export const STATS = Object.freeze({
  zones: ZONES.length,
  animals: ANIMALS.length,
  illustrated: ANIMALS.filter((animal) => animal.hasArt).length,
  families: FAMILIES.length,
  classes: CLASSES.length,
  /** 已配叫声的物种数（资源补齐后自动增长）。 */
  withCall: ANIMALS.filter((animal) => animal.callUrl !== null).length,
  artAssets: ASSET_STATS.art,
  callAssets: ASSET_STATS.calls,
  /** 已生成 258px 预览图的物种数（gen-thumbs 产出，缺图时展示位回退原图）。 */
  withThumb: ANIMALS.filter((animal) => animal.thumbUrl !== null).length,
  thumbAssets: ASSET_STATS.thumbs,
  mascotAssets: ASSET_STATS.mascot,
  /** 萌宠/展区徽章的 258px 预览图数量（地图圆徽、萌宠浮窗、检视页等展示位使用）。 */
  mascotThumbAssets: ASSET_STATS.mascotThumbs,
});

export { ASSET_STATS };

/** 内容层原始集合的再导出：组件按需直接使用，避免二次包装。 */
export { CLUSTERS, ZONES };