#!/usr/bin/env node
/**
 * 自定义萌宠生成器：一张宠物照片 → 五槽齐全的 2.5D 素材。
 *
 * 全流程（每一步都可单跑，失败可续跑）：
 *   1. prep-plate.py  照片 → idle.jpg（抠图/构图归一）+ plate-transform.json
 *   2. Gemini 图生图  idle.jpg → happy/roar/cozy（只改眼/腮红/嘴，其余像素锁死）
 *   3. prep-plate.py --use-transform  三态复用 idle 的同一裁切缩放（像素锁定兜底）
 *   4. gen-pet-depth.py  出 512×512 无断崖深度图
 *   5. register.mjs  写清单 → 构建后 /pet-studio 即可见
 *
 * 为什么要第 3 步：生图模型即使收到"像素锁死"指令，也几乎不可能逐像素对齐。
 * 把四态强行套用 idle 的同一变换，能把"重影"压到只剩模型自己改动的部位，
 * 这也是本项目 interactive-pet-guide.md §1「像素锁定」可工程化的落地方式。
 *
 * 凭据：GEMINI_API_KEY（或 --key）。没有有效凭据时脚本会在第 2 步明确报错并保留
 * 已完成的 idle.jpg，可直接换凭据重跑。
 *
 * 用法：
 *   node scripts/petgen/generate.mjs --id mycat --photo ~/Downloads/mycat.jpg
 *   node scripts/petgen/generate.mjs --id mycat --photo mycat.jpg --name "我家的猫" --fill "#FDF1EB"
 *   node scripts/petgen/generate.mjs --probe          # 只测凭据与可用图像模型，不出图
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import process from 'node:process';

const WEB_ROOT = resolve(import.meta.dirname, '..', '..');
const PETGEN = resolve(import.meta.dirname);
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = 'gemini-2.5-flash-image';

/** 三态提示词母模板：与 interactive-pet-guide.md §2.2 同源，但把"参考图"换成用户自己的 idle。 */
const STATE_PROMPTS = {
  happy: `Edit the reference image to create a 1:1 (1024x1024) expression variant (happy) of the EXACT same 3D soft-clay pet figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, head silhouette, ear shape, fur colour, fur markings/spots/stripes, eye colour, nose, body posture, limbs and tail position, matte soft-clay lighting, and the exact solid flat background colour as the reference image.
- This must be the SAME individual pet, still recognisable at a glance: preserve its unique coat pattern, face mask, ear tips and nose colour.
- ONLY change the facial expression (eyes, rosy cheek blush, mouth). Everything else must stay pixel-aligned.
- If the pet has dark fur around the eyes, draw squinting eyelid contours with a soft light-cream sculpted highlight so the expression stays legible.
- NO text, NO icons, NO watermarks, NO extra props, NO background change.

Expression: joyful squinted smiling eyes (^^ upward curved arcs), warm rosy peach blush on both cheeks, cheerful open smile showing a tiny soft pink tongue.`,
  roar: `Edit the reference image to create a 1:1 (1024x1024) expression variant (roar / speaking) of the EXACT same 3D soft-clay pet figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, head silhouette, ear shape, fur colour, fur markings/spots/stripes, eye colour, nose, body posture, limbs and tail position, matte soft-clay lighting, and the exact solid flat background colour as the reference image.
- This must be the SAME individual pet, still recognisable at a glance.
- ONLY change the mouth. Keep the wide glossy eyes identical to the reference so it crossfades seamlessly for speaking lip-sync.
- NO text, NO icons, NO watermarks, NO extra props, NO background change.

Expression: eyes wide open and sparkling matching the reference, mouth opened in a cute small rounded "O" speaking/calling expression showing a tiny soft pink tongue (friendly and adorable, never scary).`,
  cozy: `Edit the reference image to create a 1:1 (1024x1024) expression variant (cozy / dozing) of the EXACT same 3D soft-clay pet figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, head silhouette, ear shape, fur colour, fur markings/spots/stripes, eye colour, nose, body posture, limbs and tail position, matte soft-clay lighting, and the exact solid flat background colour as the reference image.
- This must be the SAME individual pet, still recognisable at a glance.
- ONLY change the eyes and add subtle blush, strictly pixel-aligned to the reference for seamless 165ms blinking.
- NO text, NO icons, NO watermarks, NO extra props, NO background change.

Expression: peaceful gently closed eyes (downward curved u u eyelids), subtle warm peach blush on cheeks, calm sweet small smile identical to the reference.`,
};

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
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
const apiKey = args.key || process.env.GEMINI_API_KEY;
const model = args.model || DEFAULT_MODEL;

function log(msg) {
  console.log(msg);
}
class ExitError extends Error {
  constructor(code) {
    super(`exit ${code}`);
    this.code = code;
  }
}
function fail(msg, code = 1) {
  console.error(`✗ ${msg}`);
  throw new ExitError(code);
}

