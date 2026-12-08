# 照片 → 四态萌宠：提示词手册（纯出图，无脚本）

> 这份文档只做一件事：给你**可直接复制到 Gemini / Antigravity / 混元等网页端**的提示词和出图硬规格。
> 项目里不再有把照片加工成资产的脚本——**出图必须一次到位**，没有抠图、对齐、构图归一做兜底。
> 物种萌宠（水豚/长颈鹿/大熊猫/东北虎）的规范在 [interactive-pet-guide.md](interactive-pet-guide.md)，别和本文混。

---

## 一、开工前定两件事

### 1. 形象 ID 与落盘目录

```text
web/public/assets/pets/_custom/<id>/
    idle.<任意后缀>     基准图（其余三张的唯一参考）
    happy.<任意后缀>    开心眯笑
    roar.<任意后缀>     张嘴出声
    cozy.<任意后缀>     闭眼打盹
    depth.png           512×512 深度图（见第四节）
```

`<id>` 只用小写字母、数字、连字符，不能以下划线开头（`_custom` 本身是保留命名空间）。
文件名必须带槽位名（`idle` / `happy` / `roar` / `cozy`），后缀无所谓。

### 2. 选底色（决定边缘干不干净）

| 宠物毛色 | 底色 | 值 |
| --- | --- | --- |
| 白毛、浅色毛（白猫、萨摩耶、浅金毛） | **深底** | `#2E2A28` |
| 其他（深色、花色、橘色、黑毛） | **浅底**（默认） | `#FFF6EE` |

底色一旦选定，**四张图必须是同一个值**，一个像素都不能偏。这是后面做抠图与合成的前提。

---

## 二、第 1 张：idle（基准图，必须先跑）

**输入**：你自己的宠物照片，一张即可。正面、全身、光线均匀最好。

**提示词**（整段复制，把 `${fill}` 换成你的底色值）：

```text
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
```

**出图后自检**（任一条不过就重跑，别手工裁图）：

- [ ] 四角取色一致，没有渐变、没有地面线、没有背景投影
- [ ] 头顶到画布顶有明显空白（约六分之一）
- [ ] 主体居中、正面朝前、坐姿
- [ ] 花纹、耳形、吻部与照片一致

存成 `idle.png`（或 `.jpg`）。

---

## 三、第 2~4 张：三态表情（唯一参考图 = 刚出的 idle）

**上传的是你刚存下的 `idle`，不是原始照片。** 三张都必须从同一张 idle 出发，只改脸。

> 为什么必须同一张：三态要逐像素叠在同一栅格上做交叉淡入。模型一旦改了构图（头变大、耳朵移位、底色偏移），切换时就会看见重影。

### 第 2 张：happy（开心眯笑）→ 存为 `happy.png`

```text
Using the provided image, change ONLY the facial expression. Keep everything else exactly the same.

MUST STAY IDENTICAL: camera angle, framing, head position and size, ear shape, fur colours and markings, eye colour, nose, body posture, limbs, tail, matte soft-clay lighting, and the exact flat background colour ${fill}.

ONLY change: eyes, cheek blush, mouth.

New expression: joyful squinted smiling eyes (upward curved happy arcs), warm rosy peach blush on both cheeks, cheerful open smile showing a tiny soft pink tongue.

NO text, NO icons, NO watermark, NO extra props, NO background change, no re-composition.
```

### 第 3 张：roar（张嘴出声）→ 存为 `roar.png`

```text
Using the provided image, change ONLY the mouth. Keep everything else exactly the same.

MUST STAY IDENTICAL: camera angle, framing, head position and size, ear shape, fur colours and markings, eye colour and shape, nose, body posture, limbs, tail, matte soft-clay lighting, and the exact flat background colour ${fill}.

ONLY change: the mouth. Keep the eyes wide open and identical to the provided image.

New expression: mouth opened in a cute small rounded "O" speaking/calling shape, showing a tiny soft pink tongue. Friendly and adorable for children, never scary.

NO text, NO icons, NO watermark, NO extra props, NO background change, no re-composition.
```

### 第 4 张：cozy（闭眼打盹）→ 存为 `cozy.png`

