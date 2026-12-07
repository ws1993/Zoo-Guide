#!/usr/bin/env node
/**
 * 双份 README 同步器
 *
 * owner（唯一真源）：web/README.md
 * 镜像（自动生成）：仓库根 README.md
 *
 * 为什么要改写路径：web/README.md 里的链接与行内路径都是「相对 web/ 目录」的
 * （docs/screenshots/…、docs/ADR/…、lib/zoo/…）。原样复制到仓库根会让 5 张宣传图
 * 与 11 个文档链接全部指向不存在的文件。因此镜像侧统一加 `web/` 前缀。
 *
 * 用法：
 *   npm run sync:readme    # 生成/覆盖根 README.md
 *   npm run check:readme   # 只校验，漂移则退出 1（CI 用）
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const WEB_DIR = resolve(import.meta.dirname, '..'); // web/
const REPO_ROOT = resolve(WEB_DIR, '..'); // 仓库根
const SRC = resolve(WEB_DIR, 'README.md');
const DEST = resolve(REPO_ROOT, 'README.md');

const CHECK_ONLY = process.argv.includes('--check');

/** web/ 内部的一级子目录：出现在行内路径里就要加 `web/` 前缀。 */
const WEB_SUBDIRS = ['lib', 'public', 'components', 'app', 'scripts', 'styles', 'tests', 'docs', 'out'];

const BANNER = `<!--
  本文件由 web/README.md 自动生成，请勿手工编辑。
  改内容请改 web/README.md，然后在 web/ 目录执行：npm run sync:readme
  一致性由 npm run check:readme 校验（CI 会拦截漂移）。
-->
`;

/** 给「本地相对路径」加 web/ 前缀；外链 / 锚点 / 已带前缀的原样返回（幂等）。 */
function localize(target) {
  if (/^(https?:|mailto:|tel:|#|\/)/.test(target)) return target;
  // 仓库根的文件（如 LICENSE）在真源里写成 ../x，镜像侧要还原为 ./x
  if (target.startsWith('../')) return target.slice(3);
  if (target === 'web' || target.startsWith('web/')) return target;
  return `web/${target}`;
}

/** 改写 markdown 链接与图片引用：](target) / ](target "title") */
function rewriteLinks(line) {
  return line.replace(/\]\(([^)\s]+)(\s+"[^"]*")?\)/g, (_m, target, title = '') => `](${localize(target)}${title})`);
}

/** 改写行内反引号里的路径：只在首段命中 web/ 子目录时加前缀。 */
function rewriteInlineCode(line) {
  return line.replace(/`([^`\n]+)`/g, (whole, code) => {
    const trimmed = code.trim();
    if (!trimmed || trimmed.startsWith('web/')) return whole;
    const firstToken = trimmed.split(/[\s,，、:：]/)[0];
    const head = firstToken.split('/')[0];
    if (!WEB_SUBDIRS.includes(head)) return whole;
    // 只改首段路径，保留路径后面可能跟着的说明文字与原有空白
    const at = code.indexOf(firstToken);
    if (at < 0) return whole;
    // 在首段路径的起点插入 web/，路径前后的其余文字原样保留
    return `\`${code.slice(0, at)}web/${code.slice(at)}\``;
  });
}

/**
 * 逐行构建镜像正文。
 * 代码块（```）内部一律不改写：那里是命令、目录树与示例输出，属于作者原意。
 */
function buildMirror(source) {
  const lines = source.split('\n');
  let inFence = false;
  const out = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    return rewriteInlineCode(rewriteLinks(line));
  });
  return BANNER + out.join('\n');
}

function lineDiff(expected, actual) {
  const a = expected.split('\n');
  const b = (actual ?? '').split('\n');
  const diffs = [];
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max && diffs.length < 12; i++) {
    if (a[i] !== b[i]) {
      diffs.push(`  第 ${i + 1} 行`);
      if (b[i] !== undefined) diffs.push(`    磁盘: ${b[i].slice(0, 110)}`);
      if (a[i] !== undefined) diffs.push(`    应为: ${a[i].slice(0, 110)}`);
    }
  }
  return diffs;
}

function main() {
  if (!existsSync(SRC)) {
    console.error(`✗ 找不到真源：${SRC}`);
    process.exit(1);
  }

  // 剥离 UTF-8 BOM：真源若被 Windows 工具写入 BOM，原样带进镜像会让 GitHub
  // 把 `# 标题` 渲染成普通段落，且首个字符与预期不符。
  const stripBom = (text) => (text === null ? null : text.replace(/^\uFEFF/, ''));

  const expected = buildMirror(stripBom(readFileSync(SRC, 'utf8')));
  const actual = stripBom(existsSync(DEST) ? readFileSync(DEST, 'utf8') : null);

  if (CHECK_ONLY) {
    if (actual === expected) {
      console.log('✓ 根 README.md 与 web/README.md 一致');
      return;
    }
    console.error('✗ 根 README.md 已与 web/README.md 不一致（漂移）');
    if (actual === null) {
      console.error('  原因：根 README.md 不存在');
    } else {
      for (const line of lineDiff(expected, actual)) console.error(line);
    }
    console.error('\n  修复：在 web/ 目录执行 npm run sync:readme');
    process.exit(1);
  }

  if (actual === expected) {
    console.log('✓ 根 README.md 已是最新，无需改动');
    return;
  }

  writeFileSync(DEST, expected, 'utf8');
  console.log(`✓ 已由 web/README.md 生成根 README.md（${expected.split('\n').length} 行）`);
}

main();
