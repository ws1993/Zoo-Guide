#!/usr/bin/env node
/**
 * 开一只新萌宠：建投放目录 + 生成这只宠物专用的跑图提示词。
 *
 * 只做两件事，不生图、不调 API：
 *   1. 建好 web/.petgen-incoming/<id>/（你把手动跑出来的图丢这里）
 *   2. 写一份 PROMPTS.md，里面是可直接复制的提示词 + 参考图路径 + 命名规则
 *
 * 两段式流程（第二段必须用第一段规整后的 idle 当参考图，否则构图对不齐）：
 *   ① node scripts/petgen/new-pet.mjs --id mycat --name "我家的猫"
 *   ② 在 Gemini / Antigravity 里跑「第 1 张：idle」，存进投放目录
 *   ③ node scripts/petgen/import.mjs --id mycat --only=idle     ← 先验合规
 *   ④ 以刚生成的规整 idle 为参考图，跑 happy / roar / cozy，存进投放目录
 *   ⑤ node scripts/petgen/import.mjs --id mycat --name "我家的猫"
 *
 * 用法：
 *   node scripts/petgen/new-pet.mjs --id mycat --name "我家的猫"
 *   node scripts/petgen/new-pet.mjs --id mycat --name "我家的猫" --fill "#E8EDE9"
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const WEB_ROOT = resolve(import.meta.dirname, '..', '..');
const INCOMING = resolve(WEB_ROOT, '.petgen-incoming');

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
  console.error('✗ 缺 --id（形象 ID，如 mycat，只用小写字母数字与连字符）');
  process.exit(1);
}
if (id.startsWith('_') || /[\\/:*?"<>|]/.test(id)) {
  console.error('✗ --id 不能以下划线开头，也不能含路径字符');
  process.exit(1);
}

const name = typeof args.name === 'string' ? args.name : id;
// 默认暖白底：深色宠物用浅底最稳。白毛宠物必须换成深底，否则边缘会糊。
const fill = typeof args.fill === 'string' ? args.fill.toUpperCase() : '#FFF6EE';
const dir = resolve(INCOMING, id);
const petDir = resolve(WEB_ROOT, 'public/assets/pets/_custom', id);
const idleRegulated = resolve(petDir, 'idle.jpg');
mkdirSync(dir, { recursive: true });

const isLight = (() => {
  const hex = fill.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.72;
})();

const prompts = `# ${name} · 跑图单

> 这份文件是给**你手动在 Gemini 网页版 / Antigravity 里跑图**用的。
> 本地不会调任何生图 API，你只需按顺序跑完 4 张图、按名字存进本目录，
> 然后回终端执行 \`import.mjs\`，抠图/对齐/深度图/登记全部自动完成。
>
> 投放目录：\`${dir}\`
> 目标底色：\`${fill}\`${isLight ? '（浅底 → 适合深色毛发的宠物）' : '（深底 → 适合白毛/浅色毛发的宠物）'}

---

## 第 1 张：idle（基准图，必须先跑）

**输入**：你自己的宠物照片（一张即可，正面、全身、光线均匀最好）
**文件名**：\`idle\` + 任意图片后缀，例如 \`idle.png\` / \`idle.jpg\`
（Gemini 默认下载名形如 \`Gemini_Generated_Image_xxxx.png\`，请改掉）

**提示词**（整段复制）：

\`\`\`text
Turn this pet photo into a cute 3D soft-clay blind-box style figurine, square 1:1 format.

STYLE: C4D + Octane matte silicone/clay texture, warm soft studio lighting, glossy dark-brown eyes with dual white catchlights, smooth and huggable, zero noisy fur texture.

KEEP THE PET RECOGNISABLE — this must read as THIS individual animal, not a generic one:
- preserve its exact fur colours and markings: coat pattern, spots, stripes, patches, face mask, ear tips, nose and eye colour
- keep its ear shape, muzzle shape and proportions

COMPOSITION (strict):
- One figurine, centred, facing directly forward, sitting neatly, soft contact shadow directly underneath.
- The figurine occupies 65%-70% of the canvas height.
- Leave 16%-18% completely empty background headroom above its highest point (ear tips / top of head). This empty space is REQUIRED.

BACKGROUND (strict): completely uniform flat solid colour ${fill} — corner to corner, no gradient, no vignette, no floor line, no grass, no props, no shadow cast on the background.

NO text, NO letters, NO watermark, NO logo, NO extra objects.
\`\`\`

**出图后自检**：四角颜色一致；头顶上方有明显空白；主体居中、正面。

存好后跑：

\`\`\`powershell
node scripts/petgen/import.mjs --id ${id} --only=idle
\`\`\`

通过后会生成规整底板：\`${idleRegulated}\`

---

## 第 2~4 张：三态表情（以规整后的 idle 为唯一参考图）

**参考图**：上传下面这个本地文件（**不要**再用原始照片）

\`\`\`text
${idleRegulated}
\`\`\`

每次只跑一张，改完存进本目录，文件名分别用 \`happy\` / \`roar\` / \`cozy\`。

> 关键：三张都必须从**同一张** idle 出发，只改脸。改完头轮廓、耳缘、斑纹、底色
> 必须纹丝不动，否则 Playwright 验不出、肉眼看得到重影。

### 第 2 张：happy（开心眯笑）

文件名 \`happy\`

\`\`\`text
Using the provided image, change ONLY the facial expression. Keep everything else exactly the same.

MUST STAY IDENTICAL: camera angle, framing, head position and size, ear shape, fur colours and markings, eye colour, nose, body posture, limbs, tail, matte soft-clay lighting, and the exact flat background colour ${fill}.

ONLY change: eyes, cheek blush, mouth.

New expression: joyful squinted smiling eyes (upward curved happy arcs), warm rosy peach blush on both cheeks, cheerful open smile showing a tiny soft pink tongue.

NO text, NO icons, NO watermark, NO extra props, NO background change, no re-composition.
\`\`\`

### 第 3 张：roar（张嘴出声）

文件名 \`roar\`

\`\`\`text
Using the provided image, change ONLY the mouth. Keep everything else exactly the same.

MUST STAY IDENTICAL: camera angle, framing, head position and size, ear shape, fur colours and markings, eye colour and shape, nose, body posture, limbs, tail, matte soft-clay lighting, and the exact flat background colour ${fill}.

ONLY change: the mouth. Keep the eyes wide open and identical to the provided image.

New expression: mouth opened in a cute small rounded "O" speaking/calling shape, showing a tiny soft pink tongue. Friendly and adorable for children, never scary.

NO text, NO icons, NO watermark, NO extra props, NO background change, no re-composition.
\`\`\`

### 第 4 张：cozy（闭眼打盹）

文件名 \`cozy\`

\`\`\`text
Using the provided image, change ONLY the eyes and add a subtle blush. Keep everything else exactly the same.

MUST STAY IDENTICAL: camera angle, framing, head position and size, ear shape, fur colours and markings, nose, body posture, limbs, tail, matte soft-clay lighting, and the exact flat background colour ${fill}.

ONLY change: eyes and slight cheek blush.

New expression: peaceful gently closed eyes (soft downward curved eyelids), subtle warm peach blush, calm sweet small smile identical to the provided image.

NO text, NO icons, NO watermark, NO extra props, NO background change, no re-composition.
\`\`\`

---

## 全部存好后（本目录应有 4 张图）

\`\`\`powershell
node scripts/petgen/import.mjs --id ${id} --name "${name}"
\`\`\`

它会依次做：抠图 → 构图归一 → 三态对齐到 idle 目标框 → 512×512 无断崖深度图 → 登记清单。

然后构建预览：

\`\`\`powershell
cd web
npm run sync:assets
npm run build
npm run preview -- --port=4173
\`\`\`

浏览器打开 \`http://127.0.0.1:4173/pet-studio.html\`。

---

## 常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 报「缺图：roar」 | 文件名没带槽位名 | 改成 \`roar.png\` 之类 |
| 报「多张图匹配」 | 同槽位放了两张 | 只留一张 |
| idle 未通过门禁（留白不足） | 出图时头顶留白不够 | 重跑那张，强调 16%-18% 留白；不要手工裁图 |
| 三态肉眼有重影 | 模型改了构图（头变大/耳朵移位） | 重跑该张，强调 "no re-composition" |
| 边缘一圈底色 | 宠物浅色 + 底板也浅 | 换深一点底色重跑，或见文档 §6 换 BiRefNet |

完整规范：[custom-pet-pipeline.md](../../docs/custom-pet-pipeline.md)
`;

const file = resolve(dir, 'PROMPTS.md');
writeFileSync(file, prompts, 'utf8');

console.log(`✓ 已建投放目录：${dir}`);
console.log(`✓ 已写跑图单：${file}`);
console.log('');
console.log('下一步（两段式，别跳）：');
console.log('  1) 打开上面的 PROMPTS.md，先跑「第 1 张：idle」，存进投放目录');
console.log(`  2) node scripts/petgen/import.mjs --id ${id} --only=idle`);
console.log('  3) 以刚生成的规整 idle 为参考图，跑 happy / roar / cozy 三张');
console.log(`  4) node scripts/petgen/import.mjs --id ${id} --name "${name}"`);
if (!existsSync(petDir)) {
  console.log('');
  console.log('（提示：目标素材目录尚未创建，import 时会自动建。）');
}