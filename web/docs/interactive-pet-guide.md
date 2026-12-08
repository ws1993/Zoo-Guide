# 2.5D 互动萌宠制作与集成规范（Interactive Pet Guide）

> 本文是 Zoo-Guide **2.5D 互动萌宠（路线 B）** 的**唯一规范 owner**：定义资产目录、画幅与留白、
> 四态提示词母模板、无断崖深度图算法、热区与语音契约、以及新增一只动物的标准流水线。
>
> - 架构取舍与排坑记录见 [ADR 0004](./ADR/0004-interactive-pet-25d-route.md)
> - 全站版画插图与 12 展区静态徽章规范见 [asset-art-guide.md](./asset-art-guide.md)
> - 项目级强制门禁见仓库根 [AGENTS.md](../../AGENTS.md)

---

## 1. 硬规格（由着色器与布局决定，不可协商）

| 项 | 规范值 | 依据 |
| --- | --- | --- |
| 资产目录 | `web/public/assets/pets/<animalId>/` | `animalId` 必须与 [data.ts](../lib/zoo/data.ts) 完全一致 |
| 必需文件 | `happy.jpg`、`roar.jpg`、`cozy.jpg`、`depth.png`，以及 `idle.jpg`（若该物种复用现有 `badge-<zoneId>.jpg` 作为 `idle` 可省略，由 `petPilot.ts` 显式指向 `zoneBadgeUrl`） | 由 [sync-assets.mjs](../scripts/sync-assets.mjs) 自动扫描并附加内容指纹 `?v=<sha256前8位>` |
| 表情图尺寸 | **1:1 正方形，`1024×1024`**，JPG（无透明通道） | 详情弹卡 260px（2x 屏 520px）与实验台 320px（2x 屏 640px）清晰覆盖 |
| 深度图尺寸 | **1:1 正方形，`512×512`**，8-bit 灰度 PNG（`L` 模式） | 由 [gen-pet-depth.py](../scripts/gen-pet-depth.py) 生成；严禁手绘或直接用未经膨胀的 AI 原始深度图 |
| 构图占比与安全留白 | 主体居中占画布高度 **65%–70%**；**头顶 / 耳尖 / 鹿角上方强制预留 ≥ 15%–18% 纯色留白** | 着色器弹跳与呼吸向上位移约 4.5%–8%，留白不足会顶到画布上边缘被裁切 |
| 纯色底板契约 | **严格纯色无渐变、无纹理、无地面道具**，且四张图背景色值一致（按展区见下表） | 无 `fgMask` 全局平移形变与前景暖光分离（`isTiger/isPet`）的数学前提 |
| 像素锁定对齐 | `happy / roar / cozy` 必须以 `idle` 为唯一参考图生成，**仅改变眼睛、腮红、嘴巴（最多微抬一只前爪）**，头心、耳缘、斑纹、坐姿与底色严格对齐 | 保证 `idle ↔ cozy` 165ms 眨眼与 `idle ↔ roar` 说话口型零重影 |
| 深色眼斑可读性 | 黑眼圈/深色眼周物种（大熊猫、貉、小熊猫等）的眯眼/闭眼弧线必须带**浅奶油高光轮廓** | 避免深色眼线埋入黑眼斑导致闭眼不可辨 |
| 文字与水印 | **严禁**任何文字、字母、编号、Logo、草地或道具 | 互动气泡与徽标全由 UI 渲染 |
| 原位无损压缩 | 新落盘的表情图与深度图必须经 `image-compress-inplace` 无损压缩（`AE=0`） | 保持资产轻量化且不破坏背景纯色值与像素对齐 |

### 12 展区标准纯色底速查（与 `asset-art-guide.md` §3.2 严格同源）

| 展区 (`zoneId`) | 展区名 | 标准底色 (`bgColor`) | 可复用的现成 `idle` 徽章 |
| --- | --- | --- | --- |
| `panda` | 大熊猫竹谷 | `#E6F2E1`（或 `#EFF5EA`） | `badge-panda.jpg` → 大熊猫 `panda` |
| `beast` | 青岩虎豹岭 | `#FDF2E7` | `badge-beast.jpg` → 东北虎 `tiger` |
| `wolf` | 风声狼谷 | `#EEF2F4` | `badge-wolf.jpg` → 赤狐 `fox` |
| `birds` | 彩羽天空林 | `#FDF0EA` | `badge-birds.jpg` → 红腹锦鸡 `goldenpheasant` |
| `koala` | 桉树考拉屋 | `#EBF5F2` | `badge-koala.jpg` → 考拉 `koala` |
| `primate` | 灵长树冠桥 | `#F2EFF9` | `badge-primate.jpg` → 川金丝猴 `goldenmonkey` |
| `farm` | 软萌牧场坡 | `#FDF1EB` | `badge-farm.jpg` → 羊驼 `alpaca` |
| `austral` | 红土跳跳原 | `#FDF3E5` | `badge-austral.jpg` → 袋鼠 `kangaroo` |
| `savanna` | 阳光大草原 | `#FBF4E3` | `badge-savanna.jpg` → 非洲狮 `lion` |
| `wetland` | 清溪湿地湾 | `#E9F5F7` | `badge-wetland.jpg` → 水獭 `otter` |
| `lake` | 星月天鹅湖 | `#EBF4FA` | `badge-lake.jpg` → 天鹅 `swan` |
| `reptile` | 雨林两爬馆 | `#ECF5ED` | `badge-reptile.jpg` → 树蛙 `treefrog` |

