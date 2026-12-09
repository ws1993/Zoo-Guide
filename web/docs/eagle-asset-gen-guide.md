# 金雕（老鹰 `eagle`）图片与声音外部生成要求单

> 对应物种档案：`id = "eagle"` · 中文名 **金雕**（`jīn diāo`，上海动物园猛禽区代表性大型老鹰）· 英文名 **Golden Eagle** · 所属展区 **彩羽天空林（`birds`）**。
>
> 当前系统已完成功能入口、图鉴档案、注音与童声台词接入；在图片与音频尚未落盘前，卡片自动显示「待解锁印章」（不 404），语音自动降级为浏览器 Web Speech。你只需按本文约定在外部工具生成素材并放进对应目录，最后跑一次集成命令即可生效。

---

## 一、文件存放位置与命名约定（总览）

所有路径均相对于仓库根目录 `f:\AI\Zoo-Guide\`：

| 类别 | 目标存放路径与文件名 | 格式建议 | 必填性 | 说明 |
| --- | --- | --- | --- | --- |
| **① 动物博物版画插图** | `web\public\assets\animals\eagle.jpg` | `.jpg`（亦支持 `.png` / `.webp`） | **必需** | 卡片与详情页主图；**不要**手动放缩略图，`thumb\eagle-258.webp` 由集成脚本自动生成 |
| **② 动物真实叫声** | `web\public\assets\sounds\eagle.mp3` | `.mp3` | 推荐 | 详情页「听叫声」按钮使用；缺失时自动隐藏按钮 |
| **③ 名称双语语音** | `web\public\assets\tts\name\eagle.mp3` | `.mp3` | 推荐 | 朗读「金雕 · Golden Eagle」；缺失时降级浏览器朗读 |
| **④ 小导游童声（6岁）** | `web\public\assets\tts\curious\eagle.mp3` | `.mp3` | 推荐 | 默认「听小朋友讲」配音；缺失时降级浏览器朗读 |
| **⑤ 小观察家童声（8岁）** | `web\public\assets\tts\scout\eagle.mp3` | `.mp3` | 推荐 | 小观察家音色配音；缺失时降级浏览器朗读 |
| **⑥ 2.5D 互动萌宠（可选）** | `web\public\assets\pets\eagle\idle.jpg`<br>`web\public\assets\pets\eagle\happy.jpg`<br>`web\public\assets\pets\eagle\roar.jpg`<br>`web\public\assets\pets\eagle\cozy.jpg` | `.jpg` | 可选 | 仅当后续要把金雕升级为 3D/2.5D 互动萌宠时才需生成；`depth.png` 由脚本生成，勿手画 |

> **平铺交付备选**：如果不方便分目录放，也可以把全部文件平铺放到一个临时文件夹（例如 `web\public\assets\_incoming\`），按以下文件名命名，告诉我路径即可由我自动归位并集成：
> - 插图：`eagle.jpg`
> - 叫声：`eagle_call.mp3`
> - 语音：`eagle_name.mp3`、`eagle_curious.mp3`、`eagle_scout.mp3`
> - 萌宠（可选）：`eagle_idle.jpg`、`eagle_happy.jpg`、`eagle_roar.jpg`、`eagle_cozy.jpg`

---

## 二、动物博物版画插图要求（`web\public\assets\animals\eagle.jpg`）

依据规范主文档 [asset-art-guide.md](./asset-art-guide.md) 与 [asset-art-prompts.md](./asset-art-prompts.md) 整理。

### 1. 硬规格（必须满足）

| 规范项 | 要求 |
| --- | --- |
| 画幅与分辨率 | **1:1 正方形**，推荐 **`2048×2048`**（`1024×1024` 可接受） |
| 文件名与路径 | `web\public\assets\animals\eagle.jpg`（无需透明通道） |
| 背景底色 | 严格统一暖米白档案纸底色 **`#FBF7EC`** |
| 主体色板 | 深炭墨骨架 **`#2E2B26`** + 1–2 种低饱和点缀色（**暖赭黄、山岩灰褐**） |
| 构图占比 | 单一金雕符号**绝对居中**，主体占画布宽度 **60%–65%**，四周均匀留白 |
| 禁止元素 | **严禁**任何文字、字母、编号、Logo、水印、照片直出、高饱和糖果色或商业渐变 |

