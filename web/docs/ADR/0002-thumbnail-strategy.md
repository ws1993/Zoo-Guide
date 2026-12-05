
# ADR 0002 · 图片资源分档：258px 单档预览图 + 按需原图

- 状态：已采纳（Accepted）
- 日期：2026-12-04
- 决策者：项目实现方（基于用户需求「优化动物图片的加载性能：生成并展示 208px 缩略图，并支持进一步查看原图」）

## 背景

站点原有的插图与徽章都是 1:1 大图：

| 资源 | 数量 | 单张体积 | 小尺寸展示位 |
| --- | --- | --- | --- |
| `public/assets/animals/*.jpg` | 39 | ~300 KB | 卡片插图 104px、详情弹卡 260px |
| `public/assets/mascot/badge-*.jpg` | 11 | ~340 KB | 地图圆徽 58px、检视页 92px |
| `public/assets/mascot/lucky-guide.jpg` | 1 | ~388 KB | 萌宠浮窗 76px |

首屏实测：地图圆徽 + 萌宠 + 卡片共加载 3.8 MB 图片，全部按原图解码，与展示尺寸严重不匹配，
是「加载过慢」的主因。静态导出（`output: 'export'`）下 Next 的图片优化管线不可用，
不能依赖 `next/image` 的按需转码。

候选方案：

- **A. 运行时按需转码**：引入图片 CDN 或在 Serverless 端点转码 —— 与静态导出托管方式冲突，且新增运行时依赖。
- **B. 构建期生成缩略图**：加一步构建脚本，产出固定尺寸的缩略图文件，页面按展示位选档。
- **C. 全部换成低清图**：牺牲详情页清晰度。

## 决策

**采用 B：构建期用 `sharp` 生成 258px 宽 webp 预览图，全站单档使用（原 208/258 两档已在文末修订中合并）。**

- 预览图：`public/assets/{animals,mascot}/thumb/<name>-258.webp`，由 `scripts/gen-thumbs.mjs` 生成，
  `predev` / `prebuild` 自动执行。
- 全站唯一一档（卡片 104px、圆徽 58px、浮窗 76px、检视页 92px、详情弹卡 260px）一律用预览图。
- 原图只用于用户主动发起的「查看原图」全屏查看器（卡片与详情卡的插图都可点开）。
- 清单里新增 `ANIMAL_ART_THUMBS` / `MASCOT_THUMBS`，模型层暴露 `animal.thumbUrl`、
  `zoneBadgeThumbUrl()`、`LUCKY_MASCOT_THUMB_URL`，缺预览图时组件回退原图（不出现空位）。

## 理由

1. **与原图的解码成本成正比的是像素数，不是文件数。** 258×258 预览图单张约 5 KB，58 张合计 317 KB；
   徽章 13 张 47 KB。首屏图片从 20.9 MB（全量原图）降到 364 KB（约 −98.3%），且解码的像素量下降两个数量级。
2. **静态导出下构建期生成是唯一不引入运行时依赖的路径。** 产物仍是纯静态文件，Vercel/CDN 长缓存规则不变。
3. **258px 覆盖所有展示位**：104px 卡片位需 208px（2x）、58px 圆徽只需 116px、76px 浮窗 152px，
   而 260px 详情弹卡 1:1 需要 260px —— 258px 一档即可全部覆盖，不必按位生成多档。
4. **详情页保清晰、原图仍可达。** 260px 详情位用 258px 预览图基本 1:1（放大 1.008 倍，肉眼不可辨），
   不再为清晰度单独加载原图；用户想看清细节时点插图打开全屏原图（按需请求，不在首屏）。
5. **幂等构建。** `.thumbs-manifest.json` 记录源文件大小与 mtime，原图未变则跳过解码；
   原图删除/改名会清理孤儿缩略图，避免 `public/` 里堆积死资源。

## 后果

- 新增构建期依赖 `sharp`（devDependencies）；CI/本地 `npm install` 即可满足。
- 缩略图属构建产物，已加入 `.gitignore`；**只上传原图而不重新构建，列表仍会用旧缩略图**，
  这与既有「资产清单是构建期生成」的约定一致（见 `docs/OPERATIONS.md` §4.2）。
- 新增/替换插图时无需改代码，`gen:thumbs` 会自动发现新文件。
- 若未来引入图片 CDN 或运行时转码，可只替换 `AnimalArt` 的取源逻辑与模型层索引，交互层不受影响。

## 补充（2026-12-04）：集成门禁

ADR 采纳后补了一条流程约束，避免「新图落地但忘了生成缩略图」：集成新图片的唯一入口是
`npm run integrate:assets`（= `check:thumbs` → `sync:assets`）。

`check:thumbs` 复用同一份 `scripts/lib/thumbs.mjs` 规格做只读校验，识别 missing / stale / orphan
三类缺口，逐张补齐后**复验**才放行；`-- --check` 只检查不写盘，有缺口退出码 1。
`predev` / `prebuild` 也改成走这条门禁（原先直接调 `gen:thumbs`，发现问题时不会复验）。

CI 不加 `--check`：缩略图不入库，checkout 后必然全缺，`prebuild` 自行补齐才是正确路径。
规则正文见项目根 `AGENTS.md` 第一节。

## 修订（2026-12-05）：208px → 258px 单档

用户要求「详情卡也不要用原图，用处理后的 258px 图，可以点开看原图；为了省空间去掉 208 档，都用 258 的预览图」，
据此把原「208px 缩略图 + 详情原图」的两档设计合并为一档：

- `scripts/lib/thumbs.mjs` 的 `THUMB_WIDTH` 208 → 258；`sync-assets.mjs` 的清单后缀改为直接取同一份 `SUFFIX`（去掉 `-208` 硬编码）；
- `components/zoo/art.tsx` 删除 `ArtSize` / `size` 分档，`AnimalArt` 一律取 `thumbUrl ?? artUrl`；
- `DetailModal` 改用预览图并新增 `onZoom`，`ZooApp` 传入 `openZoom`；灯箱 z-index 90 叠在档案卡 80 之上；
- 旧 `-208.webp` 由 `check:thumbs` 的 orphan 规则自动清理。实测：58 张插图 16.6 MB → 317 KB、13 枚徽章 4.4 MB → 47 KB。

取舍：卡片位（104px）在 2x 屏只需 208px，用 258px 每张多约 1–2 KB；换来全站只保留一档，
且详情位不再请求 ~300 KB 的原图，总传输与解码成本显著下降。
