#!/usr/bin/env node
/**
 * 把一只已生成好的自定义萌宠登记进清单：public/assets/pets/_custom/pets.json。
 *
 * 为什么需要单独的清单而不是直接改代码：
 *   - `INTERACTIVE_PETS` 静态注册表要求"必须是 data.ts 里的合法物种"（tests/model.test.ts 强制）；
 *     用户自己的宠物不是动物园物种，塞进去会破坏那条契约。
 *   - 清单是纯数据，`/pet-studio` 运行期读取，新增一只不必改任何 TS 布局代码。
 *
 * 前置：五槽（idle/happy/roar/cozy/depth）齐全。资产 URL 不写进清单——
 * 由 `scripts/sync-assets.mjs` 扫描目录后统一发号（带 ?v= 内容指纹，唯一 owner）。
 *
 * 用法：
 *   node scripts/petgen/register.mjs --id mycat --name "我家的猫"
 *   node scripts/petgen/register.mjs --id mycat --name "我家的猫" --bg "#FDF1EB" --call "喵喵"
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const WEB_ROOT = resolve(import.meta.dirname, '..', '..');
const CUSTOM_DIR = resolve(WEB_ROOT, 'public/assets/pets/_custom');
const MANIFEST = resolve(CUSTOM_DIR, 'pets.json');
const SLOTS = ['idle', 'happy', 'roar', 'cozy', 'depth'];

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const id = args.id;
if (!id || typeof id !== 'string') {
  console.error('✗ 缺 --id（形象 ID，对应 public/assets/pets/_custom/<id>/）');
  process.exit(1);
}
if (id.startsWith('_')) {
  console.error('✗ --id 不能以下划线开头（_custom 是命名空间保留字）');
  process.exit(1);
}

const petDir = resolve(CUSTOM_DIR, id);
if (!existsSync(petDir)) {
  console.error(`✗ 目录不存在：${petDir}\n  先跑：node scripts/petgen/import.mjs --id ${id}（它会把投放目录里的图规整成五槽）`);
  process.exit(1);
}

// ---- 1) 五槽齐全性
const missing = SLOTS.filter((slot) => !existsSync(resolve(petDir, `${slot}.${slot === 'depth' ? 'png' : 'jpg'}`)));
if (missing.length > 0) {
  console.error(`✗ 缺素材：${missing.join(', ')}（目录 ${petDir}）`);
  process.exit(1);
}

// ---- 2) 底板合规（沿用 prep-plate 的门禁，不合规直接拦下）
const idlePath = resolve(petDir, 'idle.jpg');
let bgHex = typeof args.bg === 'string' ? args.bg : null;
const reportPath = resolve(petDir, 'plate-report.json');
try {
  execFileSync('python', [resolve(import.meta.dirname, 'prep-plate.py'), idlePath, '--check', '--report', reportPath], {
    stdio: 'inherit',
    cwd: WEB_ROOT,
  });
} catch {
  console.error('\n✗ idle.jpg 未通过规范门禁（见上面的 violations）。');
  console.error('  常见原因：主体占高不在 65%–70%、头顶留白 <16%、四角非纯色。');
  console.error('  修法：重跑 prep-plate.py 生成 idle（不要手工裁图）。');
  process.exit(1);
}
if (!bgHex && existsSync(reportPath)) {
  const rep = JSON.parse(readFileSync(reportPath, 'utf8'));
  bgHex = rep.bg_hex ?? null;
}

// ---- 3) 合并写入清单
let manifest = { version: 1, pets: [] };
if (existsSync(MANIFEST)) {
  try {
    const parsed = JSON.parse(readFileSync(MANIFEST, 'utf8'));
    if (Array.isArray(parsed?.pets)) manifest = { version: 1, pets: parsed.pets };
  } catch {
    console.warn(`⚠ 现有清单解析失败，将重建：${MANIFEST}`);
  }
}

const entry = {
  id,
  name: typeof args.name === 'string' ? args.name : id,
  bgColor: bgHex ?? '#FFFDF7',
  origin: {
    engine: typeof args.engine === 'string' ? args.engine : 'gemini',
    createdAt: new Date().toISOString(),
    ...(typeof args.photo === 'string' ? { photoName: args.photo } : {}),
  },
  ...(typeof args.call === 'string' ? { callStatusLabel: args.call } : {}),
};

const idx = manifest.pets.findIndex((p) => p.id === id);
if (idx >= 0) manifest.pets[idx] = { ...manifest.pets[idx], ...entry };
else manifest.pets.push(entry);
manifest.pets.sort((a, b) => String(a.id).localeCompare(String(b.id)));

mkdirSync(CUSTOM_DIR, { recursive: true });
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

console.log(`\n✓ 已登记「${entry.name}」→ ${MANIFEST}`);
console.log(`  底板色 ${entry.bgColor}｜清单共 ${manifest.pets.length} 只`);
console.log('\n下一步：');
console.log('  1) cd web && npm run sync:assets   # 扫描 _custom/，给资产发 ?v= 内容指纹');
console.log('  2) npm run build && npm run preview # 打开 /pet-studio 验收');
console.log('  3) 建议对新图跑一次原位无损压缩（image-compress-inplace，AE=0）');