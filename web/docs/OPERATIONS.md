# 运维手册（Operations Runbook）

> 站点是**纯静态导出**（`output: 'export'`）：构建产物 `out/` 不含服务端运行时，
> 因此不存在数据库、内存状态、需要扩容的服务进程。运维面只有三件事：
> 构建是否通过、资产是否正确进入产物、CDN 缓存是否按预期刷新。

## 1. 环境要求

| 项 | 版本 / 说明 |
| --- | --- |
| Node.js | ≥ 20.9（`package.json` 的 `engines` 已声明；Vercel 默认满足） |
| 包管理器 | npm（`package-lock.json` 已入库，部署使用 `npm ci` 语义） |
| 浏览器 | 现代 Chromium / Safari / Firefox；语音功能依赖 Web Speech API |

## 2. 本地流程

```bash
cd web
npm ci
npm run verify          # typecheck + lint + test + build，提交前必跑
npm run build && npm run preview   # http://127.0.0.1:4173
```

`npm run preview` 是零依赖静态服务器（`scripts/preview.mjs`），因为静态导出后 `next start` 不可用。

## 3. 发布（Vercel）

**生产地址：https://lucky-zoo-guide.vercel.app**（Vercel 项目 `lucky-zoo-guide`，团队 `ws1993s-projects`）。

### 3.1 首次关联项目

```bash
cd web
vercel link          # 关联/创建项目（首次需要登录）
```

### 3.2 发布到生产

```bash
cd web
vercel deploy --prod                 # 使用本地目录直接发布
```

或走 CI/命令行等价形式：

```bash
vercel deploy --prod --token "$VERCEL_TOKEN"
```

### 3.3 构建期设置

`vercel.json` 已固定以下行为，**不要**在控制台改成其它值：

| 设置 | 值 | 原因 |
| --- | --- | --- |
| `framework` | `null`（静态） | 本项目 `output: 'export'`，产物是纯静态文件；绑定 Next.js 预设会让 Vercel 的 Next 构建器去找 `.next` 与 `out/routes-manifest.json` 而**构建失败**（见下方踩坑记录） |
| `buildCommand` | `npm run build` | 触发 `prebuild` 的资产清单同步 |
| `outputDirectory` | `out` | 静态导出产物目录 |
| `installCommand` | `npm ci` | 与 lockfile 严格一致，避免依赖漂移 |

**踩坑记录（2026-12-04 实际发生）**：首次部署时项目被固化为 Next.js 预设 + `outputDirectory: out`，
构建报错 `The file "/vercel/path0/out/routes-manifest.json" couldn't be found`
——因为静态导出不产出该文件，而 Next 构建器要求它。
修复方式：把项目框架预设改为 **Other/静态**（`framework: null`），保留 `outputDirectory: out`。
若项目已被错误预设固化，需 `vercel projects rm <name>` 后重新部署（项目级设置优先于 `vercel.json`）。

### 3.4 回滚

Vercel 每次部署都是不可变产物：

- 控制台：Project → Deployments → 选中上一次成功部署 → **Promote to Production**。
- CLI：`vercel rollback`（或在 Deployments 中指定 deployment URL 提升）。
- 静态产物自包含，回滚不需要迁移数据。

## 4. 资产上线流程（叫声 / 插图）

> 这是唯一需要人工介入的日常变更。

1. **命名**：`<animalId>.mp3` / `<animalId>.jpg`（`animalId` 见 `lib/zoo/data.ts`）。
2. **放置**：`web/public/assets/sounds/` 或 `web/public/assets/animals/`。
3. **校验**：`cd web && npm run gen:thumbs && npm run sync:assets`，输出中的「插图 N 个 / 缩略图 N 个 / 叫声 N 个」应立即增长。
4. **自检**：`npm run build && npm run preview`，确认目标物种的按钮从「待补充」变为「听叫声」，且卡片插图为缩略图、点开可看原图。
5. **发布**：`vercel deploy --prod`。
6. **验收**：线上点击该物种「听叫声」，确认有声且按钮播完自动复位。

> 资产清单是**构建期**生成并内联进包的。因此**只上传音频文件而不重新构建是无效的**——
> 必须触发一次新部署。

### 4.1 音频规格建议

