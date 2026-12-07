<!--
  本文件由 web/README.md 自动生成，请勿手工编辑。
  改内容请改 web/README.md，然后在 web/ 目录执行：npm run sync:readme
  一致性由 npm run check:readme 校验（CI 会拦截漂移）。
-->
# Lucky动物园 · 森屿手账

一个可以"逛"的儿童自然科普动物园：**12 个自然生态区、62 位动物朋友**，全部住在手绘的 2.5D 纸雕地图上。

孩子不用看目录、不用背名字——点开地图上的圆徽，就走进一个山谷；翻开一张档案卡，就能听见它叫、听见小朋友讲它，还能和它摸一摸、逗一逗。

线上体验：**https://zoo.walker93.xyz/**

![Lucky动物园主界面](web/docs/screenshots/01-home-map.png)

---

## 一、五个值得试的地方

### 1. 一张可以逛的地图，而不是一本目录

左边是可以拖着走、滚着放大的生态地图，右边随手翻出当前展区的动物卡。
从「北坡高地」走到「南岸水世界」，地图会记住你的脚印——顶部会累计"已探索 12 区里的第几区"，孩子自己就能看出还差哪些地方没去。

按地貌一键筛选，也能只看"阳光原野"或"林冠秘境"这一片。

![按地貌筛选并放大地图](web/docs/screenshots/02-map-focus.png)

### 2. 每只动物都有"能摸"的 3D 萌宠

大熊猫、东北虎、长颈鹿、水豚、蓝孔雀、亚洲象——这六位已经可以上手互动了。
在档案卡里切到「✨ 3D 萌宠」，它会呼吸、会眨眼；追着鼠标甩过去，它会跟着动。

想要正经的博物画？一键切回「博物版画」，就是那张手绘插图，随时来回换。

![大熊猫档案 · 3D 萌宠](web/docs/screenshots/03-detail-modal.png)

### 3. 三种声音，让孩子听进去

- **读名字**：中英文名一起念，顺带把英文启蒙带进动物园；
- **听叫声**：56 位动物朋友可以听真实叫声，点了就响；
- **童声讲解**：6 岁小导游和 8 岁小观察家两种口吻，每位动物朋友都有一段专属讲解。
  大熊猫那段是这样的——"哇！你看这只圆滚滚的黑白大团子！它每天最忙的事就是咔嚓咔嚓啃竹子……"

同时只会响一路声音，点第二次就是停，孩子乱点也不会吵成一团。

### 4. 想找什么，直接搜

顶部搜索框支持按名字、食物、展区一起搜。"吃竹子的""会飞的""住在湖边的"，都能翻出来。

### 5. Lucky 会自己说话

右下角那只小熊猫 Lucky 是全程陪逛的导览员。点它一下，它会说一句关于当前动物的悄悄话，还会给个小问题吊吊胃口——"猜猜大熊猫明明属于食肉目，为什么每天都在啃竹子？"

想换个话题？让它"换个小秘密"，它会带你跳到另一位动物朋友家去。

![Lucky 导览萌宠](web/docs/screenshots/05-lucky-guide.png)

---

## 二、完整图鉴：62 位，一位都不少

不想逛地图的时候，切到「完整图鉴」看全量卡片墙：全部 62 位动物朋友、62 张手绘博物插图，按哺乳、鸟、爬行、两栖分开筛。

每张卡片都带着自己的名字、小标签（"国宝竹林团子""九节毛绒尾"）、吃什么、住哪儿、是不是国家保护动物，点开就是完整档案：身高和 6 岁小朋友比一比、一条只有翻牌才能看到的神奇冷知识。

![完整图鉴](web/docs/screenshots/04-gallery.png)

### 内容清单

| 项目 | 数量 |
| --- | --- |
| 自然生态区 | 12 个 |
| 动物朋友 | 62 位（哺乳纲 41 · 鸟纲 14 · 爬行纲 6 · 两栖纲 1）|
| 手绘博物插图 | 62 张（全覆盖）|
| 可互动 3D 萌宠 | 6 位 |
| 可听真实叫声 | 56 位 |
| 童声讲解 | 62 位 × 3 种声音 |

---

## 三、适合谁用

- **家长带孩子逛**：一个下午认识十几种动物，全程有声音、有互动，不用家长在旁边念；
- **幼儿园 / 小学自然课**：按地貌分组讲生态，一个展区就是一个话题；
- **英语启蒙**：每只动物都能听中英文名字；
- **给孩子看的"自己的动物园"**：物种、讲解、插图都能继续加，越用越全。

---

## 四、本地运行

命令都在本 README 所在目录执行。从 web 文件夹看就是 `cd web` 之后的样子。

```bash
npm install
npm run dev        # 开发预览（自动准备插图与资源清单）
npm run build      # 生产构建 → out/
npm run preview    # 预览构建产物
npm run verify     # 类型检查 + 代码规范 + 测试 + 构建
```

线上站点部署在 Vercel（静态产物 `web/out/`），部署与回滚见 [docs/OPERATIONS.md](web/docs/OPERATIONS.md)。

---

## 五、继续往里加内容

### 加一位动物朋友

1. 插图放进 `web/public/assets/animals/<animalId>.jpg`（文件名匹配忽略大小写与 `_`/`-`）；
2. 档案条目加进 `web/lib/zoo/data.ts`；
3. 跑集成命令，它会把预览图补齐、把资源清单重建：

   ```bash
   npm run integrate:assets
   ```

   回执里要能看到"缩略图齐全"或"已补齐 N 张"，以及插图 / 缩略图 / 萌宠的计数。

### 加一段叫声

