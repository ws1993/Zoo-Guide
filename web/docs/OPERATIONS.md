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
3. **校验**：`cd web && npm run sync:assets`，输出中的「叫声 N 个 / 插图 N 个」应立即增长。
4. **自检**：`npm run build && npm run preview`，确认目标物种的按钮从「待补充」变为「听叫声」。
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

## 5. 缓存与 CDN

`vercel.json` 对静态资源设置长缓存：

- `/assets/(.*)` → `max-age=31536000, immutable`（带内容哈希或稳定命名的媒体文件）
- `/_next/static/(.*)` → 同上（Next 产物自带内容哈希）

**因此替换同名音频文件后必须重新部署**才能让 CDN 生效；若只想热替换少量文件，
改用带版本号的文件名（如 `panda-v2.mp3` 并同步更新清单）。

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