> 同一展区内的其他物种（如阳光大草原里的 `giraffe`、`elephant`、`zebra`）均从零生成 `idle.jpg`，底色沿用所属展区标准色，风格垫图固定传 `badge-savanna.jpg` + `badge-beast.jpg`。

---

## 2. 提示词母模板（唯一 owner）

### 2.1 基准图 `idle.jpg` 母模板（无现成徽章时使用）

风格参考垫图：`web/public/assets/mascot/badge-savanna.jpg` 与 `web/public/assets/mascot/badge-beast.jpg`。

```text
Generate 1 square (1:1, 1024x1024) 3D soft-clay blind-box style cute baby <English Name> figurine matching the EXACT art style, C4D + Octane matte silicone/clay texture, warm soft studio lighting, glossy dark-brown eyes with dual white catchlights, and solid flat background aesthetic of the reference images.

Character design (<animalId>_idle):
- An adorable front-facing sitting Q-version baby <English Name> figurine (blind-box soft-clay toy proportions, ~2 to 2.2-head chibi ratio, round, smooth, huggable, zero noisy fur).
- Key species traits: <写入该动物最核心的轮廓/斑纹/角/耳/喙/尾特征，简洁清晰>.
- Big wide-set glossy dark-brown eyes with crisp white dual catchlights, gentle sweet smile, sitting neatly facing directly forward with soft contact shadow directly underneath.
- Solid flat pastel background <展区 bgColor> (completely uniform, NO gradient, NO props, NO grass, NO text, NO watermark).
- CRITICAL FRAMING: Center the full figurine occupying 65%-70% of canvas height, leaving generous clean 16%-18% empty background headroom above the highest point (ears/horns/crest) for interactive bouncing.
```

### 2.2 三态表情像素锁定母模板（已有 `idle` 后固定执行）

严格参考图：**仅传该物种自己的 `idle` 原图**（已有徽章传 `badge-<zoneId>.jpg`，自建物种传 `pets/<animalId>/idle.jpg`）。

```text
Generate 3 matching 1:1 (1024x1024) expression variants of the exact 3D soft-clay figurine in <idle_path>.

CRITICAL CONSISTENCY RULES for ALL 3 images:
- Keep the EXACT same camera angle, framing, headroom, ears/horns/crest, markings/spots/stripes, sitting body posture, limbs/tail position, matte soft-clay lighting, and solid flat background color as the reference image.
- Only change the facial expression (eyes, rosy cheek blush, mouth; optionally tiny paw wave in happy) so all 4 states crossfade seamlessly like an interactive electronic pet.
- If the species has dark eye patches around the eyes, render squinting/closed eyelid contours with a soft light-cream sculpted highlight so the expression stays clearly legible.
- NO text, NO icons, NO watermarks, NO extra props.

1. happy.jpg: Joyful squinted smiling eyes (^ ^ upward curved arcs), warm rosy peach blush on both cheeks, cheerful wider happy smile (showing a tiny soft pink tongue).
2. roar.jpg (vocal / munching state): Wide sparkling glossy eyes matching reference, mouth opened in a cute small rounded happy "O" speaking/calling/munching expression showing a tiny soft pink tongue (friendly and adorable for kids, never scary).
3. cozy.jpg (blink / doze state): Peaceful gently closed eyes (downward curved u u eyelids), subtle warm peach blush, calm sweet small smile, strictly pixel-aligned to idle for seamless 165ms blinking.
```

### 2.3 五大体型的 1:1 Q 版构图适配口径