把录音命名为 `<animalId>.mp3`（也支持 `.m4a/.ogg/.wav/.opus/.aac`）放进 `web/public/assets/sounds/`，重新构建即可。
没有录音的动物，按钮会保持"待补充"的禁用态，不会报错。

### 做一位新的 3D 萌宠

必须先读 [docs/interactive-pet-guide.md](web/docs/interactive-pet-guide.md)（硬规格与 SOP）和 [docs/ADR/0004-interactive-pet-25d-route.md](web/docs/ADR/0004-interactive-pet-25d-route.md)（路线与排坑记录），按门禁流程生成三态表情与深度图，再登记到 `web/lib/zoo/petPilot.ts` 的互动注册表。

### 出图规范

画风母模板与硬规格的唯一 owner 是 [docs/asset-art-guide.md](web/docs/asset-art-guide.md)，逐物种特征与点缀色在 [docs/asset-art-prompts.md](web/docs/asset-art-prompts.md)。

---

## 六、工程要点

紧凑版，给要动代码的人。

```
web/  ← 站点根目录（本 README 所在位置）
├── app/                    # Next.js App Router（静态导出）
├── components/zoo/         # 受控视图组件；ZooApp 是唯一状态容器
├── components/audio/       # 语音按钮、静音开关、童声角色设置
├── lib/zoo/                # 领域模型：data.ts / assets.generated.ts / model.ts
├── lib/audio/              # 语音单通道调度（plan / channel / speech / clips）
├── scripts/                # 数据生成、资源同步、258px 预览图、TTS、静态预览
├── styles/                 # 分区样式
└── tests/                  # Vitest：内容不变量 + 语音通道契约
```

三条维护约定：

1. **单一数据推断入口**：身高对比、搜索、资源解析全部收在 `web/lib/zoo/model.ts`，组件只消费不推断；
2. **内容与资产构建期生成**：`data.ts` 由原型数据层生成，`assets.generated.ts` 由磁盘扫描生成——所以"只上传文件不重新构建"不会生效；
3. **资产 URL 带内容指纹**（`?v=<sha256 前 8 位>`）：换图换音后自动绕开长缓存，手改清单里的 `?v=` 属违规。

其他常用命令：

```bash
npm run integrate:assets  # 核对并补齐预览图 → 重建资产清单
npm run check:thumbs      # 只核对预览图（加 -- --check 只检查不写盘）
npm run gen:tts           # 生成童声讲解
npm run check:tts         # 童声文件质检
npm run test              # Vitest（70 个用例：内容不变量 + 语音通道契约）
```

关键设计取舍：

| 主题 | 文档 |
| --- | --- |
| 两类语音为何独立触发、单通道互斥 | [ADR 0001](web/docs/ADR/0001-voice-trigger-design.md) |
| 为何只做一档 258px 预览图 | [ADR 0002](web/docs/ADR/0002-thumbnail-strategy.md) |
| 语音高亮与讲解进度如何同步 | [ADR 0003](web/docs/ADR/0003-voice-highlight-progress-sync.md) |
| 2.5D 互动萌宠采用哪条技术路线 | [ADR 0004](web/docs/ADR/0004-interactive-pet-25d-route.md) |

### 浏览器兼容与降级

| 场景 | 行为 |
| --- | --- |
| 浏览器不支持语音合成 | "读名字"禁用并说明原因；叫声按钮不受影响 |
| 某物种无叫声录音 | "听叫声"禁用，文案"待补充" |
| 用户切换静音 | 所有语音按钮禁用，状态存在 `localStorage` |
| 页签切到后台 | 自动停止播放 |
| `prefers-reduced-motion` | 关闭萌宠呼吸/眨眼与按钮脉动 |

---

## 七、内容来源

物种档案、生态区文案与地图坐标最初来自仓库根的 `design-demos/lucky-data.js`（三套设计方向共用的原型数据层），
已通过 `web/scripts/gen-data.mjs` 迁入 `web/lib/zoo/data.ts`。再次生成：`npm run gen:data`。

截图位于 [docs/screenshots/](web/docs/screenshots/)（3200×2000，2× 清晰度，已做无损压缩）。

---

## 八、授权（仅限非商业用途）

本项目采用 **PolyForm Noncommercial License 1.0.0**，完整条款见仓库根的 [LICENSE](LICENSE)。

**可以自由做的**（无需申请、无需付费）：

- 个人学习、研究、实验、业余项目、兴趣爱好；
- 教学与课堂教学使用，包括幼儿园、小学、中学、高校；
- 公益组织、教育机构、公立科研机构、公共安全与卫生机构、环保组织、政府机构使用；
- 复制、修改、二次创作，以及在上述范围内分发；
- 但分发时必须随附本许可证条款（或官方链接），并保留版权声明。

**需要事先书面授权的**：

- 任何以商业获利为目的的使用，包括但不限于付费课程、付费产品、会员制内容、广告变现、企业内部商业运营；
- 将本项目或其衍生作品作为商品、服务的一部分销售或提供。

**商业授权请联系**：通过 [GitHub Issues](https://github.com/ws1993/Zoo-Guide/issues) 发起，或直接联系仓库作者。

> 说明：PolyForm Noncommercial **不是** MIT。MIT 允许商业使用，本许可证明确不允许。若你需要的是可商用的宽松许可，请勿套用本项目条款。

### 第三方素材与依赖

- 代码依赖（Next.js、React、Three.js 等）各自遵循其原有开源许可，见 `package.json` 与各自仓库。
- 动物百科事实性资料属公共知识；站内的手绘插图、软陶萌宠形象、童声配音与文案为本项目原创，同样适用上述非商业条款。