### 2. 风格参考垫图（生图时建议同时上传这 3 张）

- `web\public\assets\animals\zebra.jpg`（斑马）
- `web\public\assets\animals\lion.jpg`（狮子）
- `web\public\assets\animals\southtiger.jpg`（华南虎）

### 3. 完整生成提示词（可直接整段复制）

```text
主体动物：金雕（Golden Eagle）。核心特征参考：深棕羽衣配后颈一抹金棕色羽毛，宽大双翅展开像天空滑翔机，弯钩喙和犀利眼神神气十足。
建议功能点缀色（1–2种低饱和色）：暖赭黄、山岩灰褐

将参考照片中的动物主体提炼为一张独立的 1:1 方形「博物图鉴抽象插图 / 视觉符号」（不要保留原照片，不要上下分屏）。

主体提取：抓取动物最具辨识度的核心特征（轮廓、姿态、斑纹/鬃毛/体态比例），将其压缩为极简、可一眼辨认的几何模块化符号。运用几何解构、圆弧切分、负空间与块面组合，既保持高级平面设计的抽象感，又确保普通读者与小朋友都能立刻认出是什么动物，避免过度抽象成看不懂的纯几何图案，也避免退化成写实描边插画。

构图与比例：单一动物符号绝对居中，主体占画布宽度的 60%–65%，四周保留均匀克制的留白，确保无论作为图鉴详情页简介插图还是缩略卡片图标都清晰可读。画面中仅保留极少量、结构克制的辅助几何元素（如 1 组细圆弧轨迹与十字轴线，线条清晰但不抢主体），禁止堆砌多余装饰。严禁在画面中生成任何文字、字母、编号或水印（留给图鉴界面排版）。

色彩与统一规范：背景严格固定为统一的暖米白档案纸底色（#FBF7EC）。主体以深炭墨色（#2E2B26）为骨架主色，并从原动物或生态环境中仅提取 1–2 种克制的低饱和功能色（如暖赭黄、橄榄绿、赤陶橙或灰蓝）作为点缀块面。禁止高饱和糖果色、霓虹色和商业渐变。

材质质感：克制的孔版印刷（Risograph）微弱颗粒与细腻纸张纤维纹理，边缘带有极轻微的实体印刷温度与套色质感，整体干净利落，不要过多脏点或重度复印机污渍。
```

---

## 三、声音素材要求（叫声 + 3 条拟人语音）

### 1. 动物真实叫声：`web\public\assets\sounds\eagle.mp3`

| 参数项 | 要求 |
| --- | --- |
| 格式与编码 | **MP3（`.mp3`）** · 单声道（Mono）· `44.1 kHz` · `192 kbps` |
| 时长与响度 | **≤ 5.00 秒**，首尾加 `0.12–0.15s` 淡入淡出，响度归一化至 **`-16 LUFS`** |
| 素材来源建议 | 可在 Wikimedia Commons 或 iNaturalist 检索 `Aquila chrysaetos` / `Golden Eagle call`（选清亮高亢、背景干净的鸣叫片段），并保留作者与 CC/PD 许可链接，落盘后同步登记到 `web\public\assets\sounds\CREDITS.md` |

### 2. 三条拟人语音（TTS）通用技术规格

依据 [external-tts-gen-guide.md](./external-tts-gen-guide.md)（童声讲解轨）与 [tts-name-audio-spec.md](./tts-name-audio-spec.md)（名称轨，英文音色见 [mimo-voices.json](../lib/audio/mimo-voices.json)）：

