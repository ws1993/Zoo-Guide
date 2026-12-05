/**
 * 缩略图共享逻辑：被 gen-thumbs.mjs（生成）与 check-thumbs.mjs（集成前检查）复用。
 *
 * 单一 owner 原则：目标目录、规格、文件名规则、幂等判据都只在这里定义一份，
 * 生成脚本与检查脚本读同一套常量，避免「生成按一个尺寸、检查按另一个尺寸」这种漂移。
 */
import { readdirSync, writeFileSync, mkdirSync, existsSync, statSync, readFileSync, rmSync } from 'node:fs';
import { resolve, extname, basename, join } from 'node:path';
import { createRequire } from 'node:module';

const root = resolve(import.meta.dirname, '..', '..');
export const PUBLIC = resolve(root, 'public');

/** 需要缩略图化的资源目录：动物插图与萌宠/展区徽章。 */
export const TARGETS = [
  { dir: resolve(PUBLIC, 'assets/animals'), label: '动物插图' },
  { dir: resolve(PUBLIC, 'assets/mascot'), label: '萌宠/徽章' },
];

export const SOURCE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
/**
 * 预览图目标宽度：全站唯一一档。
 * 覆盖卡片位 104px@2x（208）、详情卡 260px 展示位、地图圆徽 58px@3x、萌宠浮窗 76px@3x。
 * 详情卡与「查看原图」以外的所有位都用它，点开才请求原图（不做 208/258 两档并存）。
 */
export const THUMB_WIDTH = 258;
export const THUMB_QUALITY = 80;
export const SUFFIX = `-${THUMB_WIDTH}`;
export const MANIFEST_NAME = '.thumbs-manifest.json';

const require = createRequire(import.meta.url);

/** 按 Node 解析规则加载 sharp；缺失时给出可执行的修复指令后退出。 */
export function loadSharp() {
  try {
    return require('sharp');
  } catch {
    console.error(
      '✗ 缺少 sharp 依赖，无法生成/校验缩略图。请在 web 目录执行：npm install（sharp 已在 devDependencies 中声明）。',
    );
    process.exit(1);
  }
}

export const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

