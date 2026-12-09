# 第二批 2.5D 互动萌宠需求描述（小熊猫 / 红腹锦鸡 / 亚洲黑熊 / 金刚鹦鹉）

> 本文是**本批次出图与实施的需求描述**，不是规范 owner。
> 硬规格、母模板、深度图算法与 SOP 的唯一 owner 仍是
> [interactive-pet-guide.md](./interactive-pet-guide.md)（下称「规范」）；
> 架构取舍见 [ADR 0004](./ADR/0004-interactive-pet-25d-route.md)；
> 项目门禁见仓库根 [AGENTS.md](../../AGENTS.md) §二。
>
> 本文只负责：**这四只缺什么、每只的画什么、每只的交互怎么配**。凡与规范冲突处，以规范为准。

---

## 1. 缺口盘点结论（2026-01 现状实测）

### 1.1 已上线的 10 只（`web/lib/zoo/petPilot.ts` 的 `INTERACTIVE_PET_REGISTRY`）

| 已完成物种 | `animalId` | idle 来源 |
| --- | --- | --- |
| 东北虎 | `tiger` | 复用 `badge-beast.jpg` |
| 大熊猫 | `panda` | 复用 `badge-panda.jpg` |
| 长颈鹿 | `giraffe` | 自建 `pets/giraffe/idle.jpg` |
| 水豚 | `capybara` | 自建 `pets/capybara/idle.jpg` |
| 蓝孔雀 | `peacock` | 自建 `pets/peacock/idle.jpg` |
| 亚洲象 | `elephant` | 自建 `pets/elephant/idle.jpg` |
| 考拉 | `koala` | 复用 `badge-koala.jpg` |
| 川金丝猴 | `goldenmonkey` | 复用 `badge-primate.jpg` |
| 丹顶鹤 | `crane` | 自建 `pets/crane/idle.jpg` |
| 金雕 | `eagle` | 自建 `pets/eagle/idle.jpg` |

### 1.2 本批次四只：**全部缺失**

实测 `web/public/assets/pets/` 下无 `redpanda` / `goldenpheasant` / `blackbear` / `macaw` 任一目录，
四者也都不在 `INTERACTIVE_PET_REGISTRY` 中。故四只均**未开始**，需从零补齐。

| 物种 | `animalId` | 展区（`data.ts`） | 现有 pets 目录 | 可复用 idle 徽章 | 尚缺文件 | 尚缺注册 |
| --- | --- | --- | --- | --- | --- | --- |
| 小熊猫 | `redpanda` | `panda` 大熊猫竹谷 | ❌ 无 | ❌ 无（`badge-panda` 是大熊猫） | `idle` `happy` `roar` `cozy` `depth` = **5 件全缺** | 缺 |
| 红腹锦鸡 | `goldenpheasant` | `panda` 大熊猫竹谷 ※见 §5.1 | ❌ 无 | ✅ **`badge-birds.jpg`**（画的就是它） | `happy` `roar` `cozy` `depth` = **4 件**（`idle` 复用徽章） | 缺 |
| 亚洲黑熊 | `blackbear` | `beast` 青岩虎豹岭 | ❌ 无 | ❌ 无（`badge-beast` 是老虎） | **5 件全缺** | 缺 |
| 金刚鹦鹉 | `macaw` | `birds` 彩羽天空林 | ❌ 无 | ❌ 无（`badge-birds` 是锦鸡） | **5 件全缺** | 缺 |

**合计新增资产 19 件**（4 只 × 4 张表情/深度 + 小熊猫/黑熊/鹦鹉各多 1 张 `idle`），另需新增 4 条 `InteractivePetSpec` 注册。

### 1.3 已具备、无需申请的前置条件

| 项 | 状态 |
| --- | --- |
| 物种档案（`fact` / `luckyTip` / `food` / `heightCm`） | ✅ 四只齐全，见 `data.ts` L159 / L170 / L225 / L313 |
| 版画插图 `ANIMAL_ART` | ✅ 四只齐全（`red_panda.jpg` / `goldenpheasant.jpg` / `blackbear.jpg` / `macaw.jpg`） |
| 叫声 `ANIMAL_CALLS` | ✅ 四只齐全 → `snout` 热区可安全绑 `playCall: true` |
| 语音 `ANIMAL_TTS`（`name` / `curious` / `scout`） | ✅ 可用，无需新增录音 |
| 深度图生成器 `scripts/gen-pet-depth.py` | ✅ 支持 `round` / `tall` / `bird` 三档与 `--idle` / `--union-happy` |