| 参数项 | 要求 | 说明 |
| --- | --- | --- |
| 格式与声道 | **MP3（`.mp3`）** · 单声道（Mono）· `24000 Hz` 或 `44100 Hz` | 兼容全平台浏览器 |
| 比特率与响度 | `96–128 kbps` · 约 **`-16 LUFS`**（峰值 ≤ `-1 dBTP`） | 与全站其余 62 个物种音量一致 |
| 首尾静音 | 开头 **≤ `0.15s`**，结尾 **≤ `0.20s`** | 前端逐字跟读字幕绑定音频真实进度，留白过长会错位 |
| 纯净度 | 近讲干声，**严禁背景音乐（BGM）、动物音效或混响** | 仅保留清晰人声 |
| 内容忠实度 | **必须严格逐字合成给定台词**，不要增删词或加开场白 | 保证字幕与配音逐字对齐 |

### 3. 三条 TTS 语音的逐字台词与演绎要求

#### ① 名称双语朗读：`web\public\assets\tts\name\eagle.mp3`

- **逐字文本**：
  ```text
  金雕。Golden Eagle。
  ```
- **音色与节奏**：中文段由豆包自生成（普通年轻女声）、英文段沿用 **Dean**，中间固定 `320ms`；成品 `24 kHz / 单声道 / 96 kbps`，两段各对齐 `-20 LUFS`，口径见 [tts-name-audio-spec.md](./tts-name-audio-spec.md)。**不要用 `gen-tts.mjs --roles=name`**（已硬性报错）：那是「中文苏打 + 220ms」的旧格式。
- **读音核对**：「金雕」读 **`jīn diāo`**（第一声 + 第一声）；英文 **`Golden Eagle`** 流畅连读。

#### ② Lucky 小导游（6岁）：`web\public\assets\tts\curious\eagle.mp3`

- **逐字文本（来自 `web\lib\audio\kid-scripts.json`，请勿增删）**：
  ```text
  哇，快抬头看那只威风凛凛的大老鹰！金雕展开翅膀足足有两米多宽，后颈还闪着阳光一样的金色羽毛，借着山风就能在云朵底下帅气地滑翔！
  ```
- **演绎指令（Prompt / Instruct）**：
  > 一位6岁左右、活泼好奇的中国小朋友，说清晰自然的普通话。声音清脆软萌、富有童真笑意，像在动物园里兴奋地指给同伴看小动物。语速适中偏轻快，遇到感叹号语调自然上扬，逗号和句号处有真实的轻快断句与换气感，不尖锐不刺耳，录音室近讲干净人声。
- **情绪与停顿**：「哇，快抬头看那只威风凛凛的大老鹰！」惊喜上扬；「足足有两米多宽」略加重显赞叹；结尾「帅气地滑翔！」轻快收尾；建议时长 `14–18 秒`。

#### ③ 森林小观察家（8岁）：`web\public\assets\tts\scout\eagle.mp3`

- **逐字文本（来自 `web\lib\audio\kid-scripts.json`，请勿增删）**：
  ```text
  猜猜金雕飞在几百米高空，为什么还能看清地面草丛里的小兔子？因为它的视力比人类强四到八倍，加上强壮的弯钩嘴和利爪，是当之无愧的天空王者！
  ```
- **演绎指令（Prompt / Instruct）**：
  > 一位8岁左右、机灵自信的中国小学生，像森林自然探索小队长一样播报观察线索。说标准清晰的普通话，声音明亮有朝气，提问句尾音自然上扬，重音准确、断句利落，带着发现新线索的小得意和节奏感，录音清晰干爽。
- **情绪与停顿**：第一句问号后停顿约 `0.35s` 留悬念；「四到八倍」「弯钩嘴和利爪」吐字利落；「天空王者！」自信明亮收尾；建议时长 `14–18 秒`。

---

## 四、（可选）2.5D 互动萌宠生图要求

> 当前阶段金雕先作为标准图鉴物种接入，**不需要**强制生成以下 4 张图。如果你顺手也想把它做成详情页可摸头/可互动的 2.5D 软陶萌宠，可按以下规范生成并放到 `web\public\assets\pets\eagle\`，完成后告诉我即可补齐 `depth.png` 与 `petPilot.ts` 注册。

- **尺寸与底色**：`1024×1024`（1:1 JPG），纯色底固定为彩羽天空林标准色 **`#FDF0EA`**（严格无渐变、无纹理、无文字）；主体居中占高度 **65%–70%**，头顶上方留白 **≥ 16%–18%**。
- **风格参考垫图（仅生成 `idle.jpg` 时上传）**：`web\public\assets\mascot\badge-savanna.jpg` 与 `web\public\assets\mascot\badge-beast.jpg`。