| 体型分组 | 代表物种 | 构图处理 |
| --- | --- | --- |
| 圆润团子 | 大熊猫、考拉、小熊猫、羊驼、黑熊 | 标准二头身正面坐姿，肚皮微圆；可抱一件极简标识物（如一小节竹笋）但四态位置锁死 |
| 经典四足大猫/犬科 | 东北虎、狮子、金钱豹、赤狐、灰狼 | 正面坐姿前爪并拢，标志性尾巴从一侧自然卷出（留出 `tail` 热区） |
| 长颈/长耳/长鼻 | 长颈鹿、亚洲象、兔子、袋鼠、梅花鹿 | 2.2 头身压缩颈长/耳长以保留辨识度，**耳尖/角顶上方严格留足 16%–18% 留白** |
| 鸟类 | 丹顶鹤、火烈鸟、孔雀、企鹅、猫头鹰、金刚鹦鹉 | 圆滚滚胖团子鸟身，喙部居中略微前凸（深度图设为最高点），羽冠/尾羽不贴边 |
| 爬行与两栖 | 树蛙、变色龙、陆龟、扬子鳄、眼镜王蛇 | 正面或微 3/4 软萌趴姿/盘坐，圆大眼睛提炼为高光球眼，去鳞片噪点保软陶质感 |

---

## 3. 深度图与着色器防穿帮硬规则

以下三条来自东北虎试点真实踩坑，**任何修改 `TigerPet25D.tsx` 或深度图生成器的改动都必须遵守**：

1. **严禁使用静态 `fgMask` 裁剪形变**：弹跳与呼吸必须在连续 UV 空间对整幅图做平滑形变（纯色底板平移不可见）。若在未移动的 `vUv` 上采样深度做 `mix(vUv, bodyUv, fgMask)`，弹跳时头顶/耳朵超出原轮廓即被硬切。
2. **深度图必须外扩平滑 + 视差必须单调同向**：
   - 使用 [gen-pet-depth.py](../scripts/gen-pet-depth.py) 生成深度图：前景掩码必须向外膨胀约 **32px**（1024px 基准下约 3%）再做高斯平滑，使耳缘、鹿角、尾巴外轮廓处**没有深度断崖**。
   - 着色器视差偏移必须使用单调 `uParallax * depth * 0.024`（`depth ∈ [0, 1]`），**严禁写 `(depth - 0.28)` 之类的零点变号偏移**，否则深色轮廓线内外反向撕裂形成“双影脱节”。
3. **前景暖光必须用角点底色分离**：由于深度图已外扩进纯色背景，随视角扫光（specular/rim）必须基于采样像素与画布角点底色的色差 `isPet = smoothstep(0.03, 0.12, length(color - bgCol))` 仅作用于动物本体，避免纯色底泛白边。

---

## 4. 交互与主站集成契约

1. **5 类标准部位热区**：所有物种实现统一的 `TigerHitZoneId`（`head / snout / belly / tail / paw`），按物种实际解剖自定义文案标签（如大熊猫为「摸圆头 / 点鼻头 / 点竹笋 / 捏小爪 / 挠脚心」，长颈鹿为「摸小角 / 点鼻头 / 挠长脖子 / 逗小尾巴 / 点小蹄子」）。
   - `snout` 固定绑定 `playCall: true`，触发真实动物叫声（经由 `AudioProvider` 全局单通道，防连点误静音）。
   - 台词必须取材自 [data.ts](../lib/zoo/data.ts) 的真实科普特征与冷知识（`fact / luckyTip / food / heightCm`），口吻面向 4–10 岁小朋友。
2. **4 个标准心情槽位**：固定键 `idle / happy / roar / cozy`，通过 `moodLabels`（4 字）与 `shortMoodLabels`（详情卡 2 字短标，如「乖巧 / 眯笑 / 啃竹 / 打盹」）与 `callStatusLabel` 定制物种个性。
3. **语音全自动联动**：遵守 [ADR 0001](./ADR/0001-voice-trigger-design.md) 单通道互斥；在 `DetailModal` 中，右页播放 `call` 时自动切 `roar` + 声波弹跳，播放 `name / kid` 时自动按节拍张嘴闭合。
4. **性能与视觉边界**：
   - 列表与图鉴卡片（[AnimalCard.tsx](../components/zoo/AnimalCard.tsx)）**严禁挂载 WebGL**，仅在物种名旁显示克制的 `✨ 3D萌宠` 胶囊。
   - WebGL 仅在 [DetailModal.tsx](../components/zoo/DetailModal.tsx) 打开时按需挂载，关闭即 `dispose()` 释放纹理与上下文。
   - 详情卡左页顶部强制提供「**✨ 3D 萌宠 / 博物版画**」双态切换，默认进入 3D 萌宠，随时可切回原版 Risograph 插图。

---

## 5. 新增一只 2.5D 互动萌宠的标准 SOP（6 步）

1. **准备 `idle` 底图**：
   - 若该物种已有对应展区徽章（见 §1 速查表），直接复用，无需重复生成 `idle.jpg`；
   - 否则按 §2.1 母模板生成 `1024×1024` 纯底软陶基准图，落盘至 `web/public/assets/pets/<animalId>/idle.jpg`。
