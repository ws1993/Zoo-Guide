/**
 * 缩略图生成 CLI：把 public/assets 下的大图压成 208px 宽的 webp 缩略图，
 * 供卡片、地图圆徽、萌宠浮窗等「小尺寸展示位」使用（原图保留给详情页与「查看原图」）。
 *
 * 背景：博物插图与软陶徽章都是 ~300KB/张的 1:1 大图，小尺寸位实际只显示 58~104px，
 * 直接把原图塞进列表/地图会让首屏解码十几 MB；按 208px 宽生成缩略图即可（2x 屏也不糊）。
 *
 * 运维约定（与 sync-assets 的「丢文件即生效」一致）：
 *   1) 原图放 public/assets/animals/<animalId>.jpg、public/assets/mascot/<name>.jpg
 *   2) 本脚本输出 <同目录>/thumb/<名字>-208.webp
 *   3) predev / prebuild 自动执行；本地可 npm run gen:thumbs（--force 强制重生成）
 *   4) 集成新图片走 npm run integrate:assets（先检查补齐缩略图，再更新资产清单）
 *
 * 幂等策略与规格常量都在 scripts/lib/thumbs.mjs（与 check-thumbs.mjs 共用同一份）。
 */
import { runThumbs, kb } from './lib/thumbs.mjs';

const force = process.argv.includes('--force');
const { stats, failures } = await runThumbs({ force });

for (const entry of stats) {
  console.log(
    `✓ ${entry.label}缩略图 → ${entry.thumbDir}` +
      `\n  原图 ${entry.sources} 张 ${kb(entry.srcBytes)} → 缩略图 ${kb(entry.thumbBytes)}` +
      `\n  本次新生成 ${entry.generated}，命中缓存 ${entry.skipped}` +
      (entry.orphans ? `，清理孤儿 ${entry.orphans}` : ''),
  );
}

if (failures.length > 0) {
  console.error(`✗ 有 ${failures.length} 张缩略图生成失败：\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