---

## 2. 通用需求（对四只一致）

以下全部沿用规范 §1/§2/§3，此处只列本批次的统一取值，**不重新定义**：

1. **表情图**：`1024×1024`、1:1、JPG、无透明通道；主体占画布高度 65%–70%；头顶/羽冠/耳尖上方留白 ≥ 15%–18%。
2. **深度图**：`512×512`、8-bit 灰度 PNG（`L` 模式），**必须**由 `gen-pet-depth.py` 生成，严禁手绘或直接用未膨胀的 AI 深度图。
3. **纯色底板**：严格纯色、无渐变、无纹理、无地面道具、无文字水印；同一只的四张图底色**完全一致**。
4. **像素锁定**：`happy` / `roar` / `cozy` 必须以该只的 `idle` 为**唯一参考图**生成，只准改眼睛、腮红、嘴巴（最多微抬一只前爪）。
5. **深色物种可读性**：亚洲黑熊（深色脸）与小熊猫（深色眼周）的闭眼/眯眼弧线必须带**浅奶油高光轮廓**。
6. **`spec.bgColor` 取值规则**：**以 `idle` 图四角实测色为准**，不是照抄展区标准色。
   - 依据：已上线的丹顶鹤 `bgColor` 是 `#F8B6A6`，与其展区湿地标准色 `#E9F5F7` 完全不同 —— 该字段跟图走。
   - JPG 压缩会让实测色与规范标准色差 1–3 阶，属正常，以实测为准并在注册时回填。
7. **无损压缩**：新落盘的 `*.jpg` 与 `depth.png` 必须跑 `image-compress-inplace`（`AE=0`）。
8. **资产 URL 必须带指纹**：一律从 `ANIMAL_PETS` 读取，禁止手写无 `?v=` 路径（`tests/model.test.ts` L261 会拦）。

### 2.1 实测底色基线（供出图垫色，出图后须用实测值复核）

| 物种 | 展区标准色（规范速查） | 已实测参考值 | 建议 `spec.bgColor` |
| --- | --- | --- | --- |
| 小熊猫 | `#E6F2E1`（与 `PANDA_PET_SPEC` 一致） | `badge-panda.jpg` 角点 `#E2EDDC` | 出图后实测，预期 ≈ `#E6F2E1` |
| 红腹锦鸡 | `#FDF0EA` | **`badge-birds.jpg` 角点 `#FCEBE1` / `#FAECE1`** | **`#FCEBE1`**（复用徽章，直接采用实测） |
| 亚洲黑熊 | `#FDF2E7` | `badge-beast.jpg` 角点 `#FFEDD7` | 出图后实测，预期 ≈ `#FDF2E7` |
| 金刚鹦鹉 | `#FDF0EA` | `badge-birds.jpg` 角点 `#FCEBE1` | 出图后实测，预期 ≈ `#FDF0EA` |

---

## 3. 逐只需求卡

### 3.1 小熊猫 `redpanda`

**基础档案**（`data.ts` L159）
- 展区：`panda` 大熊猫竹谷｜食性：杂食（嫩竹叶、苹果）｜体长 60cm（不含长尾）
- 核心特征：火红栗色外套、**九节环纹大尾巴**（蓬松大刷子）、深色眼周 + 浅色脸斑
- 科普点：天冷时把大尾巴卷成围巾盖住脸蛋保暖｜`luckyTip` 明说它是 Lucky 导览萌宠的本尊原型
- 体型分组：**圆润团子**（规范 §2.3）

