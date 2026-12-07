# 2.5D 互动萌宠外部生图操作单（考拉 · 川金丝猴 · 丹顶鹤）

> 本操作单依据唯一规范 owner [interactive-pet-guide.md](./interactive-pet-guide.md) 整理，专门用于在外部生图工具（GPT-Image / Gemini / 即梦 / 可灵 / Flux 等支持「图生图 / 局部编辑」的工具）补齐本批次剩余的 **9 张** 表情与基准图。

---

## 一、硬规格（必须全部满足，否则 WebGL 互动会穿帮）

| 规范项 | 要求 | 原因 |
| --- | --- | --- |
| 分辨率与比例 | **1:1 正方形**，建议 `1024×1024`（JPG 或 PNG 均可，交给我后会统一转 `1024×1024` RGB JPG） | 详情卡 2x 屏清晰覆盖 |
| 背景纯色 | **严格纯色无渐变、无暗角、无纹理、无地面/草地/道具** | 2.5D 弹跳与暖光边缘分离的数学前提 |
| 构图与顶部留白 | 主体居中占画布高度 **65%–70%**；**头顶 / 耳尖 / 丹顶红冠上方留白 ≥ 16%–18%** | 呼吸和弹跳向上位移约 4.5%–8%，留白不够会切头 |
| 像素锁定对齐 | `happy / roar / cozy` 必须**只传该物种的 `idle` 图作为唯一参考图**，**只改眼睛、腮红、嘴巴**，头心、耳缘、姿势、四肢、光照和背景色严格不动 | 保证眨眼（165ms）与说话口型切换零重影 |
| 禁止元素 | **严禁**任何文字、字母、Logo、水印、多余道具、特效粒子 | 气泡与粒子全由前端实时渲染 |

---

## 二、文件命名与目录总览（本次共需补 9 张）

你可以**任选以下两种方式**命名和摆放：

### 方式 A（推荐）：直接放进目标目录

```text
f:\AI\Zoo-Guide\web\public\assets\pets\
├── koala\
│   ├── happy.jpg      ← 【待生成 ①】
│   ├── cozy.jpg       ← 【待生成 ②】
│   ├── roar.jpg       ✅ 已有（不用生成）
│   └── depth.png      ✅ 已有（不用生成）
│   （注：koala 的 idle 复用 web\public\assets\mascot\badge-koala.jpg，不用生成）
│
├── goldenmonkey\
│   ├── happy.jpg      ← 【待生成 ③】
│   ├── roar.jpg       ← 【待生成 ④】
│   ├── cozy.jpg       ← 【待生成 ⑤】
│   └── depth.png      ✅ 已有（不用生成）
│   （注：goldenmonkey 的 idle 复用 web\public\assets\mascot\badge-primate.jpg，不用生成）
│
└── crane\
    ├── idle.jpg       ← 【待生成 ⑥】（先出这张）
    ├── happy.jpg      ← 【待生成 ⑦】（以刚出的 crane/idle.jpg 为唯一参考图）
    ├── roar.jpg       ← 【待生成 ⑧】（以刚出的 crane/idle.jpg 为唯一参考图）
    └── cozy.jpg       ← 【待生成 ⑨】（以刚出的 crane/idle.jpg 为唯一参考图）
    （注：crane/depth.png 放图后由我用脚本自动生成，你不用管）
```

### 方式 B（图省事）：全部平铺放在任意一个文件夹

