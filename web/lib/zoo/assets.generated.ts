/* eslint-disable */
/**
 * 自动生成文件，请勿手工编辑。
 * 由 scripts/sync-assets.mjs 扫描 public/assets 生成（npm run sync:assets，构建前自动执行）。
 *
 * 新增资源无需改代码：把文件按 <animalId>.jpg / <animalId>.mp3 放进对应目录即可。
 */

/** 有博物插图的物种（键为文件名主干，匹配时忽略大小写与分隔符）。 */
export const ANIMAL_ART: Readonly<Record<string, string>> = {
  "blackbear": "/assets/animals/blackbear.jpg",
  "dhole": "/assets/animals/dhole.jpg",
  "fox": "/assets/animals/fox.jpg",
  "goldenpheasant": "/assets/animals/goldenpheasant.jpg",
  "leopard": "/assets/animals/leopard.jpg",
  "lion": "/assets/animals/lion.jpg",
  "lynx": "/assets/animals/lynx.jpg",
  "panda": "/assets/animals/panda.jpg",
  "raccoondog": "/assets/animals/raccoondog.jpg",
  "red_panda": "/assets/animals/red_panda.jpg",
  "southtiger": "/assets/animals/southtiger.jpg",
  "wolf": "/assets/animals/wolf.jpg",
  "zebra": "/assets/animals/zebra.jpg"
};

/** 有叫声录音的物种（键同上）。 */
export const ANIMAL_CALLS: Readonly<Record<string, string>> = {};

/** 资源统计，用于构建日志与测试断言。 */
export const ASSET_STATS = { art: 13, calls: 0 } as const;