**idle 出图要点**（自建，无徽章可复用）
- 正面坐姿二头身，肚皮微圆；**环纹大尾巴从右侧卷出绕到身前**（环纹要数得清 5 节以上，但不要画成响尾蛇式细环）
- 深色眼周上必须有浅色脸斑区分，眼睛用规范 §2.1 的深棕高光双反光
- 头顶双圆耳耳尖上方留白 ≥ 15%（弹跳会被削）
- 底色 `#E6F2E1`

**三态差异点**
- `happy`：眯眼 ^^ + 双颊桃色腮红 + 微笑露小粉舌
- `roar`：圆嘴 O 型（吱吱叫），大尾巴位置纹丝不动
- `cozy`：闭眼 u u（**必带浅奶油高光弧线**，否则深眼圈里看不见）+ 微笑

**后续命令**
```powershell
cd web
python scripts/gen-pet-depth.py redpanda --profile=round
```

**交互规格**

| 热区 | 文案 | 表情 | 台词（取材真实档案） |
| --- | --- | --- | --- |
| `head` | 摸圆耳 | happy | 嘿嘿～我的耳朵圆圆的，脸上还戴着白色小面罩，像不像小面具侠？ |
| `snout` | 点黑鼻头 | roar ＋`playCall` | 吱吱～打个招呼！我最爱吃嫩竹叶，也超喜欢甜甜的苹果！ |
| `belly` | 戳软肚皮 | happy | 好痒呀～我体长才 60 厘米，一条大尾巴就快有身体那么长啦！ |
| `tail` | 抱大尾巴 | happy | 天冷的时候，我会把毛茸茸的大尾巴卷成围巾，把脸蛋裹起来取暖哦！ |
| `paw` | 捏小前爪 | cozy | 我的小爪子超会爬树，抱着竹子啃的时候可稳啦～ |

- 心情标签 `moodLabels`：`抱尾乖巧` / `摸耳眯笑` / `吱吱回应` / `卷尾打盹`
- 短标 `shortMoodLabels`：`抱尾` / `眯笑` / `吱吱` / `打盹`
- `callStatusLabel`：`小熊猫发声中`
- 热区判定建议区间：`ny>0.74`→paw；`nx<0.34 && 0.52<ny<=0.86`→tail；`0.38<nx<0.62 && 0.38<ny<=0.52`→snout；`ny>0.52`→belly；其余→head

---

### 3.2 红腹锦鸡 `goldenpheasant`

**基础档案**（`data.ts` L170）
- 展区：`panda` 大熊猫竹谷（※ 与规范的展区速查表存在漂移，见 §5.1）
- 食性：杂食（种子、浆果、小虫）｜全长约 95cm（**含长尾羽**）
- 核心特征：**金色羽冠**、颈后金色披肩（像小斗篷）、腹部鲜红、**超长尾羽**
- 科普点：传说中「凤凰」的原型｜`luckyTip` 指向脖子后面的金色披肩
- 体型分组：**鸟类**（规范 §2.3：喙部居中略前凸且为深度最高点，羽冠/尾羽不贴边）

**idle = 复用 `public/assets/mascot/badge-birds.jpg`**（已确认该徽章内容就是「金红色圆润小锦鸡顶着俏皮金色羽冠」，`1024×1024`）
- 不新建 `pets/goldenpheasant/idle.jpg`；注册时 `resolvePetAssets('goldenpheasant', zoneBadgeUrl('birds'))`
- ⚠️ 必须显式传 `zoneBadgeUrl('birds')`，**不能**写 `zoneBadgeUrl('panda')`（会拿到大熊猫徽章）

**三态差异点**（严格参考图 = `badge-birds.jpg`）
- `happy`：眯眼 ^^ + 腮红 + 张开小尖喙露粉舌；**尾羽与羽冠位置必须锁死**
- `roar`：圆嘴 O 型（清脆鸣叫）
- `cozy`：闭眼 u u + 微笑；羽冠金线不得变形

**后续命令**
```powershell
cd web
python scripts/gen-pet-depth.py goldenpheasant --idle=public/assets/mascot/badge-birds.jpg --profile=bird
```

**交互规格**

