/**
 * 资产清单同步：扫描 public/assets 下的插图与叫声文件，生成 lib/zoo/assets.generated.ts。
 *
 * 运维约定（"丢文件即生效"）：
 *   1) 插图放进 public/assets/animals/<animalId>.jpg
 *   2) 叫声放进 public/assets/sounds/<animalId>.mp3（也支持 .m4a/.ogg/.wav/.opus）
 *   3) 构建（prebuild）自动重扫；本地开发可 npm run sync:assets
 *
 * 文件名归一化规则：忽略大小写与 `_`/`-` 等分隔符，因此 red_panda.jpg 命中 id=redpanda。
 * 该步骤让"后续补叫声资源"完全无需改代码。
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, extname, basename } from 'node:path';
import { SUFFIX as THUMB_SUFFIX } from './lib/thumbs.mjs';

const root = resolve(import.meta.dirname, '..');
const PUBLIC = resolve(root, 'public');
const ART_DIR = resolve(PUBLIC, 'assets/animals');
const THUMB_DIR = resolve(ART_DIR, 'thumb');
const SOUND_DIR = resolve(PUBLIC, 'assets/sounds');
const MASCOT_DIR = resolve(PUBLIC, 'assets/mascot');
const MASCOT_THUMB_DIR = resolve(MASCOT_DIR, 'thumb');
const PETS_DIR = resolve(PUBLIC, 'assets/pets');
const PET_SLOTS = ['idle', 'happy', 'roar', 'cozy', 'depth'];
const CUSTOM_PETS_DIR = resolve(PETS_DIR, '_custom');
const TTS_DIR = resolve(PUBLIC, 'assets/tts');
const TTS_ROLES = ['name', 'curious', 'scout'];
const OUT = resolve(root, 'lib/zoo/assets.generated.ts');

const ART_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const SOUND_EXT = new Set(['.mp3', '.m4a', '.ogg', '.wav', '.opus', '.aac']);

/**
 * 内容指纹（sha256 前 8 位）作为缓存失效版本戳。
 *
 * 为什么不是「每次请求都带当前时间戳」：那样 URL 每刷新一次就变，浏览器与 CDN 缓存全部报废，
 * 首屏会把整本图鉴的插图与语音重下一遍，与「列表只下载 258px 预览图」的性能契约直接冲突。
 * 内容指纹只在文件真的被替换时才改变 URL——更新立刻生效，没动的资源照常命中缓存。
 */
function contentStamp(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8);
}

/** @returns {Record<string,string>} 文件名主干 → 站点相对 URL（带内容指纹版本戳） */
function scan(dir, allowed, urlPrefix) {
  if (!existsSync(dir)) return {};
  const out = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = extname(entry.name).toLowerCase();
    if (!allowed.has(ext)) continue;
    const key = basename(entry.name, extname(entry.name));
    // 版本戳 = 内容指纹：文件被替换后 URL 随之变化，浏览器不会继续用旧缓存里的同名文件。
    out[key] = `${urlPrefix}${encodeURIComponent(entry.name)}?v=${contentStamp(resolve(dir, entry.name))}`;
  }
  // 稳定排序，保证生成文件 diff 友好
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

const art = scan(ART_DIR, ART_EXT, '/assets/animals/');
// 缩略图由 scripts/gen-thumbs.mjs 生成（258px 宽 webp），这里只做清单登记。
const artThumbs = scan(THUMB_DIR, ART_EXT, '/assets/animals/thumb/');
// 萌宠/展区徽章同样有大图位（地图圆徽 58px、萌宠浮窗 76px、检视页 92px），统一用 258px 预览图。
const mascotThumbs = scan(MASCOT_THUMB_DIR, ART_EXT, '/assets/mascot/thumb/');
const calls = scan(SOUND_DIR, SOUND_EXT, '/assets/sounds/');
const mascot = scan(MASCOT_DIR, ART_EXT, '/assets/mascot/');