如果你不想建子目录，可以把 9 张图直接放进一个目录（例如 `f:\AI\Zoo-Guide\web\public\assets\pets\_incoming\`），按 **`<animalId>_<slot>.<ext>`** 命名即可（JPG/PNG 均可）：

- `koala_happy.jpg`、`koala_cozy.jpg`
- `goldenmonkey_happy.jpg`、`goldenmonkey_roar.jpg`、`goldenmonkey_cozy.jpg`
- `crane_idle.jpg`、`crane_happy.jpg`、`crane_roar.jpg`、`crane_cozy.jpg`

放好后告诉我文件夹路径，我会自动归位、转规格、压图、生成深度图并集成。

---

## 三、逐张生成提示词（直接复制即可）

> 提示：如果外部工具支持**一次出图 1 张**，请逐条粘贴；英文 Prompt 在多数生图/改图模型上像素锁定更稳，下面每条都附了中文要点方便你核对效果。

---

### 1. 考拉（`koala`）— 需补 2 张

- **唯一参考图**：`f:\AI\Zoo-Guide\web\public\assets\mascot\badge-koala.jpg`
- **背景底色**：`#EBF5F2`（浅薄荷绿纯色）
- **特别注意**：参考图 `badge-koala.jpg` 本身就是「眯眼微笑 + 抱桉树枝」，所以 `happy` 重点是**更灿烂的眯眼 + 张开开心小嘴露粉红舌头**，`cozy` 重点是**向下弯弧 `u u` 安静闭眼打盹**。

#### ① `koala/happy.jpg`（更开怀眯笑 + 张嘴露小舌头）

- **参考图**：仅上传 `badge-koala.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (koala_happy) of the EXACT 3D soft-clay baby koala figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, head position, big fluffy gray-and-cream ears, dark oval nose, eucalyptus branch in paws, body posture, feet, matte soft-clay lighting, and exact solid flat mint background (#EBF5F2) as the reference image.
- ONLY change the facial expression (eyes, rosy cheek blush, mouth) so it crossfades seamlessly with the reference image without ghosting.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Extra-joyful squinted smiling eyes (^ ^ upward curved arcs), brighter warm rosy peach blush on both cheeks, and a cheerful open smiling mouth below the dark nose showing a tiny cute soft pink tongue.
```

#### ② `koala/cozy.jpg`（安静闭眼打盹）

- **参考图**：仅上传 `badge-koala.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (koala_cozy) of the EXACT 3D soft-clay baby koala figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, head position, big fluffy gray-and-cream ears, dark oval nose, eucalyptus branch in paws, body posture, feet, matte soft-clay lighting, and exact solid flat mint background (#EBF5F2) as the reference image.
- ONLY change the eyes, cheek blush, and mouth slightly so it is strictly pixel-aligned to the reference image for seamless 165ms blinking and dozing.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Peaceful gently closed sleeping eyes (downward curved u u eyelids), soft warm peach cheek blush, calm tiny relaxed closed smile below the dark nose.
```

---

### 2. 川金丝猴（`goldenmonkey`）— 需补 3 张

- **唯一参考图**：`f:\AI\Zoo-Guide\web\public\assets\mascot\badge-primate.jpg`
- **背景底色**：`#F2EFF9`（浅淡紫纯色）
- **特别注意**：举起挥手的右手、摸肚子的左手、右侧卷曲小尾巴、淡蓝小脸与金色毛发轮廓必须 100% 锁死不动。

#### ③ `goldenmonkey/happy.jpg`（开心眯眼笑）

- **参考图**：仅上传 `badge-primate.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (goldenmonkey_happy) of the EXACT 3D soft-clay baby Golden Snub-nosed Monkey figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, golden spiky hair silhouette, ears, pale-blue face mask, raised waving right hand, left hand on belly, sitting legs, curled golden tail, matte soft-clay lighting, and exact solid flat lavender background (#F2EFF9) as the reference image.
- ONLY change the facial expression (eyes, rosy cheek blush, mouth) so it crossfades seamlessly with the reference image without ghosting.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Joyful squinted smiling eyes (^ ^ upward curved dark-brown happy arcs), warm rosy peach blush on both cheeks, cheerful wider happy smile showing a cute soft pink tongue.
```

#### ④ `goldenmonkey/roar.jpg`（睁眼张嘴发声 / 说话）

- **参考图**：仅上传 `badge-primate.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (goldenmonkey_roar) of the EXACT 3D soft-clay baby Golden Snub-nosed Monkey figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, golden spiky hair silhouette, ears, pale-blue face mask, raised waving right hand, left hand on belly, sitting legs, curled golden tail, matte soft-clay lighting, and exact solid flat lavender background (#F2EFF9) as the reference image.
- ONLY change the mouth expression (keep the wide sparkling glossy dark-brown eyes matching the reference) so it crossfades seamlessly with the reference image for speaking/calling lip-sync without ghosting.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Wide sparkling glossy dark-brown eyes matching the reference image, mouth opened in a cute small rounded happy "O" calling/speaking expression showing a tiny soft pink tongue inside (friendly and adorable for kids, never scary).
```