| 热区 | 文案 | 表情 | 台词 |
| --- | --- | --- | --- |
| `head` | 摸金羽冠 | happy | 嘻嘻～头顶这撮金色羽冠神气吧？传说里的「凤凰」，很多人相信就是照着我们画的！ |
| `snout` | 点小尖喙 | roar ＋`playCall` | 啾——清亮打个招呼！我爱吃种子、浆果，也爱啄小虫子。 |
| `belly` | 挠红肚皮 | happy | 好痒呀～我肚子这一片鲜红色最亮眼，远远看像穿了一件小红袄！ |
| `tail` | 抚长尾羽 | happy | 轻一点哦～我全长 95 厘米，一大半都是这条漂亮的长尾巴呢！ |
| `paw` | 点小黄脚 | cozy | 我的脚爪超会刨地找种子，在竹林里跑来跑去一点不累～ |

- `moodLabels`：`锦羽站立` / `眯眼欢笑` / `清亮鸣叫` / `竹林打盹`
- `shortMoodLabels`：`锦羽` / `眯笑` / `鸣叫` / `打盹`
- `callStatusLabel`：`锦鸡鸣叫中`
- 热区判定建议：`ny>0.78`→paw；`(nx<0.34 || nx>0.66) && 0.44<ny<=0.82`→tail；`0.42<nx<0.58 && 0.40<ny<=0.54`→snout；`ny>0.54`→belly；其余→head

---

### 3.3 亚洲黑熊 `blackbear`

**基础档案**（`data.ts` L225）
- 展区：`beast` 青岩虎豹岭｜食性：杂食（浆果、蜂蜜、嫩叶）｜站立身高约 1.6m
- 核心特征：**乌黑发亮皮毛 + 胸口 V 形浅色月牙白毛**（「月熊」得名由来）
- 科普点：胸口月牙是它的名字来源｜胖但爬树找蜂蜜是一等一高手
- 体型分组：**圆润团子**

**idle 出图要点**（自建）——本批次**最大难点，需重点验收**
- 主体是近黑色软陶，**必须靠柔和布光拉出体积**，否则四态互换时轮廓看不清
- **胸口 V 形月牙白毛是唯一识别符号，位置必须居中偏上、四态锁死**
- 深色脸上眼睛仍用深棕 + 双高光（不要用纯白眼球，会变成卡通熊）
- 头顶双圆耳耳尖上方留白 ≥ 15%
- 底色 `#FDF2E7`

**三态差异点**
- `happy`：眯眼 ^^ + 双颊腮红 + 憨笑；月牙白毛不得移动
- `roar`：圆嘴 O 型（低吼，儿童友好不狰狞）
- `cozy`：闭眼 u u + 微笑；**深色脸上闭眼弧线必须带浅奶油高光**，否则整块黑看不出闭眼

**后续命令**
```powershell
cd web
python scripts/gen-pet-depth.py blackbear --profile=round
```

**交互规格**

| 热区 | 文案 | 表情 | 台词 |
| --- | --- | --- | --- |
| `head` | 摸圆耳朵 | happy | 嘿嘿～摸摸圆耳朵！我胸口这道 V 形白毛像一弯新月，所以大家叫我「月熊」。 |
| `snout` | 点黑鼻头 | roar ＋`playCall` | 吼～低低打个招呼！别怕，我很温和，最爱找蜂蜜和浆果吃。 |
| `belly` | 摸月牙胸毛 | happy | 这就是我的招牌月牙呀！科学家一看这道白毛就知道是我啦。 |
| `tail` | 挠小短尾 | roar | 别挠啦～我尾巴短短的，可爬树找蜂蜜的时候一点不含糊！ |
| `paw` | 捏厚脚掌 | cozy | 我的大脚掌厚厚软软的，站着能有 1.6 米高哦～ |

- `moodLabels`：`月牙坐姿` / `摸头憨笑` / `低吼回应` / `抱蜜打盹`
- `shortMoodLabels`：`月牙` / `憨笑` / `低吼` / `打盹`
- `callStatusLabel`：`月熊发声中`
- 热区判定建议：`ny>0.74`→paw；`nx<0.34 && 0.54<ny<=0.86`→tail；`0.38<nx<0.62 && 0.38<ny<=0.52`→snout；`ny>0.52`→belly（月牙区优先命中）；其余→head

---

