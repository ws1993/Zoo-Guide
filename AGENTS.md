# Zoo-Guide 项目协作协议

> 本文件是**项目级**规则。跨 agent 的通用协议在 `~/.pi/agent/AGENTS.md`，此处只写本仓库独有的约束。
> `web/AGENTS.md` 由 `next dev` 自动维护（Next.js 版本提示），**不要手改**，也不要往上加内容。

---

## 一、图片集成工作流（强制门禁）

**触发词**（任一命中即按本流程执行，不要凭直觉只搬文件）：
「集成这张图 / 这批图」「把新图片加进系统」「上新插图」「换掉某个物种的图」
「把 studio 里的图同步过来」「更新展区徽章 / 萌宠图」

> 出一张新图前先读 [`web/docs/asset-art-guide.md`](web/docs/asset-art-guide.md)（母模板 + 硬规格）与
> [`web/docs/asset-art-prompts.md`](web/docs/asset-art-prompts.md)（逐物种特征与点缀色）。
### 步骤

1. **落原图**：动物插图 → `web/public/assets/animals/<animalId>.<ext>`；
   萌宠/展区徽章 → `web/public/assets/mascot/<name>.<ext>`（`lucky-guide`、`badge-<zoneId>`）。
   文件名匹配忽略大小写与 `_`/`-`（`red_panda.jpg` 命中 `id=redpanda`）。
2. **跑集成命令（唯一入口）**：
   ```powershell
   cd web
   npm run integrate:assets
   ```
   这条命令做两件事，顺序固定：`check:thumbs`（核对并补齐 258px 预览图）→ `sync:assets`（重新生成资产清单）。
3. **读回执并转述**：输出必须包含「缩略图齐全」或「已补齐 N 张」，以及「插图 / 缩略图 / 萌宠」计数。
   - 报「发现缩略图缺口」并自动补齐 → 正常，把补齐张数如实告诉用户。
   - 退出码非 0 → **停止集成**，把缺口清单原样贴给用户，不要靠手工拷 webp 绕过。
4. **验收**：`npm run build && npm run preview`，看该物种卡片出图、点击能看原图；缺图物种显示待解锁印章（不 404）。

### 硬约束

- **不允许跳过缩略图检查**：先把原图拷进 `public/` 就宣布「集成完成」属违规，必须走第 2 步。
- **不允许手工伪造缩略图**：`thumb/*-258.webp` 是构建产物（`.gitignore` 已排除），由脚本生成；
  手工放图会让 manifest 与像素尺寸对不上，`check:thumbs -- --check` 会报「已过期」。
- **不允许改规格跳过检查**：`258` 定义在 `web/scripts/lib/thumbs.mjs`，改它要同时改 ADR 0002 与各展示位尺寸论证（详情卡 260px 位必须 ≈ 预览图宽度，否则会被放大变糊）。
- 只检查不写盘的场合（CI、交付前自检）用 `npm run check:thumbs -- --check`：齐全退出 0，有缺口退出 1。
- **换图/换音必走重建**：资产 URL 带内容指纹版本戳（`?v=<sha256 前 8 位>`，由 `sync-assets.mjs` 生成），
  同名文件被替换后浏览器靠新 URL 绕开 `/assets/` 的 `immutable` 长缓存；手工改清单里的 `?v=` 属违规。

### 相关 owner（改了要一起改）

| 位置 | 职责 |
| --- | --- |
| `web/scripts/lib/thumbs.mjs` | 目标目录、258px 规格、幂等判据、校验逻辑（唯一 owner） |
| `web/scripts/check-thumbs.mjs` | 集成门禁：缺/过期/孤儿 → 自动补齐 → 复验 |
| `web/scripts/gen-thumbs.mjs` | 生成 CLI（`--force` 全量重算） |
| `web/scripts/sync-assets.mjs` | 扫描原图与缩略图，生成 `lib/zoo/assets.generated.ts`；唯一 owner 的内容指纹版本戳（`?v=`）也在这里 |
| `web/lib/zoo/model.ts` | `thumbUrl`、`zoneBadgeThumbUrl()`、`LUCKY_MASCOT_THUMB_URL` |
| `web/docs/ADR/0002-thumbnail-strategy.md` | 为什么只要一档预览图、为什么 258px（含 208→258 修订记录） |
| `web/docs/asset-art-guide.md` | 出图画风母模板、1:1 规格、命名规则（唯一 owner）；逐物种可变字段在 `asset-art-prompts.md` |