2. **生成三态表情并肉眼验对齐**：
   - 按 §2.2 以 `idle` 为唯一参考图生成 `happy.jpg`、`roar.jpg`、`cozy.jpg`；
   - 逐张核对：头心/耳朵/斑纹/底色与 `idle` 一致、黑眼斑 species 闭眼清晰可读、头顶留白 ≥ 15%。
3. **生成无断崖深度图**：
   ```powershell
   cd web
   python scripts/gen-pet-depth.py <animalId> --profile=round   # 可选：round | tall | bird
   ```
   （若复用 `badge-<zoneId>.jpg`，追加 `--idle=public/assets/mascot/badge-<zoneId>.jpg`；有特殊抬爪可追加 `--union-happy`。）
4. **原位无损压缩新产出图**（`AE=0`）：
   ```powershell
   node F:\AI\MCP\image-compress\src\cli.js run web/public/assets/pets/<animalId>/*.jpg web/public/assets/pets/<animalId>/depth.png --min-saving=3
   ```
5. **注册交互配置与同步资产清单**：
   - 跑 `cd web && npm run sync:assets`（扫描 `public/assets/pets/<animalId>/`，生成带 `?v=<sha256>` 的 `ANIMAL_PETS` 清单）；
   - 在 [petPilot.ts](../lib/zoo/petPilot.ts) 新增该物种的 `InteractivePetSpec` 并加入 `INTERACTIVE_PET_REGISTRY`（资产 URL 必须从 `ANIMAL_PETS` 读取，**禁止手写无版本戳路径**）。
6. **门禁验证与实机验收**：
   - 跑 `cd web && npm run verify`（`typecheck → lint → test → build`，其中 `tests/model.test.ts` 会自动校验萌宠注册表与资产指纹完整性）；
   - `npm run preview` 打开对应展区卡片：确认卡片显示 `✨ 3D萌宠`、点开详情卡默认显示萌宠、快速甩鼠标耳缘无脱节、连续点鼻头/戳肚子弹跳头顶无裁切、点击右页语音同步张嘴、可一键切回「博物版画」。

---

## 6. 相关 Owner 表

| 位置 | 职责 |
| --- | --- |
| [interactive-pet-guide.md](./interactive-pet-guide.md) | 2.5D 互动萌宠硬规格、母模板、SOP（唯一规范 owner） |
| [ADR 0004](./ADR/0004-interactive-pet-25d-route.md) | 路线 B 架构决策与排坑记录 |
| [gen-pet-depth.py](../scripts/gen-pet-depth.py) | 外扩无断崖 512×512 深度图通用生成脚本 |
| [sync-assets.mjs](../scripts/sync-assets.mjs) | 扫描 `public/assets/pets/<animalId>/` 并生成 `ANIMAL_PETS` 与 `?v=` 内容指纹 |
| [petPilot.ts](../lib/zoo/petPilot.ts) | 物种互动萌宠注册表（热区判定、心情文案、台词） |
| [TigerPet25D.tsx](../components/zoo/TigerPet25D.tsx) | WebGL 2.5D 深度视差 + 表情过渡 + 粒子 + 语音口型渲染组件 |
| [DetailModal.tsx](../components/zoo/DetailModal.tsx) / [AnimalCard.tsx](../components/zoo/AnimalCard.tsx) | 详情卡双态切换集成与列表发现徽标 |
| [tests/model.test.ts](../tests/model.test.ts) | 注册表物种合法性、资产齐全性与 `?v=` 指纹契约测试 |
| [custom-pet-pipeline.md](./custom-pet-pipeline.md) | **用户上传照片 → 自定义萌宠**的路线决策、实测数据与边界（本规范的"物种"扩展） |
| [petgen/prep-plate.py](../scripts/petgen/prep-plate.py) | 照片/产图 → 合规底板：抠图、构图归一、像素锁定变换、规范门禁（唯一实现） |
| [petgen/prep-plate.py](../scripts/petgen/prep-plate.py) / [petgen/import.mjs](../scripts/petgen/import.mjs) / [petgen/new-pet.mjs](../scripts/petgen/new-pet.mjs) | 自定义萌宠本地管线：出跑图单 → 导入规整（抠图/对齐/深度/登记） |
| [customPet.ts](../lib/zoo/customPet.ts) | 自定义萌宠 spec 工厂 + 通用五热区（不进 `INTERACTIVE_PETS` 静态表） |
| [tests/customPet.test.ts](../tests/customPet.test.ts) | 自定义萌宠：热区、工厂、清单解析、`_custom` 命名空间隔离 |