### 3.4 金刚鹦鹉 `macaw`

**基础档案**（`data.ts` L313）
- 展区：`birds` 彩羽天空林｜食性：草食（坚果、热带水果）｜全长约 85cm
- 核心特征：**红黄蓝三色羽衣**、**粗壮弯钩大喙**、长尾羽
- 科普点：会像小朋友拿零食一样用**爪子抓果子**送到嘴边
- 体型分组：**鸟类**

**idle 出图要点**（自建）
- 三色分区必须明确：头部与身体主红、翅膀中段黄、翼尖蓝（`palette` `#C94032` / `#D8A333` / `#2F6E9C`）
- **弯钩大喙居中略前凸，是整张深度图的最高点**（`--profile=bird` 的深度算法依赖此构图）
- 长尾羽从身后拖出但与画布左右边缘留 ≥ 8% 空隙
- 底色 `#FDF0EA`

**三态差异点**
- `happy`：眯眼 ^^ + 腮红 + 张嘴露粉舌；**可选微抬一只爪做出「抓果子」姿势**（若采用，深度图必须加 `--union-happy`）
- `roar`：圆嘴 O 型（响响亮叫）
- `cozy`：闭眼 u u + 微笑；三色分区不得串色

**后续命令**
```powershell
cd web
python scripts/gen-pet-depth.py macaw --profile=bird
# 若 happy.jpg 抬爪超出原轮廓：
python scripts/gen-pet-depth.py macaw --profile=bird --union-happy
```

**交互规格**

| 热区 | 文案 | 表情 | 台词 |
| --- | --- | --- | --- |
| `head` | 摸红羽顶 | happy | 嘿嘿～我头上红红的，翅膀中间是黄的，尖上又是蓝的，是不是像彩虹？ |
| `snout` | 点大弯喙 | roar ＋`playCall` | 嘎——响响亮个相！我这弯钩大嘴能轻松咬开最硬的坚果壳哦！ |
| `belly` | 挠彩羽肚 | happy | 好痒呀～我爱吃坚果和热带水果，香甜的果子是我的最爱！ |
| `tail` | 梳长尾羽 | happy | 轻一点哦～我全长 85 厘米，这条长长的尾羽占了好大一半呢！ |
| `paw` | 碰小爪爪 | happy | 看我用爪子抓起果子送到嘴边，是不是像小朋友用小手拿苹果？ |

- `moodLabels`：`彩虹站立` / `眯眼欢笑` / `响响亮叫` / `暖阳打盹`
- `shortMoodLabels`：`彩虹` / `眯笑` / `亮叫` / `打盹`
- `callStatusLabel`：`金刚鹦鹉鸣叫中`
- 热区判定建议：`ny>0.78`→paw；`(nx<0.32 || nx>0.68) && 0.42<ny<=0.82`→tail；`0.40<nx<0.60 && 0.40<ny<=0.58`→snout（喙区间比其他鸟更宽）；`ny>0.58`→belly；其余→head

---

## 4. 实施顺序与验收

### 4.1 推荐顺序（先易后难，先验深度图算法再铺量）

| 序 | 物种 | 理由 |
| --- | --- | --- |
| 1 | 红腹锦鸡 | 复用徽章作 idle，只需 3 态 + 深度图，全链路最短，先跑通 `--profile=bird` |
| 2 | 金刚鹦鹉 | 同为鸟类，可直接复用序 1 验证过的 bird 档参数 |
| 3 | 小熊猫 | 圆润团子 + 圆环纹尾，`round` 档已成熟（老虎/大熊猫验证过） |
| 4 | 亚洲黑熊 | 深色软陶最难，放最后，前面三只的验收经验可直接复用 |

### 4.2 每只的标准流水线

1. 出 `idle`（红腹锦鸡跳过）→ 按 §3 要点 + 规范 §2.1 母模板
2. 以 `idle` 为唯一参考图出 `happy` / `roar` / `cozy` → 逐张肉眼比对头心/耳缘/斑纹/底色
3. `gen-pet-depth.py` 生成 `depth.png`
4. `image-compress-inplace` 无损压缩新落盘图片（`AE=0`）
5. `cd web && npm run sync:assets` → 生成带 `?v=` 的 `ANIMAL_PETS`
6. 在 `petPilot.ts` 新增 `InteractivePetSpec` 并加入 `INTERACTIVE_PET_REGISTRY`
7. `cd web && npm run verify`（含 `tests/model.test.ts` 的指纹契约测试）