#### ⑤ `goldenmonkey/cozy.jpg`（温柔闭眼眨眼 / 打盹）

- **参考图**：仅上传 `badge-primate.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (goldenmonkey_cozy) of the EXACT 3D soft-clay baby Golden Snub-nosed Monkey figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, golden spiky hair silhouette, ears, pale-blue face mask, raised waving right hand, left hand on belly, sitting legs, curled golden tail, matte soft-clay lighting, and exact solid flat lavender background (#F2EFF9) as the reference image.
- ONLY change the eyes, subtle blush, and mouth so it is strictly pixel-aligned to the reference image for seamless 165ms blinking.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Peaceful gently closed eyes (downward curved u u eyelids), subtle warm peach cheek blush, calm sweet small closed smile.
```

---

### 3. 丹顶鹤（`crane`）— 分两步共 4 张

- **背景底色**：`#FDF0EA`（浅暖粉橙纯色，与彩羽天空林及蓝孔雀同源）

#### 第一步：先生成 ⑥ `crane/idle.jpg`（基准图）

- **风格参考垫图**（同时上传 2 张，只学画风、材质、光照与构图留白）：
  1. `f:\AI\Zoo-Guide\web\public\assets\mascot\badge-savanna.jpg`
  2. `f:\AI\Zoo-Guide\web\public\assets\mascot\badge-beast.jpg`
  （也可以把刚做好的 `f:\AI\Zoo-Guide\web\public\assets\pets\peacock\idle.jpg` 一起传，鸟类团子比例和 `#FDF0EA` 底色会更统一）
- **Prompt**：
```text
Generate 1 square (1:1, 1024x1024) 3D soft-clay blind-box style cute baby Red-crowned Crane (丹顶鹤) figurine matching the EXACT art style, C4D + Octane matte silicone/clay texture, warm soft studio lighting, glossy dark-brown eyes with dual white catchlights, and solid flat background aesthetic of the reference images.

Character design (crane_idle):
- An adorable front-facing plump Q-version baby Red-crowned Crane figurine (blind-box soft-clay toy proportions, ~2-head chibi round graceful bird body, smooth matte clay, zero noisy feather texture).
- Key species traits: snow-white matte soft-clay round head and plump body, a bright crimson-red rounded crown patch centered on top of the head, clean minimalist jet-black cheek-to-neck plumage collar and black folded wingtips/tailtips contrasting with the snow-white body, a cute centered rounded warm-ochre/olive-yellow crane beak with a gentle sweet smile, and two neat slender dark-gray chibi crane legs tucked/sitting or standing neatly at the bottom with only a soft contact shadow underneath.
- Big wide-set glossy dark-brown eyes with crisp white dual catchlights, gentle sweet smiling expression, facing directly forward.
- Solid flat pastel background #FDF0EA (completely uniform solid color from corner to corner, NO gradient, NO vignette, NO props, NO grass, NO water, NO text, NO watermark).
- CRITICAL FRAMING: Center the full figurine occupying 65%-70% of canvas height, leaving generous clean 16%-18% empty solid #FDF0EA background headroom above the red crown for interactive bouncing, and generous margins on left/right/bottom.
```

> **验图过关后再做第二步**：确认 `crane/idle.jpg` 是纯色 `#FDF0EA` 底、头顶绯红丹顶上方留白 ≥ 16%、正面圆润可爱、无文字杂物。

#### 第二步：以你满意的 `crane/idle.jpg` 为**唯一参考图**，依次生成 ⑦⑧⑨

#### ⑦ `crane/happy.jpg`（开心眯笑 + 微张喙露小舌头）