| 项 | 建议 |
| --- | --- |
| 格式 | MP3（兼容性最好）；或 m4a / ogg / wav / opus |
| 时长 | 1–5 秒（超过 10 秒会打断浏览节奏） |
| 响度 | 统一到 -16 LUFS 左右；播放端已把音量压到 0.9 防惊吓 |
| 采样率 | 44.1 kHz 或 48 kHz |

### 4.2 插图预览图（258px 单档）

插图/徽章原图都是 ~300KB 大图，而展示位最大只有 260px（详情弹卡），卡片位 104px、地图圆徽 58px。
因此构建期由 `scripts/gen-thumbs.mjs` 统一生成 **258px 宽 webp 预览图**（全站唯一一档，不再分 208/258）：

| 项 | 说明 |
| --- | --- |
| 输出 | `public/assets/animals/thumb/<id>-258.webp`、`public/assets/mascot/thumb/<name>-258.webp` |
| 触发 | `predev` / `prebuild` 自动执行 `check:thumbs`；集成新图走 `npm run integrate:assets`；手动 `npm run gen:thumbs`（`-- --force` 全量重算） |
| 缓存 | `.thumbs-manifest.json` 记录源文件大小与 mtime，原图未变则跳过解码；原图删除/改名会清掉孤儿缩略图 |
| 使用位 | **所有展示位**（卡片、图鉴、详情弹卡、地图圆徽、萌宠浮窗、徽章检视页）统一用 `thumbUrl` / `zoneBadgeThumbUrl()`；原图只在「查看原图」查看器里按需请求 |
| 入库 | 否（`.gitignore` 已排除），依赖构建期生成；`sharp` 在 devDependencies 中 |

> 规格唯一 owner 是 `scripts/lib/thumbs.mjs` 的 `THUMB_WIDTH`：改尺寸后旧后缀文件会被判孤儿自动清理，
> `sync-assets.mjs` 的清单后缀也直接取同一个 `SUFFIX`，不存在两处硬编码。

### 4.3 集成新图片的门禁（`integrate:assets`）

新增/替换插图或徽章后，**唯一入口**是：

```powershell
cd web
npm run integrate:assets    # = check:thumbs（核对并补齐缩略图）→ sync:assets（更新资产清单）
```

`check:thumbs` 会指出三类缺口并自动修复，修复后**复验**才放行：

| 缺口 | 判定 | 处理 |
| --- | --- | --- |
| missing | 原图有、缩略图没有（新图刚放进 `public/`） | 生成该张缩略图 |
| stale | 原图大小/时间变了、manifest 无记录、实际宽度不等于规格宽度（`THUMB_WIDTH`） | 只重算这一张 |
| orphan | 原图已删除/改名，缩略图还留着 | 删除孤儿文件 |

只检查不写盘（交付前自检、人工核对）用 `npm run check:thumbs -- --check`：
齐全退出 `0`，有缺口退出 `1` 并逐条列出文件名。

> **CI 里不要加这一步**：缩略图不入库，CI 从仓库 checkout 后必然「全缺」；
> `npm run build` 的 `prebuild` 会自行补齐，这才是 CI 的正确路径。

> 换图后若发现列表仍是旧图：先确认 `npm run check:thumbs` 已跑（同名文件靠 manifest 判断新鲜度），
> 必要时 `npm run gen:thumbs -- --force` 后重新构建。浏览器/CDN 侧的长缓存由清单里的版本戳
> 自动绕开（见 §5），不需要用户手动清缓存。

## 5. 缓存与 CDN

`vercel.json` 对静态资源设置长缓存：

- `/assets/(.*)` → `max-age=31536000, immutable`
- `/_next/static/(.*)` → 同上（Next 产物自带内容哈希）

`immutable` 的语义是**有效期内连条件请求都不发**。这对"文件名恒定、内容会换"的媒体目录是陷阱：
2026-12-04 实际发生——`ostrich.jpg` 换成新插图后，点「查看原图」仍是上一版画面（旧图缓存命中），
重新部署也无效，因为 URL 没变、浏览器根本不去问服务器。

因此资产 URL 一律带**内容指纹版本戳**：`sync:assets` 生成清单时按文件内容算 sha256 前 8 位，
拼成 `/assets/animals/ostrich.jpg?v=f15d01f5`。