/** 列出某目录下的原图文件名（不含 thumb 子目录，因为只统计文件）。 */
export function listSources(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && SOURCE_EXT.has(extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

/**
 * 缩略图文件名与源文件主干保持一致（不做分隔符归一化），
 * 归一化匹配由 lib/zoo/model.ts 的 normalizeAssetKey 统一处理。
 */
export function thumbNameFor(fileName) {
  const stem = basename(fileName, extname(fileName));
  return `${stem}${SUFFIX}.webp`;
}

function readManifest(file) {
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

/** 源文件的当前指纹（判断缩略图是否过期）。 */
function fingerprint(srcPath, fileName) {
  const stat = statSync(srcPath);
  return {
    src: fileName,
    srcSize: stat.size,
    srcMtime: Math.round(stat.mtimeMs),
    width: THUMB_WIDTH,
  };
}

/** 缩略图所在的目录与 manifest 路径。 */
export function pathsFor(dir) {
  const thumbDir = join(dir, 'thumb');
  return { thumbDir, manifestPath: join(thumbDir, MANIFEST_NAME) };
}

/**
 * 只读校验：不写任何文件。
 * 返回每个目录的缺口清单，供集成前的检查与生成后的复验共用。
 *
 * - missing：原图有、缩略图没有
 * - stale：缩略图存在但过期（源图大小/时间变了、manifest 没有记录、实际宽度不符）
 * - orphans：缩略图存在但原图已删除/改名
 */
export async function inspectThumbs({ deep = true } = {}) {
  const sharp = deep ? loadSharp() : null;
  const report = [];

  for (const target of TARGETS) {
    const { dir, label } = target;
    const { thumbDir, manifestPath } = pathsFor(dir);
    const manifest = readManifest(manifestPath);
    const sources = listSources(dir);
    const missing = [];
    const stale = [];
    const present = new Set();

    for (const fileName of sources) {
      const targetName = thumbNameFor(fileName);
      const targetPath = join(thumbDir, targetName);
      present.add(targetName);

      if (!existsSync(targetPath)) {
        missing.push(fileName);
        continue;
      }

      const stamp = fingerprint(join(dir, fileName), fileName);
      const cached = manifest[targetName];
      const recorded =
        cached &&
        cached.srcSize === stamp.srcSize &&
        cached.srcMtime === stamp.srcMtime &&
        cached.width === stamp.width;

      if (!recorded) {
        stale.push({ file: fileName, reason: '清单无记录或源图已变更' });
        continue;
      }

      if (sharp) {
        const srcMeta = await sharp(join(dir, fileName)).metadata();
        const thumbMeta = await sharp(targetPath).metadata();
        const expected = Math.min(THUMB_WIDTH, srcMeta.width ?? THUMB_WIDTH);
        if (thumbMeta.width !== expected) {
          stale.push({ file: fileName, reason: `实际宽度 ${thumbMeta.width}px，期望 ${expected}px` });
        }
      }
    }

    const orphans = existsSync(thumbDir)
      ? readdirSync(thumbDir, { withFileTypes: true })
          .filter((entry) => entry.isFile() && entry.name.endsWith('.webp'))
          .map((entry) => entry.name)
          .filter((name) => !present.has(name))
      : [];

    report.push({ label, dir, thumbDir, sources: sources.length, missing, stale, orphans });
  }

  return report;
}

/** 报告里是否存在需要修复的缺口。 */
export function hasGaps(report) {
  return report.some((entry) => entry.missing.length > 0 || entry.stale.length > 0 || entry.orphans.length > 0);
}

/** 把缺口渲染成便于贴进终端/报告的文本行。 */
export function formatGaps(report) {
  const lines = [];
  for (const entry of report) {
    const parts = [];
    if (entry.missing.length) parts.push(`${entry.missing.length} 张未生成`);
    if (entry.stale.length) parts.push(`${entry.stale.length} 张已过期`);
    if (entry.orphans.length) parts.push(`${entry.orphans.length} 张孤儿`);
    if (parts.length === 0) continue;

    lines.push(`· ${entry.label}（${entry.thumbDir}）：${parts.join('，')}`);
    for (const file of entry.missing) lines.push(`    - 缺少缩略图：${file} → ${thumbNameFor(file)}`);
    for (const item of entry.stale) lines.push(`    - 需重建：${item.file}（${item.reason}）`);
    for (const name of entry.orphans) lines.push(`    - 孤儿缩略图：${name}`);
  }
  return lines;
}

/**
 * 生成/刷新缩略图（幂等）。
 * @param {object} [options]
 * @param {boolean} [options.force] 全部强制重算
 * @param {string[]} [options.forceFiles] 只强制重算这些源文件（按文件名，如 treefrog.jpg）
 * @returns {{ stats: Array<{label:string,thumbDir:string,sources:number,generated:number,skipped:number,orphans:number,srcBytes:number,thumbBytes:number}>, failures: string[] }}
 */
export async function runThumbs({ force = false, forceFiles = [] } = {}) {
  const sharp = loadSharp();
  const forceSet = new Set(forceFiles.map(thumbNameFor));
  const stats = [];
  const failures = [];

  for (const { dir, label } of TARGETS) {
    const { thumbDir, manifestPath } = pathsFor(dir);
    mkdirSync(thumbDir, { recursive: true });

    const previous = readManifest(manifestPath);
    const next = {};
    const sources = listSources(dir);
    let generated = 0;
    let skipped = 0;
    let srcBytes = 0;
    let thumbBytes = 0;

    for (const fileName of sources) {
      const srcPath = join(dir, fileName);
      srcBytes += statSync(srcPath).size;

      const target = thumbNameFor(fileName);
      const targetPath = join(thumbDir, target);
      const stamp = fingerprint(srcPath, fileName);

      const cached = previous[target];
      const fresh =
        !force &&
        !forceSet.has(target) &&
        cached &&
        cached.srcSize === stamp.srcSize &&
        cached.srcMtime === stamp.srcMtime &&
        cached.width === stamp.width &&
        existsSync(targetPath);

      if (fresh) {
        skipped += 1;
        next[target] = stamp;
        thumbBytes += statSync(targetPath).size;
        continue;
      }

      try {
        await sharp(srcPath)
          .rotate()
          .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
          .webp({ quality: THUMB_QUALITY, effort: 4 })
          .toFile(targetPath);
        generated += 1;
        next[target] = stamp;
        thumbBytes += statSync(targetPath).size;
      } catch (error) {
        failures.push(`${label}/${fileName}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    // 清掉原图已删除 / 改名的孤儿缩略图，避免 public 里堆积死资源。
    const orphans = readdirSync(thumbDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.webp'))
      .map((entry) => entry.name)
      .filter((name) => !(name in next));
    for (const orphan of orphans) {
      try {
        rmSync(join(thumbDir, orphan));
      } catch {
        /* 清理失败不影响构建，下次再试 */
      }
    }

    writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');

    stats.push({
      label,
      thumbDir,
      sources: sources.length,
      generated,
      skipped,
      orphans: orphans.length,
      srcBytes,
      thumbBytes,
    });
  }

  return { stats, failures };
}