- **参考图**：仅上传刚刚选定的 `crane/idle.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (crane_happy) of the EXACT 3D soft-clay baby Red-crowned Crane figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, red crown patch, head position, black-and-white plumage markings, wings, slender legs, matte soft-clay lighting, and exact solid flat background color (#FDF0EA) as the reference image.
- ONLY change the facial expression (eyes, rosy cheek blush, beak/mouth) so it crossfades seamlessly with crane/idle.jpg without ghosting.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Joyful squinted smiling eyes (^ ^ upward curved arcs), warm rosy peach blush on both cheeks, cheerful open smiling crane beak showing a tiny cute soft pink tongue.
```

#### ⑧ `crane/roar.jpg`（清亮鹤鸣 / 开口说话）

- **参考图**：仅上传刚刚选定的 `crane/idle.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (crane_roar) of the EXACT 3D soft-clay baby Red-crowned Crane figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, red crown patch, head position, black-and-white plumage markings, wings, slender legs, matte soft-clay lighting, and exact solid flat background color (#FDF0EA) as the reference image.
- ONLY change the beak/mouth expression (keep the wide sparkling glossy dark-brown eyes matching the reference) so it crossfades seamlessly with crane/idle.jpg for speaking/calling lip-sync without ghosting.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Wide sparkling glossy dark-brown eyes matching the reference image, beak opened in a cute small rounded happy "O" calling/speaking expression showing a tiny soft pink tongue inside (friendly and adorable for kids, never scary).
```

#### ⑨ `crane/cozy.jpg`（安静闭眼眨眼 / 打盹）

- **参考图**：仅上传刚刚选定的 `crane/idle.jpg`
- **Prompt**：
```text
Edit the reference image to create a 1:1 (1024x1024) expression variant (crane_cozy) of the EXACT 3D soft-clay baby Red-crowned Crane figurine.

CRITICAL PIXEL-LOCKED CONSISTENCY RULES:
- Keep the EXACT same camera angle, framing, headroom, red crown patch, head position, black-and-white plumage markings, wings, slender legs, matte soft-clay lighting, and exact solid flat background color (#FDF0EA) as the reference image.
- ONLY change the eyes and subtle warm peach cheek blush so it is strictly pixel-aligned to crane/idle.jpg for seamless 165ms blinking.
- NO text, NO icons, NO watermarks, NO extra props.

Expression change:
- Peaceful gently closed eyes (downward curved u u eyelids), subtle warm peach blush on cheeks, calm sweet closed smiling beak identical to the reference image.
```

---

## 四、出图后 10 秒肉眼自检

1. **快速左右切图验对齐**：在看图软件里把 `idle` 和 `happy / roar / cozy` 来回切换，头轮廓、耳朵/冠羽、四肢、背景色应该「纹丝不动」，只有眼睛、腮红、嘴巴在动。
2. **顶部留白**：最高点（耳尖 / 丹顶红冠）到图片顶边留白约占整张图高度的 **1/6** 以上。
3. **纯色底板**：四角颜色一致，没有渐变暗角、地面线或草地。

---

## 五、放好之后怎么交给我收尾

1. 按「二、文件命名与目录总览」的**方式 A**（直接放进 `web/public/assets/pets/koala/`、`goldenmonkey/`、`crane/`）或**方式 B**（统一放到 `web/public/assets/pets/_incoming/` 并按 `koala_happy.jpg` 这类名字命名）放好全部 9 张图。
2. 回来直接回复我：**「图放好了，继续集成」**（如果用方式 B 且改了目录名，顺手贴一下路径）。
3. 剩下的流程全由我自动完成：
   - 统一尺寸与格式校验（`1024×1024` RGB JPG）+ 肉眼验图对齐；
   - 运行 `python scripts/gen-pet-depth.py crane --profile=bird` 生成丹顶鹤无断崖深度图；
   - 对 9 张新图 + 丹顶鹤深度图跑 `image-compress-inplace` 原位无损压缩（`AE=0`）；
   - 跑 `npm run sync:assets` 生成带 `?v=<sha256>` 的资产清单；
   - 在 `web/lib/zoo/petPilot.ts` 注册考拉、川金丝猴、丹顶鹤的 5 部位热区与科普台词；
   - 跑 `npm run verify`（typecheck / lint / test / build）门禁全绿验收。