### 4.3 验收清单（每只都要逐项过）

- [ ] 四张表情图与 `depth.png` 齐全，`ANIMAL_PETS` 中五个槽位全部带 `?v=<8位hex>`
- [ ] `spec.bgColor` 与 `idle` 图四角实测色一致（不是抄展区标准色）
- [ ] 头顶/羽冠/耳尖留白 ≥ 15%（实机快速甩鼠标看是否削顶）
- [ ] 四态切换零重影（`idle ↔ cozy` 165ms 眨眼、`idle ↔ roar` 说话口型）
- [ ] 深色物种（黑熊、小熊猫）闭眼状态清晰可辨
- [ ] 五个热区点击命中与文案对应正确，`snout` 能触发真实叫声
- [ ] 详情卡默认进 3D 萌宠，可切回「博物版画」
- [ ] 列表卡片无 WebGL，仅显示 `✨ 3D萌宠` 胶囊

---

## 5. 待决事项与已知漂移（实施前请确认）

### 5.1 红腹锦鸡的展区归属存在文档与代码漂移 ⚠️

| 来源 | 说法 |
| --- | --- |
| `data.ts` L170（**代码事实**） | `zone: "panda"`，展区名「大熊猫竹谷」 |
| `data.ts` L69 | `birds` 展区 `coverId: "goldenpheasant"`（被当作彩羽天空林的封面物种） |
| `asset-art-prompts.md` | 红腹锦鸡归在「大熊猫竹谷（3 种）」分组 |
| `interactive-pet-guide.md` §1 速查表 | 把 `badge-birds.jpg` 列为红腹锦鸡的可复用 `idle` |

**结论与处理**：代码事实是 `zone=panda`，但徽章画的确实是它。本需求按「**idle 复用 `badge-birds.jpg`、`bgColor` 取该徽章实测色 `#FCEBE1`**」执行；
**不要**因为 `zone=panda` 就去拿 `badge-panda.jpg`（那是大熊猫）。
代码侧只需 `resolvePetAssets('goldenpheasant', zoneBadgeUrl('birds'))`，不改 `data.ts`。
是否需要修正 `data.ts` 的 `zone` 字段属独立议题（会影响展区物种列表与地图徽章联动），**不在本批次范围内**，需单独确认。

### 5.2 `spec.bgColor` 与展区标准色不一致是否可接受

已上线先例（丹顶鹤 `#F8B6A6` vs 湿地 `#E9F5F7`）证明该字段跟图走。若产品侧要求「同展区四只萌宠背景必须同色」，
则小熊猫（`panda` 区）必须严格用 `#E6F2E1`，出图时要在提示词里写死色值并做角点校验。**建议按后者执行**。

### 5.3 小熊猫与 `lucky-guide` 的形象重叠

`redpanda.luckyTip` 明说它是全园导览萌宠 Lucky 的本尊原型，而 `mascot/lucky-guide.jpg` 已是同物种。
需确认：萌宠版小熊猫是否要在造型上与 Lucky **刻意区分**（如 Lucky 戴导览帽、萌宠版不戴），避免同屏出现两只几乎一样的形象。

### 5.4 亚洲黑熊的「尾巴」热区语义

黑熊尾巴极短，`tail` 热区在解剖上不显眼。可选方案：
- 方案 A：仍叫「挠小短尾」，判定放在坐姿一侧的短尾位置（本文默认）
- 方案 B：改为「抱蜂蜜罐」，在 idle 中抱一个极简木蜜罐，`tail` 热区指向它（更贴合「爬树找蜂蜜」科普点，但会增加一次出图迭代）

**建议方案 B**，与规范 §2.3「圆润团子可抱一件极简标识物」一致；若采纳，idle 提示词需追加「抱着一个小木蜂蜜罐」，且四态位置锁死。