---

## 二、2.5D 互动萌宠制作与集成工作流（强制门禁）

**触发词**（任一命中即按本流程执行，不要凭直觉只出图或只改组件）：
「做个 3D 萌宠」「再做个 XX 萌宠」「把 XX 做成可互动萌宠」「新增互动萌宠」「批量生成萌宠」

> 制作前必读唯一规范 owner：[`web/docs/interactive-pet-guide.md`](web/docs/interactive-pet-guide.md)（硬规格、母模板、防穿帮规则、SOP）与
> [`web/docs/ADR/0004-interactive-pet-25d-route.md`](web/docs/ADR/0004-interactive-pet-25d-route.md)（路线 B 决策与排坑记录）。

### 步骤

1. **确定 `idle` 基准图**：若该物种已有展区软陶徽章（`badge-<zoneId>.jpg`）直接复用；否则按 `interactive-pet-guide.md` §2.1 生成 `1024×1024` 纯底软陶基准图至 `web/public/assets/pets/<animalId>/idle.jpg`（头顶/耳尖上方留白 ≥ 15%）。
2. **生成像素锁定三态表情**：仅以该物种 `idle` 为唯一参考图，按 §2.2 生成 `happy.jpg`、`roar.jpg`、`cozy.jpg` 到 `web/public/assets/pets/<animalId>/`，肉眼核对头心/耳缘/斑纹/底色严格对齐（深色眼斑物种闭眼弧线必须带浅奶油高光）。
3. **生成无断崖深度图**：
   ```powershell
   cd web
   python scripts/gen-pet-depth.py <animalId> --profile=round   # round | tall | bird；复用徽章加 --idle=...
   ```
4. **原位无损压缩**：对本轮新落盘的 `pets/<animalId>/*.jpg` 与 `depth.png` 跑 `image-compress-inplace`（`AE=0`）。
5. **同步清单并注册热区**：跑 `cd web && npm run sync:assets` 生成带 `?v=<sha256>` 的 `ANIMAL_PETS`，再在 `web/lib/zoo/petPilot.ts` 新增该物种 `InteractivePetSpec`（通过 `resolvePetAssets` 取清单 URL）并加入 `INTERACTIVE_PET_REGISTRY`。
6. **门禁验证与实机验收**：跑 `cd web && npm run verify`（含 `tests/model.test.ts` 的萌宠注册表与版本戳契约测试）并预览确认：卡片带 `✨ 3D萌宠` 徽标、详情卡默认进 3D 萌宠且可切回「博物版画」、快速甩鼠标与弹跳无切头/无耳脱节、与右页语音单通道同步。

### 硬约束

- **严禁恢复静态 `fgMask` 裁剪形变**：会导致弹跳时头顶/耳朵被隐形框切掉。
- **严禁使用未外扩膨胀的深度图或零点变号视差（如 `depth - 0.28`）**：会导致耳缘/鹿角出现双影脱节；深度图必须经 `scripts/gen-pet-depth.py` 生成。
- **严禁手写无 `?v=` 版本戳的资产路径**：所有萌宠图与深度图必须由 `sync-assets.mjs` 扫描出内容指纹。
- **严禁在列表/图鉴卡片挂载 WebGL**：WebGL 只允许在 `DetailModal` 打开时按需挂载、关闭即释放。

### 相关 owner（改了要一起改）

| 位置 | 职责 |
| --- | --- |
| `web/docs/interactive-pet-guide.md` | 2.5D 互动萌宠硬规格、母模板、SOP（唯一规范 owner） |
| `web/docs/ADR/0004-interactive-pet-25d-route.md` | 路线 B 架构决策与两类着色器排坑记录 |
| `web/scripts/gen-pet-depth.py` | 通用 512×512 外扩无断崖深度图生成脚本 |
| `web/scripts/sync-assets.mjs` | 扫描 `public/assets/pets/<animalId>/` 并生成 `ANIMAL_PETS` 内容指纹 |
| `web/lib/zoo/petPilot.ts` | 物种互动注册表、5 部位热区、心情文案与台词 |
| `web/components/zoo/TigerPet25D.tsx` | WebGL 2.5D 深度视差 + 四态交叉淡入 + 粒子 + 语音口型渲染组件 |
| `web/docs/custom-pet-prompt-guide.md` | **用户照片 → 四态萌宠提示词手册**：四段提示词、底色选择、构图硬规格、深度图与自检（纯出图流程，无本地加工脚本） |
| `web/lib/zoo/customPet.ts` | 自定义萌宠 spec 工厂 + 通用五热区（不进 `INTERACTIVE_PETS` 静态表） |
| `web/app/pet-studio/page.tsx` | 自定义萌宠展示页（清单驱动，运行期 fetch） |
| `web/components/zoo/PetModel3DStage.tsx` | Three.js GLB 舞台：加载/骨骼动画/360° 旋转/果冻弹跳/无模型时的浮雕占位 |

