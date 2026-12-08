#!/usr/bin/env node
/**
 * 本地导入管线：把你在 Gemini / Antigravity 网页端跑好的图，变成可渲染的五槽素材。
 *
 * 分工（这条链路里**不生图**，只做本地处理）：
 *   你（网页端手动）          本地设备（本脚本）
 *   ├─ idle  软陶纯底基准图 →  抠图 / 构图归一 / 写变换 / 规范门禁
 *   ├─ happy 表情            →  对齐到 idle 目标框 → 锁栅格
 *   ├─ roar  张嘴上声        →  同上
 *   └─ cozy  闭眼打盹        →  同上
 *                              最后生成无断崖深度图 + 登记清单
 *
 * 为什么要"对齐到目标框"而不是复用 idle 的变换：
 * 网页端每次出图都会重新构图。实测把"主体偏移 + 尺寸不同"的出图盲复用 idle 变换，
 * 得到主体宽度偏差 41.3%、水平偏移 28.5% 画布、占高 76.3%、头顶留白 0%（直接切头）。
 * 对齐到目标框后同一组输入降到宽偏差 0.53%、水平偏移 0.00%、头顶偏移 0.10%。
 *
 * 用法
 * ----
 *   # 从默认投放目录读（web/.petgen-incoming/<id>/）
 *   node scripts/petgen/import.mjs --id mycat --name "我家的猫"
 *
 *   # 或直接指向你放图的任意文件夹
 *   node scripts/petgen/import.mjs --id mycat --name "我家的猫" --from "$HOME\Downloads\mycat"
 *
 *   # 只想先验证 idle 是否合规（不要求三态齐全）
 *   node scripts/petgen/import.mjs --id mycat --only=idle
 *
 * 目录里四张图的命名：文件名主干需包含 idle / happy / roar / cozy
 * （`idle.png`、`mycat_idle.jpg`、`idle (1).png` 都能识别；忽略大小写）。
 * Gemini 默认下载名形如 `Gemini_Generated_Image_xxxx.png`，请改掉。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import process from 'node:process';

const WEB_ROOT = resolve(import.meta.dirname, '..', '..');
const PETGEN = resolve(import.meta.dirname);
const INCOMING_ROOT = resolve(WEB_ROOT, '.petgen-incoming');
const STAGES = ['happy', 'roar', 'cozy'];
const ALL_SLOTS = ['idle', ...STAGES];
const EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const PROFILES = new Set(['round', 'tall', 'bird']);

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      // 支持 --only=idle 与 --only idle 两种写法
      if (a.includes('=')) {
        const [k, v] = key.split('=');
        out[k] = v;
        continue;
      }
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else {
        out[key] = next;
        i += 1;
      }
    } else out._.push(a);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

function log(msg) {
  console.log(msg);
}
function die(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

/** 在目录里按槽位找图；同名优先，其次唯一包含匹配。 */
function findSlot(dir, slot) {
  const files = readdirSync(dir).filter((f) => EXT.has(extname(f).toLowerCase()));
  const stems = files.map((f) => ({ file: f, stem: basename(f, extname(f)).toLowerCase() }));
  const exact = stems.find((s) => s.stem === slot);
  if (exact) return resolve(dir, exact.file);
  const hits = stems.filter((s) => s.stem.includes(slot));
  if (hits.length === 1) return resolve(dir, hits[0].file);
  if (hits.length > 1) {
    die(`${dir} 里有多张图匹配「${slot}」：${hits.map((h) => h.file).join(' / ')}\n  只留一张，或把其余改名。`);
  }
  return null;
}

