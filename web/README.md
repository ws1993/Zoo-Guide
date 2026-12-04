# Lucky动物园 · 森屿手账

面向儿童科普的虚拟自然生态动物园互动站点：**12 个生态区 + 57 位动物朋友**的 2.5D 手绘地图与博物图鉴。
本实现以 `design-demos/dir-1.html`（方向一：森屿手账 · 阳光博物画册）为设计基线，并新增两类语音能力。

线上站点：**https://lucky-zoo-guide.vercel.app**（Vercel 静态部署，产物为 `out/`；部署与回滚流程见 `docs/OPERATIONS.md`）。

---

## 一、这个版本做了什么

**设计基线还原**（与原型逐项对齐，实测计算样式一致）

- 顶部紧凑胶囊导航 + 68/32 双区主从布局：左侧宽幅生态地图，右侧博物画栏。
- 2.5D 纸雕风格地图：四大地貌柔光色块、蜿蜒溪流与天鹅湖、环线步道、缆车、12 个 3D 立体圆徽地标，支持滚轮缩放 / 拖动平移 / 复位。
- 四类物种差异化装帧卡片（哺乳邮票压痕 / 鸟纲拱门羽色 / 水岸波纹 / 爬行鳞纹），同列错落成画册质感。
- 对开博物详情弹卡：分类徽记、档案信息条、与 6 岁小朋友的身高对比、冷知识翻牌。
- 完整图鉴大厅、全园检索、探索脚印进度、右下角 3D Lucky 导览萌宠（呼吸 / 眨眼微动效）。

**本版新增的两类语音能力**

| 能力 | 触发 | 资源依赖 | 实现 |
| --- | --- | --- | --- |
| 名称朗读（中文名 → 英文名） | 卡片 / 详情内「读名字」按钮 | 无（浏览器 Web Speech API） | `lib/audio/speech.ts` |
| 动物叫声试听 | 卡片 / 详情内「听叫声」按钮 | `public/assets/sounds/<animalId>.mp3`，可缺 | `lib/audio/clips.ts` |

设计取舍见 **[docs/ADR/0001-voice-trigger-design.md](docs/ADR/0001-voice-trigger-design.md)**：
两类语音**交互上独立触发、播放上单通道互斥**（同时只响一路，再点即停），
因为二者的资源可用性、时长与语义都不同；合并触发会让按钮行为随物种变化且无法单独重播叫声。

---

## 二、工程结构

```
web/
├── app/                      # Next.js App Router（静态导出）
│   ├── layout.tsx            # 站点元信息 / SEO / 图标
│   ├── page.tsx              # 首页壳（渲染 <ZooApp />）
│   ├── icon.svg              # 品牌 favicon（Next 自动注入 link）
│   └── globals.css           # 样式入口（按分区 @import）
├── components/
│   ├── audio/                # 语音 UI 与全局音频上下文
│   │   ├── AudioProvider.tsx     # useSyncExternalStore 接入单通道
│   │   ├── AnimalAudioControls.tsx # 两个独立语音按钮
│   │   ├── SoundToggle.tsx       # 顶栏声音总开关
│   │   └── icons.tsx
│   └── zoo/                  # 受控视图组件（无内部业务状态）
│       ├── ZooApp.tsx        # 唯一状态容器
│       ├── TopBar.tsx  MapStage.tsx  SideAtlas.tsx
│       ├── AnimalCard.tsx  GalleryView.tsx  DetailModal.tsx
│       ├── LuckyDock.tsx     # 导览萌宠
│       └── art.tsx           # 版画插图 / 卡片纹样 / 萌宠 SVG
├── lib/
│   ├── zoo/
│   │   ├── types.ts          # 领域模型类型
│   │   ├── data.ts           # 内容层（自动生成，57 物种）
│   │   ├── assets.generated.ts # 资产清单（自动生成）
│   │   └── model.ts          # 派生与查询（唯一数据推断入口）
│   └── audio/
│       ├── plan.ts           # 纯逻辑：播报序列 / 通道 key（可单测）
│       ├── speech.ts         # Web Speech API 封装
│       ├── clips.ts          # 录音播放器（复用单 Audio 元素）
│       ├── channel.ts        # 单通道调度器（依赖注入，可单测）
│       └── bridge.ts         # 外部状态 ↔ React 的订阅桥
├── scripts/
│   ├── gen-data.mjs          # 从原型数据层生成 lib/zoo/data.ts
│   ├── sync-assets.mjs       # 扫描 public/assets 生成资产清单
│   └── preview.mjs           # 零依赖静态预览服务器
├── styles/                   # 分区样式（tokens/base/shell/map/cards/...）
├── tests/                    # Vitest：内容不变量 + 语音通道契约
└── docs/                     # ADR 与运维手册
```

### 可维护性的三个落点

1. **单一数据推断入口**：所有派生（装帧主题、身高对比、搜索、资源解析）集中在 `lib/zoo/model.ts`，组件只消费不推断。
2. **内容与资产自动生成**：`data.ts` 由原型数据层生成（避免手抄 57 条档案出错），`assets.generated.ts` 由磁盘扫描生成（新增资源零改代码）。
3. **唯一状态容器**：`ZooApp` 持有全部交互状态，子组件为受控组件，可单独测试与复用。

---

## 三、常用命令

```bash
npm install

npm run dev        # 开发（自动先跑资产同步）
npm run build      # 生产构建 → out/（静态导出）
npm run preview    # 预览 out/（零依赖静态服务器）
npm run typecheck  # tsc --noEmit
npm run lint       # eslint（Next 官方规则集）
npm run test       # vitest（33 个用例）
npm run verify     # typecheck + lint + test + build 全链路
```

---

## 四、新增叫声资源（无需改代码）

1. 把录音命名为 `<animalId>.mp3`（也支持 `.m4a/.ogg/.wav/.opus/.aac`），放进 `public/assets/sounds/`。
   - `animalId` 取自 `lib/zoo/data.ts`，例如 `panda`、`crane`、`southtiger`。
   - 文件名匹配忽略大小写与分隔符，`red_panda.mp3` 与 `redpanda.mp3` 等价。
2. 重新构建（`npm run build` 会自动执行 `sync:assets`）或本地执行 `npm run sync:assets`。
3. 该物种的「听叫声」按钮即从「待补充」禁用态变为可播放。

**未提供录音的物种**：按钮保持禁用并提示「待补充」，不发请求、不产生 404（已在浏览器端验证）。

新增/替换插图同理：`public/assets/animals/<animalId>.jpg`。

---

## 五、浏览器兼容与降级

| 场景 | 行为 |
| --- | --- |
| 浏览器不支持语音合成 | 「读名字」按钮禁用，`title` 说明原因；叫声按钮不受影响 |
| 某物种无叫声录音 | 「听叫声」按钮禁用，文案「待补充」 |
| 用户切换静音 | 所有语音按钮禁用，状态持久化在 `localStorage`（`lucky-zoo:muted`） |
| 页签切到后台 | 自动停止播放 |
| `prefers-reduced-motion` | 关闭萌宠呼吸/眨眼与按钮脉动动效 |

---

## 六、内容来源

物种档案、生态区文案与地图坐标最初来自 `design-demos/lucky-data.js`（三套设计方向共用的原型数据层），
已通过 `scripts/gen-data.mjs` 迁入 `lib/zoo/data.ts`。再次生成：`npm run gen:data`。