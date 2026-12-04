/* eslint-disable */
/**
 * 自动生成文件，请勿手工编辑。
 * 由 scripts/sync-assets.mjs 扫描 public/assets 生成（npm run sync:assets，构建前自动执行）。
 *
 * 新增资源无需改代码：把文件按 <animalId>.jpg / <animalId>.mp3 / lucky-guide.jpg / badge-<zoneId>.jpg 放进对应目录即可。
 */

/** 有博物插图的物种（键为文件名主干，匹配时忽略大小写与分隔符）。 */
export const ANIMAL_ART: Readonly<Record<string, string>> = {
  "alligator": "/assets/animals/alligator.jpg",
  "badger": "/assets/animals/badger.jpg",
  "blackbear": "/assets/animals/blackbear.jpg",
  "chameleon": "/assets/animals/chameleon.jpg",
  "chimp": "/assets/animals/chimp.jpg",
  "cockatoo": "/assets/animals/cockatoo.jpg",
  "dhole": "/assets/animals/dhole.jpg",
  "elephant": "/assets/animals/elephant.jpg",
  "emu": "/assets/animals/emu.jpg",
  "fox": "/assets/animals/fox.jpg",
  "gibbon": "/assets/animals/gibbon.jpg",
  "giraffe": "/assets/animals/giraffe.jpg",
  "goldenmonkey": "/assets/animals/goldenmonkey.jpg",
  "goldenpheasant": "/assets/animals/goldenpheasant.jpg",
  "hippo": "/assets/animals/hippo.jpg",
  "kangaroo": "/assets/animals/kangaroo.jpg",
  "kingsnake": "/assets/animals/kingsnake.jpg",
  "koala": "/assets/animals/koala.jpg",
  "lemur": "/assets/animals/lemur.jpg",
  "leopard": "/assets/animals/leopard.jpg",
  "lion": "/assets/animals/lion.jpg",
  "lynx": "/assets/animals/lynx.jpg",
  "macaque": "/assets/animals/macaque.jpg",
  "meerkat": "/assets/animals/meerkat.jpg",
  "orangutan": "/assets/animals/orangutan.jpg",
  "ostrich": "/assets/animals/ostrich.jpg",
  "panda": "/assets/animals/panda.jpg",
  "python": "/assets/animals/python.jpg",
  "raccoondog": "/assets/animals/raccoondog.jpg",
  "red_panda": "/assets/animals/red_panda.jpg",
  "rhino": "/assets/animals/rhino.jpg",
  "sloth": "/assets/animals/sloth.jpg",
  "southtiger": "/assets/animals/southtiger.jpg",
  "squirrelmonkey": "/assets/animals/squirrelmonkey.jpg",
  "tiger": "/assets/animals/tiger.jpg",
  "tortoise": "/assets/animals/tortoise.jpg",
  "treefrog": "/assets/animals/treefrog.jpg",
  "wolf": "/assets/animals/wolf.jpg",
  "zebra": "/assets/animals/zebra.jpg"
};

/** 有叫声录音的物种（键同上）。 */
export const ANIMAL_CALLS: Readonly<Record<string, string>> = {
  "badger": "/assets/sounds/badger.mp3",
  "chimp": "/assets/sounds/chimp.mp3",
  "crane": "/assets/sounds/crane.mp3",
  "dhole": "/assets/sounds/dhole.mp3",
  "elephant": "/assets/sounds/elephant.mp3",
  "emu": "/assets/sounds/emu.mp3",
  "flamingo": "/assets/sounds/flamingo.mp3",
  "fox": "/assets/sounds/fox.mp3",
  "gibbon": "/assets/sounds/gibbon.mp3",
  "giraffe": "/assets/sounds/giraffe.mp3",
  "hippo": "/assets/sounds/hippo.mp3",
  "kingsnake": "/assets/sounds/kingsnake.mp3",
  "lynx": "/assets/sounds/lynx.mp3",
  "macaque": "/assets/sounds/macaque.mp3",
  "orangutan": "/assets/sounds/orangutan.mp3",
  "owl": "/assets/sounds/owl.mp3",
  "panda": "/assets/sounds/panda.mp3",
  "peacock": "/assets/sounds/peacock.mp3",
  "southtiger": "/assets/sounds/southtiger.mp3",
  "swan": "/assets/sounds/swan.mp3",
  "tiger": "/assets/sounds/tiger.mp3",
  "wolf": "/assets/sounds/wolf.mp3"
};

/** 萌宠导览形象（lucky-guide）与展区 3D 徽章（badge-<zoneId>）。 */
export const MASCOT_ASSETS: Readonly<Record<string, string>> = {
  "badge-austral": "/assets/mascot/badge-austral.jpg",
  "badge-beast": "/assets/mascot/badge-beast.jpg",
  "badge-birds": "/assets/mascot/badge-birds.jpg",
  "badge-farm": "/assets/mascot/badge-farm.jpg",
  "badge-koala": "/assets/mascot/badge-koala.jpg",
  "badge-lake": "/assets/mascot/badge-lake.jpg",
  "badge-panda": "/assets/mascot/badge-panda.jpg",
  "badge-primate": "/assets/mascot/badge-primate.jpg",
  "badge-reptile": "/assets/mascot/badge-reptile.jpg",
  "badge-wolf": "/assets/mascot/badge-wolf.jpg",
  "lucky-guide": "/assets/mascot/lucky-guide.jpg"
};

/** 资源统计，用于构建日志与测试断言。 */
export const ASSET_STATS = {
  art: 39,
  calls: 22,
  mascot: 11,
} as const;