### 1. 基准图：`web\public\assets\pets\eagle\idle.jpg`

```text
Generate 1 square (1:1, 1024x1024) 3D soft-clay blind-box style cute baby Golden Eagle figurine matching the EXACT art style, C4D + Octane matte silicone/clay texture, warm soft studio lighting, glossy dark-brown eyes with dual white catchlights, and solid flat background aesthetic of the reference images.

Character design (eagle_idle):
- An adorable front-facing perched Q-version baby Golden Eagle figurine (blind-box soft-clay toy proportions, ~2-head chibi round plump bird body, smooth, huggable, zero noisy feathers).
- Key species traits: rich warm dark-brown matte soft-clay plumage with a soft golden-ochre crown and nape sheen, cute rounded folded wings resting neatly on both sides, a small smooth warm-yellow curved eagle beak centered on the face with a friendly gentle expression, and two chubby soft-yellow chibi bird feet tucked neatly at the bottom with only a soft contact shadow underneath.
- Big wide-set glossy dark-brown eyes with crisp white dual catchlights, sitting neatly facing directly forward.
- Solid flat pastel background #FDF0EA (completely uniform, NO gradient, NO props, NO branch, NO grass, NO text, NO watermark).
- CRITICAL FRAMING: Center the full figurine occupying 65%-70% of canvas height, leaving generous clean 16%-18% empty background headroom above the top of the head for interactive bouncing.
```

### 2. 三态表情图：`happy.jpg` / `roar.jpg` / `cozy.jpg`

> **参考图规则**：**只上传刚刚生成的 `web\public\assets\pets\eagle\idle.jpg` 作为唯一参考图**，锁死轮廓、翅膀、爪子、光照与 `#FDF0EA` 背景色，只改眼睛、腮红与嘴巴。

```text
Generate 3 matching 1:1 (1024x1024) expression variants of the exact 3D soft-clay baby Golden Eagle figurine in eagle/idle.jpg.

CRITICAL CONSISTENCY RULES for ALL 3 images:
- Keep the EXACT same camera angle, framing, headroom, round head contour, golden nape sheen, folded wings, chubby yellow feet, matte soft-clay lighting, and solid flat pastel background (#FDF0EA) as the reference image.
- Only change the facial expression (eyes, rosy cheek blush, beak opening) so all 4 states crossfade seamlessly like an interactive electronic pet.
- NO text, NO icons, NO watermarks, NO extra props.

1. happy.jpg: Joyful squinted smiling eyes (^ ^ upward curved arcs), warm rosy peach blush on both cheeks, cheerful happy slightly open beak smile.
2. roar.jpg (calling / speaking state): Wide sparkling glossy eyes matching reference, cute small rounded open beak calling/speaking expression showing a tiny soft pink tongue inside (friendly and adorable for kids, never scary).
3. cozy.jpg (blink / doze state): Peaceful gently closed eyes (downward curved u u eyelids), subtle warm peach blush, calm closed beak, strictly pixel-aligned to idle for seamless 165ms blinking.
```

---

## 五、文件放好后的集成与验收命令

把图片/声音放进上述目标目录后，在 `web\` 目录执行：

```powershell
cd f:\AI\Zoo-Guide\web
npm run integrate:assets   # 自动补齐 258px 预览图并重新生成带 ?v= 内容指纹的 assets.generated.ts
npm run verify             # typecheck -> lint -> test -> build 全链路门禁
```

若补充了 `eagle.mp3` 叫声，请一并把录音来源与许可补进 `web\public\assets\sounds\CREDITS.md`；若生成了 `tts\name\eagle.mp3`，可额外运行 `npm run check:tts -- --animal=eagle` 核验读音。