/** 扫描 public/assets/pets/<animalId>/ 下的四态表情图与深度图，自动附加内容指纹版本戳。 */
function scanPets(dir) {
  if (!existsSync(dir)) return {};
  const out = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const files = scan(resolve(dir, entry.name), ART_EXT, `/assets/pets/${encodeURIComponent(entry.name)}/`);
    const slots = {};
    for (const slot of PET_SLOTS) {
      if (files[slot]) slots[slot] = files[slot];
    }
    if (Object.keys(slots).length > 0) {
      out[entry.name] = slots;
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * 扫描 public/assets/pets/_custom/<petId>/ 下的自定义萌宠素材。
 * 要求五槽齐全（idle/happy/roar/cozy/depth）才登记，避免半成品被前端当完整形象加载。
 */
function scanCustomPets(dir) {
  if (!existsSync(dir)) return {};
  const out = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const files = scan(resolve(dir, entry.name), ART_EXT, `/assets/pets/_custom/${encodeURIComponent(entry.name)}/`);
    const slots = {};
    for (const slot of PET_SLOTS) {
      if (files[slot]) slots[slot] = files[slot];
    }
    if (Object.keys(slots).length === PET_SLOTS.length) {
      out[entry.name] = slots;
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

const pets = scanPets(PETS_DIR);

// 自定义萌宠单独命名空间：pets/_custom/<petId>/（两层目录，scanPets 只扫一层，天然不冲突）
const customPets = scanCustomPets(CUSTOM_PETS_DIR);
const customCount = Object.keys(customPets).length;
const petCount = Object.keys(pets).length;
const tts = Object.fromEntries(
  TTS_ROLES.map((role) => [role, scan(resolve(TTS_DIR, role), SOUND_EXT, `/assets/tts/${role}/`)]),
);
const ttsCount = Object.values(tts).reduce((sum, map) => sum + Object.keys(map).length, 0);
// 缩略图文件名带 -<规格> 后缀（规格唯一 owner 是 scripts/lib/thumbs.mjs 的 SUFFIX），
// 清单键去掉后缀后与原图清单严格对齐（便于按同一 id 查找）。
const byStem = (map) =>
  Object.fromEntries(
    Object.entries(map)
      .map(([key, url]) => [
        key.endsWith(THUMB_SUFFIX) ? key.slice(0, -THUMB_SUFFIX.length) : key,
        url,
      ])
      .sort(([a], [b]) => a.localeCompare(b)),
  );
const artThumbsByStem = byStem(artThumbs);
const mascotThumbsByStem = byStem(mascotThumbs);

const body = `/* eslint-disable */
/**
 * 自动生成文件，请勿手工编辑。
 * 由 scripts/sync-assets.mjs 扫描 public/assets 生成（npm run sync:assets，构建前自动执行）。
 *
 * 新增资源无需改代码：把文件按 <animalId>.jpg / <animalId>.mp3 / lucky-guide.jpg / badge-<zoneId>.jpg 放进对应目录即可。
 */

/** 有博物插图的物种（键为文件名主干，匹配时忽略大小写与分隔符）。 */
export const ANIMAL_ART: Readonly<Record<string, string>> = ${JSON.stringify(art, null, 2)};

/** 全站展示用 258px 预览图（由 scripts/gen-thumbs.mjs 生成，键与原图清单一致）。 */
export const ANIMAL_ART_THUMBS: Readonly<Record<string, string>> = ${JSON.stringify(artThumbsByStem, null, 2)};

/** 有叫声录音的物种（键同上）。 */
export const ANIMAL_CALLS: Readonly<Record<string, string>> = ${JSON.stringify(calls, null, 2)};

/** 萌宠导览形象（lucky-guide）与展区 3D 徽章（badge-<zoneId>）。 */
export const MASCOT_ASSETS: Readonly<Record<string, string>> = ${JSON.stringify(mascot, null, 2)};

/** 萌宠/展区徽章的 258px 预览图（地图圆徽、萌宠浮窗、徽章检视页等所有展示位使用，键与原图清单一致）。 */
export const MASCOT_THUMBS: Readonly<Record<string, string>> = ${JSON.stringify(mascotThumbsByStem, null, 2)};

/** 2.5D 互动萌宠资产（目录 public/assets/pets/<animalId>/，含内容指纹版本戳）。 */
export const ANIMAL_PETS: Readonly<Record<string, Readonly<Partial<Record<'idle' | 'happy' | 'roar' | 'cozy' | 'depth', string>>>>> = ${JSON.stringify(pets, null, 2)};

/**
 * 用户上传照片生成的自定义萌宠（目录 public/assets/pets/_custom/<petId>/，含内容指纹版本戳）。
 * 与 ANIMAL_PETS 刻意分离：后者必须是 data.ts 里的合法物种（见 tests/model.test.ts 契约），
 * 而自定义萌宠属于"用户私有形象"，没有也不该有物种条目。
 */
export const CUSTOM_PETS: Readonly<Record<string, Readonly<Partial<Record<'idle' | 'happy' | 'roar' | 'cozy' | 'depth', string>>>>> = ${JSON.stringify(customPets, null, 2)};

/** 预生成的拟人语音（小米 MiMo TTS），按角色分目录存放在 public/assets/tts/<role>/。 */
export const ANIMAL_TTS: Readonly<Record<'name' | 'curious' | 'scout', Readonly<Record<string, string>>>> = ${JSON.stringify(tts, null, 2)};

/** 资源统计，用于构建日志与测试断言。 */
export const ASSET_STATS = {
  art: ${Object.keys(art).length},
  calls: ${Object.keys(calls).length},
  mascot: ${Object.keys(mascot).length},
  pets: ${petCount},
  tts: ${ttsCount},
  thumbs: ${Object.keys(artThumbsByStem).length},
  mascotThumbs: ${Object.keys(mascotThumbsByStem).length},
} as const;
`;
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, body, 'utf8');

const artCount = Object.keys(art).length;
const callCount = Object.keys(calls).length;
const mascotCount = Object.keys(mascot).length;
const thumbCount = Object.keys(artThumbsByStem).length;
const mascotThumbCount = Object.keys(mascotThumbsByStem).length;
console.log(
  `✓ 资产清单 ${OUT}` +
  `\n  插图 ${artCount} 个 → ${ART_DIR}` +
  `\n  叫声 ${callCount} 个 → ${SOUND_DIR}` +
  `\n  缩略图 ${thumbCount} 个 → ${THUMB_DIR}` +
  `\n  萌宠/徽章 ${mascotCount} 个（缩略图 ${mascotThumbCount} 个）→ ${MASCOT_DIR}` +
  `\n  2.5D 互动萌宠 ${petCount} 套 → ${PETS_DIR}` +
  `\n  自定义萌宠 ${customCount} 只（用户照片生成）→ ${CUSTOM_PETS_DIR}` +
  `\n  拟人语音 ${ttsCount} 条 → ${TTS_DIR}` +
  (callCount === 0 ? '\n  提示：叫声目录为空，卡片显示「叫声待补充」降级态。' : ''),
);