/** 探活：确认凭据可用 + 有哪些图像模型。不产生任何费用。 */
async function probe() {
  if (!apiKey) fail('没有 GEMINI_API_KEY：请先设置环境变量或用 --key 传入。');
  const res = await fetch(`${API_BASE}/models?pageSize=200`, {
    headers: { 'x-goog-api-key': apiKey },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    fail(
      `凭据探测失败 HTTP ${res.status}：${body?.error?.message ?? '无错误详情'}\n` +
        '  → 若是 API_KEY_INVALID，说明 key 已失效/被撤销，需要换一枚有效 key。',
    );
  }
  const imageModels = (body.models ?? [])
    .filter((m) => /image|imagen/i.test(m.name ?? ''))
    .map((m) => m.name.replace('models/', ''));
  log(`✓ 凭据可用，共 ${body.models?.length ?? 0} 个模型`);
  log(imageModels.length ? `  图像相关模型：${imageModels.join(', ')}` : '  ⚠ 该账号没有列出任何图像模型');
  return imageModels;
}

/** 调 Gemini 图生图：传入参考图 + 提示词，取回一张图（base64）。 */
async function editImage({ prompt, imagePath, mime }) {
  const data = readFileSync(imagePath).toString('base64');
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }, { inline_data: { mime_type: mime, data } }],
      },
    ],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
  };
  const res = await fetch(`${API_BASE}/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}：${body?.error?.message ?? '无错误详情'}`);
  }
  const parts = body?.candidates?.[0]?.content?.parts ?? [];
  const img = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
  if (!img) {
    const text = parts.map((p) => p.text).filter(Boolean).join(' ').slice(0, 300);
    throw new Error(`响应里没有图像（可能被安全策略拦截）：${text || '无文本说明'}`);
  }
  const b64 = img.inlineData?.data ?? img.inline_data?.data;
  return Buffer.from(b64, 'base64');
}

function runPy(script, argv) {
  execFileSync('python', [script, ...argv], { stdio: 'inherit', cwd: WEB_ROOT });
}

async function main() {
  if (args.probe) {
    await probe();
    return;
  }

  const id = args.id;
  const photo = args.photo;
  if (!id || typeof id !== 'string') fail('缺 --id（形象 ID，如 mycat）');
  if (id.startsWith('_')) fail('--id 不能以下划线开头（_custom 是命名空间保留字）');
  if (!photo || typeof photo !== 'string') fail('缺 --photo（宠物照片路径）');

  const photoPath = resolve(photo);
  if (!existsSync(photoPath)) fail(`照片不存在：${photoPath}`);

  const petDir = resolve(WEB_ROOT, 'public/assets/pets/_custom', id);
  mkdirSync(petDir, { recursive: true });
  const idlePath = resolve(petDir, 'idle.jpg');
  const tfPath = resolve(petDir, 'plate-transform.json');
  const fill = typeof args.fill === 'string' ? args.fill : undefined;

  // ---- 步骤 1：照片 → 合规底板
  log(`\n[1/4] 规整底板：${photoPath} → ${idlePath}`);
  const prepArgs = ['--out', idlePath, '--write-transform', tfPath];
  if (fill) prepArgs.push('--fill', fill);
  if (args.mode) prepArgs.push('--mode', args.mode);
  runPy(resolve(PETGEN, 'prep-plate.py'), [photoPath, ...prepArgs]);

  // ---- 步骤 2：三态
  if (!apiKey) {
    fail(
      '没有 GEMINI_API_KEY，无法生成三态。idle 已生成成功，可直接重跑：\n' +
        `  node scripts/petgen/generate.mjs --id ${id} --photo "${photo}"`,
    );
  }
  log(`\n[2/4] 生成三态（模型 ${model}）`);
  const mime = idlePath.endsWith('.png') ? 'image/png' : 'image/jpeg';
  for (const [state, prompt] of Object.entries(STATE_PROMPTS)) {
    const raw = resolve(petDir, `_raw-${state}.jpg`);
    const finalPath = resolve(petDir, `${state}.jpg`);
    try {
      const buf = await editImage({ prompt, imagePath: idlePath, mime });
      writeFileSync(raw, buf);
      log(`  ✓ ${state} 原始出图 ${(buf.length / 1024).toFixed(0)} KB`);
    } catch (err) {
      fail(`生成 ${state} 失败：${err.message}\n  idle 与已成功的状态保留在 ${petDir}`);
    }
    // ---- 步骤 3：复用 idle 的变换，把三态钉到同一栅格上
    runPy(resolve(PETGEN, 'prep-plate.py'), [
      raw,
      '--out',
      finalPath,
      '--use-transform',
      tfPath,
      ...(fill ? ['--fill', fill] : []),
    ]);
  }

  // ---- 步骤 4：深度图
  log('\n[4/4] 生成无断崖深度图');
  const profile = typeof args.profile === 'string' ? args.profile : 'round';
  runPy(resolve(WEB_ROOT, 'scripts/gen-pet-depth.py'), [id, '--idle', idlePath, `--profile=${profile}`]);
  // 深度图默认写在 public/assets/pets/<id>/，挪到 _custom 下
  const wrongDepth = resolve(WEB_ROOT, 'public/assets/pets', id, 'depth.png');
  const rightDepth = resolve(petDir, 'depth.png');
  if (existsSync(wrongDepth)) {
    execFileSync('powershell', ['-NoProfile', '-Command', `Move-Item -Force "${wrongDepth}" "${rightDepth}"; Remove-Item -Recurse -Force "${dirname(wrongDepth)}"`], { stdio: 'inherit' });
  }

  log(`\n✓ 素材齐了：${petDir}`);
  log('  下一步：node scripts/petgen/register.mjs --id ' + id + (typeof args.name === 'string' ? ` --name "${args.name}"` : ''));
  log('  提醒：三态仍需肉眼验图（快速左右切图看头轮廓/耳缘/斑纹是否纹丝不动）。');
}

main().catch((err) => {
  // 用 ExitError 走"自然退出"而不是 process.exit()：fetch 的 keep-alive 连接尚未关闭时
  // 强制退出会触发 libuv 断言（Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)），
  // 退出码也会变成无意义的负数。
  if (err instanceof ExitError) {
    process.exitCode = err.code;
    return;
  }
  console.error(`✗ ${err?.stack ?? String(err)}`);
  process.exitCode = 1;
});