---

## 三、其他既有约定（摘要，细节见 `web/docs/`）

- 内容与资产都是**构建期生成**：`data.ts`（`gen:data`）、`assets.generated.ts`（`sync:assets`）。
  因此「只上传文件不重新构建」不会生效。
- 全部派生逻辑收口在 `web/lib/zoo/model.ts`；组件是受控的，状态只在 `ZooApp`。
- 提交前跑 `cd web && npm run verify`（typecheck → lint → test → build）。
- 语音交互的既有决策见 `web/docs/ADR/0001-voice-trigger-design.md`，别绕过单通道互斥。

---

## 四、README 双份同步（强制门禁）

仓库有两份 README，**内容同源，位置不同**：

| 文件 | 角色 | 能否手改 |
| --- | --- | --- |
| `web/README.md` | **唯一真源（owner）** | 只改这里 |
| `README.md`（仓库根） | 自动生成的镜像，给 GitHub 首页看 | **禁止手改**，会被覆盖 |

### 为什么不能直接复制

`web/README.md` 里的链接与行内路径都是**相对 web 目录**的（`docs/screenshots/`、`docs/ADR/`、`lib/zoo/`）。
原样复制到仓库根，5 张宣传图与 11 个文档链接会全部指向不存在的文件。

因此同步器会做**路径前缀改写**：镜像里的本地路径统一加 `web/`，
外链、锚点、`npm run xxx` 这类命令，以及代码块内部一律保持原样。

### 三条硬约束

1. **只改真源**：任何 README 内容修改都落在 `web/README.md`，改完立刻同步：
   ```bash
   cd web && npm run sync:readme
   ```
2. **禁止手改根 README**：根文件顶部有「自动生成」横幅；手改会在下次同步被覆盖，并让 CI 变红。
3. **提交前自查**：
   ```bash
   cd web && npm run check:readme
   ```
   一致退出 0；漂移退出 1 并打印首个差异行。

### 自动拦截

- `web-ci.yml` 在 `push` / `pull_request` 上都会跑 `npm run check:readme`，漂移直接失败；
- 注意 CI 的 `working-directory` 是 `web`，但它校验的是**仓库根**的镜像文件；
- 若改了 `web/README.md` 却忘了同步，CI 报的就是「根 README.md 已与 web/README.md 不一致」。

### 相关 owner（改了要一起改）

| 位置 | 职责 |
| --- | --- |
| `web/README.md` | 内容唯一真源 |
| `web/scripts/sync-readme.mjs` | 同步与校验器；路径前缀改写规则（`WEB_SUBDIRS`）也在这里 |
| `README.md` | 生成产物，随真源变化 |
| `web/package.json` | `sync:readme` / `check:readme` 两个入口 |
| `.github/workflows/web-ci.yml` | 漂移拦截步骤 |

---

## 五、语音音轨制作与集成（强制门禁）

**触发词**（任一命中即按本流程执行，不要凭感觉挑脚本）：
「加声音」「补语音」「读名字 / 名称朗读」「听小朋友讲」「新增物种的语音」「换某条语音」

### 三条音轨，三个入口，不许串

| 音轨 | 落地 | 唯一入口 |
| --- | --- | --- |
| 名称朗读 | `web/public/assets/tts/name/<id>.mp3` | `tts-test/rollout/scripts/make_name_audio.py`（口径：`web/docs/tts-name-audio-spec.md`） |
| 童声讲解（6 岁 / 8 岁） | `web/public/assets/tts/curious/<id>.mp3`、`tts/scout/<id>.mp3` | 外部 TTS：以基准音频克隆 + 固定后处理链（口径：`web/docs/external-tts-gen-guide.md` 第五节）。**不再用 `npm run gen:tts`** |
| 真实叫声 | `sounds/<id>.mp3` | 外部素材（Wikimedia Commons 等）+ ffmpeg 处理，登记到 `sounds/CREDITS.md` |