```text
Using the provided image, change ONLY the eyes and add a subtle blush. Keep everything else exactly the same.

MUST STAY IDENTICAL: camera angle, framing, head position and size, ear shape, fur colours and markings, nose, body posture, limbs, tail, matte soft-clay lighting, and the exact flat background colour ${fill}.

ONLY change: eyes and slight cheek blush.

New expression: peaceful gently closed eyes (soft downward curved eyelids), subtle warm peach blush, calm sweet small smile identical to the provided image.

NO text, NO icons, NO watermark, NO extra props, NO background change, no re-composition.
```

**三态自检**：把四张图叠在一起快速切换，头轮廓、耳缘、斑纹、底色要**纹丝不动**，只有五官在变。

---

## 四、深度图 `depth.png`

2.5D 视差靠它。两种做法，任选：

1. **本地生成（推荐，项目内已有脚本）**：
   ```powershell
   cd web
   python scripts/gen-pet-depth.py <id> --profile=round
   ```
   输出 512×512、外扩膨胀、无断崖，直接落到 `public/assets/pets/_custom/<id>/depth.png`。
   `--profile` 取 `round`（圆脸兽）/ `tall`（长颈）/ `bird`（鸟）。

2. **外部模型出图**：用任意单目深度模型（Depth Anything / MiDaS）对 `idle` 出一张灰度深度图，缩放到 **512×512**，
   **白 = 近、黑 = 远**，主体外轮廓要比可见轮廓略微外扩一圈。不能直接拿原图当深度图，也不能做 `depth - 0.28` 这类零点偏移，
   否则耳缘会双影。

---

## 五、放进去、构建、看效果

```powershell
cd web
npm run sync:assets      # 扫描 _custom/<id>/，生成带内容指纹的 CUSTOM_PETS
npm run build
npm run preview
```

打开 `/pet-studio.html`。清单里没有的 id 不会渲染（缺图就跳过，不会出半成品）。

清单 `public/assets/pets/_custom/pets.json` 可手写，字段：

```json
{
  "version": 1,
  "pets": [
    {
      "id": "mycat",
      "name": "我家的猫",
      "bgColor": "#f3e7d6",
      "callStatusLabel": "喵喵",
      "lines": { "head": "摸摸头" }
    }
  ]
}
```

`lines` 可省略，缺省用通用台词。

---

## 六、常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 头顶空白不够 / 主体太小 | 出图构图偏离规格 | 重跑那张，强调 16%-18% 留白与 65%-70% 占高；**不要手工裁图** |
| 三态切换有重影 | 模型改了构图（头变大、耳朵移位） | 重跑该张，强调 `no re-composition`，参考图必须是同一张 idle |
| 主体边缘一圈底色 | 浅色宠物 + 浅底 | 换深底 `#2E2A28` 重跑四张 |
| 视差时耳朵/尾巴脱节 | 深度图有断崖或零点被偏移 | 用 `gen-pet-depth.py` 重出，别手改公式 |
| 文件名不认 | 没带槽位名 | 改成 `idle.png` / `happy.png` / `roar.png` / `cozy.png` |

---

## 七、相关文件

| 位置 | 职责 |
| --- | --- |
| `web/lib/zoo/customPet.ts` | 清单类型 + spec 工厂 + 通用五热区（运行时，保留） |
| `web/app/pet-studio/page.tsx` | `/pet-studio` 展示页（运行时，保留） |
| `web/scripts/sync-assets.mjs` | 扫描 `_custom/` 生成 `CUSTOM_PETS`，资产 `?v=` 唯一发号方 |
| `web/scripts/gen-pet-depth.py` | 512×512 外扩无断崖深度图生成（本地工具，保留） |
| `web/docs/interactive-pet-guide.md` | 物种萌宠（水豚等）的硬规格与母模板 |

> 已移除：`scripts/petgen/`（`prep-plate.py` 抠图对齐、`new-pet.mjs` 跑图单、`import.mjs` 导入、`register.mjs` 登记）。
> 出图与构图合规改由本文档的提示词规格保证，不再有后处理兜底。