| 项 | 结论 |
| --- | --- |
| 文件被替换 | 指纹变 → URL 变 → 浏览器视为新资源重新下载，无需清缓存 |
| 文件未变 | 指纹不变 → URL 不变 → 长缓存照常命中，不浪费带宽 |
| 为什么不用请求时间戳 | URL 每次都变等于彻底废掉缓存，首屏要重下全部媒体（≈45 MB），与 258px 预览图的性能契约直接冲突 |
| 生成位置 | `scripts/sync-assets.mjs` 的 `scan()`（唯一 owner）：插图 / 缩略图 / 叫声 / TTS 语音 / 萌宠徽章共用同一条路径 |

推论：**替换同名文件后仍必须重新部署**（清单是构建期产物），但不再需要手动改文件名或指导用户清缓存。
缩略图目录（`/assets/animals/thumb/`、`/assets/mascot/thumb/`）落在同一条 `/assets/(.*)` 规则下，
同样受版本戳保护；换规格时应改用新后缀而不是原地覆盖。

## 6. 健康检查与验收清单

发布后按顺序检查（每项都是可观测行为，不依赖主观判断）：

1. `curl -sI https://<域名>/` 返回 `200`，`content-type: text/html`。
2. `curl -sI https://<域名>/icon.svg` 返回 `200`（浏览器不再因缺少 favicon 产生 404）。
3. 打开首页：`12` 个地图圆徽、右侧卡片流非空、控制台无报错。
4. 任一卡片点「读名字」→ 按钮进入播放态、可再点停止。
5. 已配叫声的物种点「听叫声」→ 有声，播放结束自动复位。
6. 顶栏切「静音」→ 所有语音按钮变禁用；刷新后静音状态保留。
7. 390px 视口无横向滚动。

本地已用 Playwright 覆盖上述 1–7 的等价断言（29 项，全部通过）。

## 7. 故障排查

| 现象 | 排查方向 |
| --- | --- |
| 「读名字」按钮灰掉 | `useSyncExternalStore` 读到 `isSpeechSupported() === false`；检查浏览器是否支持 Web Speech API，或系统是否缺少语音包 |
| 「听叫声」一直「待补充」 | 文件名与 `animalId` 不匹配、扩展名不在白名单、或部署前未重新构建（见 §4） |
| 按钮点下去无声但状态正常 | 浏览器自动播放策略拦截（首次交互必须是真实用户手势）；检查是否被系统静音 |
| 线上样式错乱 | 确认部署产物来自 `out/`（`vercel.json` 的 `outputDirectory`），而非误用了服务端模式 |
| 404 | 检查 `public/` 是否被误排除；`app/icon.svg` 是否存在 |

## 8. 变更记录

| 日期 | 内容 |
| --- | --- |
| 2026-12-04 | 首版：dir-1 设计实现 + 名称朗读 / 叫声试听（独立触发 + 单通道互斥）+ 静态导出 + Vercel 部署 |
| 2026-12-04 | 接入物种叫声录音：新增黑天鹅 / 鸳鸯 / 白鹈鹕 / 梅花鹿 / 豚鼠 / 细尾獴 6 种，`sync:assets` 叫声清单 22 → 28 条；资产目录补 `CREDITS.md` 许可与署名 |
| 2026-12-04 | 图片加载性能：新增 `gen-thumbs`（208px webp 缩略图）+ 卡片/圆徽/浮窗改用缩略图，详情与新增「查看原图」全屏查看器使用原图；首屏图片传输 3.8 MB → 52 KB |
| 2026-12-04 | 缓存失效：资产清单加入内容指纹版本戳（`?v=<sha256 前 8 位>`），修复 `/assets/` 的 `immutable` 长缓存导致换图/换音后仍显示旧文件；`tests/model.test.ts` 新增 3 条版本戳契约断言 |
| 2026-12-05 | 预览图统一为 258px 单档（取消 208 档）：详情弹卡也用预览图并支持点开看原图；`art.tsx` 去掉 `size` 分档，`DetailModal` 新增 `onZoom`，规格与后缀统一由 `lib/thumbs.mjs` 推导；58 张插图 + 13 枚徽章预览图合计 364 KB（原图 20.9 MB），旧 208 产物由孤儿清理删除 |