### 硬约束

- **名称轨禁止走 `gen-tts.mjs --roles=name`**：脚本已硬性报错。名称语音自 2026-12-08 起改为「中文豆包 `text_to_audio_plus` 自生成 + 英文 Dean」，中英间隔 `320ms`、`24 kHz / 单声道 / 96 kbps`、两段各 `-20 LUFS`；旧的「中文苏打 + 220ms」是废口径。
- **新增物种没有 `backup-name` 原素材时**，英文用 `name.enPresetVoice`（Dean）单独合成到 `en-overrides/<id>.mp3`，构建时 `--en` 传入，并在 `spec.json → known_exceptions` 里记一条。
- **童声台词唯一真源是 `web/lib/audio/kid-scripts.json`**：改台词必须重生成对应 mp3，气泡逐字高亮吃真实音频进度，文本与音频不许各改一半。
- **新增 / 重做童声讲解禁止走 `npm run gen:tts`（小米 MiMo）**：那条链出的是另一套童声音色，只给新物种用会在列表里听出「换了个人」。`gen:tts` 自 2026-12-09 起只作对比试验工具，不是童声落盘入口。要整体换音色必须 126 条一起换，且重算 `atempo` 系数。
- **童声基准音色锁在 `tts/curious/tiger.mp3`（16.98s）与 `tts/scout/tiger.mp3`（14.33s）两条**：新生成的每一条都用对应角色那条做参考音频克隆，禁止另挑音色，也禁止覆盖这两条文件本身——换基准等于 126 条整站重录。
- **童声后处理链与验收是固定值**：`atempo=0.91` → 掐首尾静音 → `24 kHz / 单声道` → `loudnorm I=-16:TP=-1.5` → `alimiter limit=0.84` → `96 kbps MP3`。缺 `atempo` 会赶字，缺限幅会削波（单靠 loudnorm 实测冲到 +1.5 dBFS）。验收：节奏 0.22–0.30 秒/字、时长 11–21s、真峰值 ≤ −1 dBFS、首端静音 ≤ 0.08s。
- **叫声规格**：≤ 5s、单声道 44.1 kHz / 192 kbps、`-16 LUFS`、首尾 `0.12–0.15s` 淡入淡出；来源、作者、许可链接必须写进 `CREDITS.md`。
- **音频改动后必须重跑 `npm run sync:assets`**（`gen:tts` 会自动跑）。`assets.generated.ts` 里的 `?v=<sha256>` 是内容指纹，禁止手写或手改。
- 名称轨验收：`cd web && npm run check:tts -- --animal=<id>`，全量失败数不得高于基线（panda、macaque 固有 2 条 + sloth、hippo 分段误判）。童声讲解轨没有自动门禁，必须人工抽听。

### 相关 owner（改了要一起改）

| 位置 | 职责 |
| --- | --- |
| `web/docs/tts-name-audio-spec.md` | 名称轨唯一规范 owner（成品形态、分界规则、新增物种流程） |
| `tts-test/rollout/spec.json` | 名称轨机器参数（采样率、响度、320ms、分界阈值、known_exceptions） |
| `tts-test/rollout/scripts/make_name_audio.py` | 名称轨构建 CLI；`_raw-zh/` 中文源、`backup-name/` 原素材、`en-overrides/` 英文补音 |
| `web/docs/external-tts-gen-guide.md` | 童声讲解唯一口径：基准音色、prompt 模板、后处理链、验收阈值（第五节） |
| `web/public/assets/tts/{curious,scout}/tiger.mp3` | 童声基准声纹，禁止替换或被重生成覆盖 |
| `web/scripts/gen-tts.mjs` | 小米 MiMo 生成器，仅供对比试验；对 `--roles=name` 报错，不再是新增物种的童声落盘入口 |
| `web/lib/audio/kid-scripts.json` | 童声台词唯一真源（前端逐字高亮也读它） |
| `web/lib/audio/mimo-voices.json` | 童声音色与演绎指令；name 角色只保留 `enPresetVoice`（Dean） |
| `web/scripts/check-tts.mjs` | 名称轨门禁（时长结构、基频起伏、浊音有效率） |
