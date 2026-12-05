/**
 * 缩略图集成门禁：集成新图片前确认「每张原图都有对应规格宽度（THUMB_WIDTH）的预览图且不过期」。
 *
 * 用法：
 *   npm run check:thumbs        # 默认：发现缺口自动补齐，补完复验（集成时用这个）
 *   npm run check:thumbs -- --check  # 只检查不写盘；有缺口则退出码 1（CI / 前置门禁用）
 *
 * 三种缺口：
 *   1) missing：原图有、缩略图没有（新图片刚放进来）
 *   2) stale：缩略图过期（原图换过、manifest 无记录、实际像素宽度不等于规格宽度 THUMB_WIDTH）
 *   3) orphan：原图已删除/改名，缩略图还留着（会被清理）
 *
 * 退出码：0 = 齐全（或已补齐成功）；1 = 仍有缺口或补齐失败。
 */
import { inspectThumbs, hasGaps, formatGaps, runThumbs, kb, THUMB_WIDTH } from './lib/thumbs.mjs';

const checkOnly = process.argv.includes('--check');

const before = await inspectThumbs();

if (!hasGaps(before)) {
  const total = before.reduce((sum, entry) => sum + entry.sources, 0);
  console.log(`✓ 缩略图齐全：${total} 张原图都有 ${THUMB_WIDTH}px 预览图，且与源文件一致。`);
  process.exit(0);
}

console.log(`! 发现缩略图缺口：\n${formatGaps(before).join('\n')}`);

if (checkOnly) {
  console.error(
    '\n✗ 检查模式不写盘。请执行 npm run check:thumbs（自动补齐）或 npm run integrate:assets（补齐并更新资产清单）。',
  );
  process.exit(1);
}

console.log('\n→ 正在补齐缩略图…');

// 只强制重算「已过期」的那几张（可能有人手工换了同名 webp），其余按 manifest 增量生成。
const forceFiles = before.flatMap((entry) => entry.stale.map((item) => item.file));
const { stats, failures } = await runThumbs({ forceFiles });

for (const entry of stats) {
  console.log(
    `  ${entry.label}：${entry.generated} 张已生成，${entry.skipped} 张命中缓存` +
      (entry.orphans ? `，清理孤儿 ${entry.orphans}` : '') +
      `（${kb(entry.srcBytes)} → ${kb(entry.thumbBytes)}）`,
  );
}

if (failures.length > 0) {
  console.error(`✗ 补齐过程中有 ${failures.length} 张失败：\n  ${failures.join('\n  ')}`);
  process.exit(1);
}

// 复验：以只读方式重新核对，避免「报告成功但实际仍缺」。
const after = await inspectThumbs();
if (hasGaps(after)) {
  console.error(`✗ 补齐后仍有缺口：\n${formatGaps(after).join('\n')}`);
  process.exit(1);
}

console.log('✓ 缩略图已补齐并复验通过，可以继续集成（sync:assets / build / 部署）。');