function runPy(script, argv, { allowWarn = false } = {}) {
  let out = '';
  try {
    out = execFileSync('python', [script, ...argv], { cwd: WEB_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, out };
  } catch (err) {
    const stdout = String(err.stdout ?? '');
    const stderr = String(err.stderr ?? '');
    const code = typeof err.status === 'number' ? err.status : 1;
    if (allowWarn && code === 1) {
      return { code, out: stdout, warn: stderr };
    }
    process.stderr.write(stdout);
    process.stderr.write(stderr);
    die(`本地处理失败（${basename(script)} 退出码 ${code}）`);
  }
}

function main() {
  if (args.help) {
    log(readFileSync(resolve(import.meta.dirname, 'import.mjs'), 'utf8').split('*/')[0]);
    return;
  }

  const id = args.id;
  if (!id || typeof id !== 'string') die('缺 --id（形象 ID，如 mycat）');
  if (id.startsWith('_') || /[\\/:*?"<>|]/.test(id)) die('--id 不能以下划线开头，也不能含路径字符');

  const onlyIdle = args.only === 'idle';
  const wanted = onlyIdle ? ['idle'] : ALL_SLOTS;
  const fromDir = typeof args.from === 'string' ? resolve(args.from) : resolve(INCOMING_ROOT, id);
  if (!existsSync(fromDir) || !statSync(fromDir).isDirectory()) {
    die(
      `投放目录不存在：${fromDir}\n` +
        `  先建目录并放图，或跑：node scripts/petgen/new-pet.mjs --id ${id}`,
    );
  }

  // ---- 1) 清点投放的图
  log(`\n[1/5] 清点投放目录：${fromDir}`);
  const found = {};
  const missing = [];
  for (const slot of wanted) {
    const p = findSlot(fromDir, slot);
    if (p) {
      found[slot] = p;
      log(`  ✓ ${slot.padEnd(5)} ← ${basename(p)}`);
    } else {
      missing.push(slot);
    }
  }
  if (missing.length) {
    die(
      `缺图：${missing.join(' / ')}\n` +
        '  文件名主干需包含槽位名（idle / happy / roar / cozy）。\n' +
        `  提示词由 new-pet.mjs 生成在 ${resolve(INCOMING_ROOT, id)}/PROMPTS.md；只想先验 idle 可加 --only=idle`,
    );
  }

  const fill = typeof args.fill === 'string' ? args.fill : null;
  const profile = PROFILES.has(args.profile) ? args.profile : 'round';
  const petDir = resolve(WEB_ROOT, 'public/assets/pets/_custom', id);
  mkdirSync(petDir, { recursive: true });
  const idleOut = resolve(petDir, 'idle.jpg');
  const tfOut = resolve(petDir, 'plate-transform.json');
  const reportPath = resolve(petDir, 'plate-report.json');

  // ---- 2) idle：自算栅格（这一步决定整只宠物的构图基准）
  log('\n[2/5] idle → 合规底板（抠图 + 构图归一 + 规范门禁）');
  const idleArgs = [
    found.idle,
    '--out',
    idleOut,
    '--write-transform',
    tfOut,
    '--report',
    reportPath,
    ...(fill ? ['--fill', fill] : []),
    ...(typeof args.mode === 'string' ? ['--mode', args.mode] : []),
  ];
  runPy(resolve(PETGEN, 'prep-plate.py'), idleArgs);
  // idle 是基准，违规必须停：否则后面三态都跟着歪
  const check = runPy(
    resolve(PETGEN, 'prep-plate.py'),
    [idleOut, '--check', '--report', reportPath],
    { allowWarn: true },
  );
  const idleRep = JSON.parse(readFileSync(reportPath, 'utf8'));
  if (check.code === 1) {
    process.stderr.write(check.warn ?? '');
    die('idle 未通过规范门禁。请重跑 idle 那张图（不要手工裁图），或换一个反差更大的底色 --fill。');
  }
  log(`  ✓ ${idleOut}`);
  log(`    占高 ${(idleRep.subject_height_ratio * 100).toFixed(1)}% · 留白 ${(idleRep.headroom_ratio * 100).toFixed(1)}% · 底板 ${idleRep.bg_hex}`);

  if (onlyIdle) {
    log('\n✓ idle 合规。接着跑三态后执行：node scripts/petgen/import.mjs --id ' + id);
    return;
  }

  // 三态必须与 idle 同底色，否则四态淡入会闪
  const plateFill = fill ?? idleRep.bg_hex;

  // ---- 3) 三态：对齐到 idle 的目标框（关键：不盲复用变换）
  log('\n[3/5] 三态 → 对齐到 idle 目标框（锁同一栅格）');
  for (const slot of STAGES) {
    const r = runPy(
      resolve(PETGEN, 'prep-plate.py'),
      [
        found[slot],
        '--out',
        resolve(petDir, `${slot}.jpg`),
        '--align-to',
        idleOut,
        '--fill',
        plateFill,
        ...(typeof args.mode === 'string' ? ['--mode', args.mode] : []),
      ],
      { allowWarn: true },
    );
    if (r.code === 1) {
      log(`  ⚠ ${slot} 对齐后仍有规范告警（不阻断，请肉眼确认）：`);
      for (const ln of String(r.warn ?? '').split('\n').filter(Boolean).slice(0, 3)) log(`     ${ln.trim()}`);
    } else {
      log(`  ✓ ${slot} → ${resolve(petDir, `${slot}.jpg`)}`);
    }
  }

  // ---- 4) 深度图
  log('\n[4/5] 深度图（512×512 无断崖）');
  runPy(resolve(WEB_ROOT, 'scripts/gen-pet-depth.py'), [
    `_custom/${id}`,
    '--idle',
    idleOut,
    `--profile=${profile}`,
    ...(args['union-happy'] ? ['--union-happy'] : []),
  ]);

  // ---- 5) 登记
  log('\n[5/5] 登记清单');
  const regArgs = [resolve(PETGEN, 'register.mjs'), '--id', id, '--bg', plateFill];
  if (typeof args.name === 'string') regArgs.push('--name', args.name);
  if (typeof args.call === 'string') regArgs.push('--call', args.call);
  if (typeof args.photo === 'string') regArgs.push('--photo', args.photo);
  execFileSync('node', regArgs, { cwd: WEB_ROOT, stdio: 'inherit' });

  log('\n下一步：');
  log('  cd web && npm run sync:assets && npm run build && npm run preview');
  log('  然后打开 /pet-studio 验收（旧版极简预览服务要访问 /pet-studio.html）。');
  log(`  建议先肉眼验图：把 ${['idle.jpg', ...STAGES.map((s) => `${s}.jpg`)].join(' / ')} 来回切，`);
  log('  看头轮廓、耳缘、斑纹是否纹丝不动（只有眼睛/腮红/嘴在动）。');
}

main();