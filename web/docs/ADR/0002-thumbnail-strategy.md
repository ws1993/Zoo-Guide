
# ADR 0002 · 图片资源分档：208px 缩略图 + 按需原图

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

**采用 B：构建期用 `sharp` 生成 208px 宽 webp 缩略图，按展示位分档使用。**

- 缩略图：`public/assets/{animals,mascot}/thumb/<name>-208.webp`，由 `scripts/gen-thumbs.mjs` 生成，
  `predev` / `prebuild` 自动执行。
- 小尺寸位（卡片 104px、圆徽 58px、浮窗 76px、检视页 92px）一律用缩略图。
- 大尺寸位（详情弹卡 260px）与用户主动发起的「查看原图」全屏查看器用原图。
- 清单里新增 `ANIMAL_ART_THUMBS` / `MASCOT_THUMBS`，模型层暴露 `animal.thumbUrl`、
  `zoneBadgeThumbUrl()`、`LUCKY_MASCOT_THUMB_URL`，缺缩略图时组件回退原图（不出现空位）。

## 理由

1. **与原图的解码成本成正比的是像素数，不是文件数。** 208×208 缩略图单张约 4–5 KB，39 张合计 173 KB；
   徽章 11 张 29 KB。首屏图片从 3.8 MB 降到 52 KB（约 −98.6%），且解码的像素量下降两个数量级。
2. **静态导出下构建期生成是唯一不引入运行时依赖的路径。** 产物仍是纯静态文件，Vercel/CDN 长缓存规则不变。
3. **208px 覆盖所有小尺寸位的 2x 屏**：104px 位需要 208px、58px 位只需 116px、76px 位只需 152px，
   一档规格即可覆盖，不必按位生成多档（避免资源数量与构建时间膨胀）。
4. **详情页保清晰、原图仍可达。** 260px 展示位若用 208px 缩略图会被放大 1.25 倍而变糊，因此详情用原图；
   用户想看清细节时点卡片插图打开全屏原图（按需请求，不在首屏）。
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
