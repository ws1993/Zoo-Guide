# 自定义萌宠管线（照片 → 专属 2.5D 萌宠）

> 本文回答一个问题：**「小米 SU7 座舱萌宠那种东西，我们能不能也做一个，走哪条路？」**
>
> 结论先行：**能，而且渲染侧一行代码都不用改**。选定的路是
> 「照片 → 软陶纯底基准图 → 四态像素锁定 → 无断崖深度图 → 既有 WebGL 2.5D 渲染器」。
> 两个硬边界：① 生图必须依赖外部模型凭据（本机现有 `GEMINI_API_KEY` 已失效）；
> ② 「像素锁定」不能指望模型，必须由**合成**保证。
>
> - 硬规格沿用 [interactive-pet-guide.md](./interactive-pet-guide.md)（唯一规范 owner）
> - 架构取舍背景见 [ADR 0004](./ADR/0004-interactive-pet-25d-route.md)
> - 小米官方方案依据：[萌宠随行，爱伴旅途，小米视觉生成引擎打造新一代 SU7 萌宠功能](https://mp.weixin.qq.com/s/W-PXEcjIp16g2ruWZ2zyXA)（小米技术，2026-04）

---

## 1. 小米官方是怎么做的（拆成可对照的三段）

小米那套的内部引擎叫 **Vision Forge**，把「图像生成 + 视频生成 + 图像/视频分割与融合」用大模型 Agent 串起来，
最终输出**沉浸式车载萌宠视频**。官方自述三个效果指标，对应三段技术：

| 小米的效果指标 | 官方原话要点 | 技术段 |
| --- | --- | --- |
| **高还原性** | 深度提取颜色、斑纹、耳朵形状、眼睛间距，甚至鼻头湿润感，「一眼认出」 | 形象生成（风格「构图师」）：图像生成模型 + 原图深度理解 |
| **高灵动性** | 会眨眼、摇尾、动起来，随点击即时反应；MoE-LoRA 分物种专家 + ACC-FlowGRPO 强化学习 | 动作生成（动效「造梦师」）：视频生成模型 |
| **高自然度** | 高精度抠图融合，毛发根根分明、像素级透明度、消除色边，「仿佛真的趴在仪表台上」 | 高精度提取（细节「微雕师」）：端到端抠图，一次出 alpha mask |

另有两条工程事实值得抄：**数十倍推理加速**（特征缓存 + 算子量化，把排队时间压到「几分钟」）、
以及「一键 Pin 至车机」＝生成的资产必须能被桌面随时挂载。

---

## 2. 三条候选路，为什么选第一条

| 路线 | 做法 | 收益 | 代价 / 否决理由 |
| --- | --- | --- | --- |
| **A. 软陶纯底四态 + 现有 2.5D 渲染器**（选定） | 照片 → 生图风格化成软陶团子（纯色底）→ 三态表情 → 深度图 → 现有 `TigerPet25D` | **渲染器零改动**；与本仓库既有 9 套萌宠同一套规范、同一套门禁；成本最低 | 「毛发根根分明」做不到；动效是程序化视差而非视频 |
| B. 复刻小米原味：真 alpha + 视频 | 照片 → 毛发级 alpha → 视频生成 → 合成到页面背景 | 视觉上限最高 | 与现有 WebGL 逐帧交互架构冲突，需首尾帧闭环；视频模型 $0.02–0.05/秒；一次性大改渲染层 |
| C. 混合：软陶形象 + 视频动效 | A 的形象 + B 的动效 | 折中 | 仍需引入视频管线与循环播放器，收益低于复杂度 |

**否决 B/C 的核心理由**：本项目的互动是"鼠标划过去有深度视差、点五个部位有不同反应、跟语音口型联动"，
这是**实时交互**；视频是**预渲染循环**，两者共存要新写播放器与状态机，而视觉收益集中在「毛发透光」这一项上。
先用 A 把「用户自己的宠物」这件事跑通，把 B 当成 A 的可选升级（见 §7）。

---

## 3. 选定路线：五步 SOP（每步都有实测数字）

```text
① 照片 → 合规底板      prep-plate.py（抠图 + 构图归一 + 像素锁定变换）
② 底板 → 三态          generate.mjs（外部生图模型，只改眼/腮红/嘴）
③ 三态 → 锁到同一栅格   prep-plate.py --use-transform（工程兜底，模型不保证对齐）
④ 底板 → 无断崖深度图   gen-pet-depth.py（既有脚本，未改一行）
⑤ 登记 → 构建 → 渲染    register.mjs → sync-assets.mjs → /pet-studio
```

### ① 照片 → 合规底板（`scripts/petgen/prep-plate.py`）

**这一步是整条路的关键补齐**。既有的 `gen-pet-depth.py` 前景掩码只认「四角纯色底板 + 欧氏色差阈值 13.5」，
所以**真实照片根本进不了管线**（沙发、地毯、草地会让掩码糊成一片）。`prep-plate.py` 补三件事：

1. **抠图**：`--mode=matte` 用 GrabCut 中心初始化分割 + 1.5px 羽化 + 退化保护（抠崩时退回中心椭圆）；
   `--mode=plate` 用于已是纯底 AI 产物的场景；`--mode=auto` 按四角离散度自动判别（阈值 6.0）。
2. **构图归一**：按规范强制「主体占高 65%–70% + 头顶留白 ≥16% + 水平居中（±6%）」，超出即报违规并非零退出。
3. **像素锁定**：首次在 `idle` 上算出 `plate-transform.json`（scale / 偏移 / 源 bbox），
   三态用 `--use-transform` 复用同一变换 —— 这样「头心、耳缘、斑纹纹丝不动」是**数学保证**，而不是祈祷模型听话。

**抠图质量实测**（真值主体合成进仿实拍背景，量化 IoU）：

| 样本 | 主体特征 | IoU | Precision | Recall | 判断 |
| --- | --- | --- | --- | --- | --- |
| `tiger/happy` | 高对比橙黑条纹 | **0.9895** | 0.9915 | 0.9979 | 优秀 |
| `koala/happy` | 中对比灰白 | **0.9854** | 0.9869 | 0.9984 | 优秀 |
| `goldenmonkey/roar` | 高对比金色 | **0.9743** | 0.9746 | 0.9997 | 良好 |
| `crane/idle` | **白羽 on 浅底（低对比）** | **0.8460** | 0.8462 | 0.9997 | **边界：偏"多吃"** |

> 边界结论：**主体与背景色差足够时 GrabCut 够用（IoU ≥ 0.97）；浅色毛发/低对比主体 precision 掉到 0.85，
> 会把背景也吃进主体**（Recall 仍 0.9997 说明是"多吃"而非"漏吃"），视觉上表现为边缘一圈背景色。
> 产品级需要换 BiRefNet（见 §6）。

### ② 底板 → 三态（`scripts/petgen/generate.mjs`）

提示词母模板与 [interactive-pet-guide.md](./interactive-pet-guide.md) §2.2 同源，差别是把"参考图"
从展区徽章换成**用户自己的 idle**，并显式加入"保留这只个体的花色/面罩/耳尖/鼻色"条款（对齐小米的"高还原性"）。

必须接受的现实：**没有任何商业生图 API 承诺"只改眼睛、其余像素不动"**。
Gemini 的官方 inpainting 是**对话语义遮罩**（文档全文检索 `mask|inpaint` 仅 3 处，全在同一段，**没有二值 mask 入参**），
高保真保留同样只是"把细节描述得更详细"的话术。所以对齐只能靠第 ③ 步与 §7 的 ROI 回贴。

### ③ 三态 → 锁到同一栅格

`prep-plate.py --use-transform` 把三态套用 idle 的同一 scale/offset。实测四态对齐（对 idle 的逐像素差）：

| 对比 | 全图变化像素(>12) | 头身区变化 | 最大像素差 |
| --- | --- | --- | --- |
| happy vs idle | 8.66% | 5.90% | 218 |
| roar vs idle | 2.99% | 2.23% | 142 |
| cozy vs idle | 4.32% | 3.47% | 189 |

变化集中在面部（表情），轮廓区基本不动 —— 这正是 165ms 眨眼与说话口型不重影的前提。

### ④ 深度图

直接用既有 `scripts/gen-pet-depth.py`（外扩膨胀 ~32px + 高斯平滑 + 单调同向视差），**未做任何修改**。
因为 ① 已保证输入是「合规纯底 + 主体占高 67.5%」，脚本的前提条件被满足。

### ⑤ 登记与渲染（`scripts/petgen/register.mjs` + `/pet-studio`）

- **不进 `INTERACTIVE_PETS` 静态注册表**：那张表被 `tests/model.test.ts` 强制要求"必须是 `data.ts` 里的合法物种"。
  用户自己的猫不是动物园物种，硬塞会破坏契约。
- 改走独立命名空间：`public/assets/pets/_custom/<petId>/` + 清单 `public/assets/pets/_custom/pets.json`。
  `sync-assets.mjs` 新增 `scanCustomPets()`，输出 `CUSTOM_PETS`（**资产 URL 与 `?v=` 内容指纹仍由它唯一发号**）。
- 渲染侧：`TigerPet25D` 本来就接受 `spec?: InteractivePetSpec`，所以 `lib/zoo/customPet.ts` 的
  `createCustomPetSpec()` 只需造一个 spec（含通用五热区 `resolveGenericHitZone`），**着色器一行未改**。
- `/pet-studio` 运行期 `fetch` 清单 → 造 spec → 渲染。新增一只宠物仍遵守项目「构建期生成」契约
  （生成完要重新构建才生效，与其它资产一致）。

**浏览器实测**（`out/` 静态产物，Chromium）：

```text
h1 = 萌宠工坊           有没有空态 = false       展示宠物名 = 演示萌宠
canvas = 320×320         WebGL 上下文 = true     控制台消息数 = 0
表情按钮 = 乖巧以待 / 眯眯笑眼 / 出声回应 / 打盹睡觉 / 显示部位热区 / 透视深度图
热区浮层 = 摸头·眯笑 / 点鼻·嘶鸣 / 逗尾 / 戳肚·Q弹 / 击掌     （自定义 spec 被正确消费）
两态截图 canvas 区域差分：mean 5.06 / 10.34% 像素变化 / max 186
面部带差分：mean 7.66 / 16.02% 变化     外框带差分：mean 0.022（轮廓零漂移）
```

---

## 4. 与小米三段的逐项对照

| 小米 | 本站 | 状态 |
| --- | --- | --- |
| 上传一张宠物照片 | `generate.mjs --photo` | 已实现 |
| 提取花色/斑纹/瞳色（高还原） | 生图模型图生图 + 个体特征锁提示词 | **依赖生图凭据** |
| 风格化「构图师」 | 软陶纯底母模板（§2.1/2.2） | 已实现 |
| 眨眼/摇尾/点击回应（高灵动） | 四态交叉淡入 + 深度视差 + 粒子 | 已实现（程序化，非视频） |
| 高精度抠图融合（高自然度） | `prep-plate.py` GrabCut → 纯底合成 | 演示级 |
| 毛发根根分明 alpha | 需 BiRefNet matting | **未实现** |
| 一键 Pin 到桌面 | `/pet-studio` 清单驱动 | 已实现 |

---

## 5. 成本与耗时（外部生图环节）

| 引擎 | 价位 | 备注 |
| --- | --- | --- |
| Seedream 5.5（字节，国内直连） | **≈ ¥0.18/次** | 原生 RGBA + 多层拆分，对本项目最省事 |
| Gemini Pro image | 约 ¥1/级 | 无二值 mask、无 alpha，一致性仅语义级 |
| Qwen-Image-Edit-2511 + ControlNet | 本地免费（Apache 2.0） | 4GB 显存可跑的厂商声明，未实测 |

单只萌宠 = 1 张 idle + 3 张表情 = **4 次生图**，即 ¥0.7–¥4 量级；整链耗时以「分钟」计，与小米口径一致。

---

## 6. 边界与风险（不做的事，以及为什么）

1. **低对比主体会翻车**：白猫白狗、浅色羽毛在 0.85 IoU 档，边缘会挂一圈背景色。
   → 缓解：`--fill` 选与主体反差大的底板色；或直接上 BiRefNet。
2. **毛发级 alpha 未实现**：GrabCut 是硬边分割。要用就要 BiRefNet `matting`
   （MIT 商用 OK、3.5 GiB、96ms，权重 844MB）。**不要用 rembg 默认档**：它默认模型是 BRIA RMBG-2.0，
   **CC BY-NC 非商用**，且 12GB 机器实测 OOM。
3. **生图一致性不归模型管**：四态错位会让 2.5D 视差切头/耳脱节（ADR 0004 踩过）。
   → 已用 `--use-transform` 兜住栅格；**下一档升级是 ROI 回贴**（把未编辑区域用 idle 的像素覆盖回来，
   让"像素锁"由合成保证）。
4. **静态导出没有服务端**：`next.config` 是 `output: 'export'`，所以"上传即生成"必须另设生成端
   （本地 CLI / Vercel Function / 自建服务）。当前实现是**本地 CLI + 构建期生效**，这与项目既有资产契约一致。
5. **动效不是视频**：小米是预渲染视频，本站是实时程序化视差。想要"摇尾"需要额外的关键帧或视频层。

---

## 7. 升级清单（按性价比排序）

| 优先级 | 事项 | 具体做法 | 预期收益 |
| --- | --- | --- | --- |
| P0 | ROI 回贴锁像素 | 三态生成后，把 `|diff| < τ` 的区域替换回 idle 像素，只保留面部 ROI 的模型改动 | 彻底消除轮廓微漂移 |
| P1 | BiRefNet matting 替换 GrabCut | ONNX Runtime 加载 `matting` 权重（本机已有 onnxruntime） | 毛发级软边，低对比主体 IoU 抬到 0.97+ |
| P1 | 生图换 Seedream 5.5 | 原生 RGBA，连抠图都省 | 一次调用出 alpha，链路少一环 |
| P2 | 深度图换 Depth Anything 3 small | Apache-2.0 / 838MiB / 32ms | 比启发式立体高度场更贴合真实体形 |
| P3 | 视频动效（小米原味） | Wan2.2 等首尾帧闭环 | 摇尾/眨眼更真，但需新播放器 |

---

## 8. 复现命令

```powershell
cd web

# 凭据探活（不产生费用）
node scripts/petgen/generate.mjs --probe

# 全链：照片 → 五槽素材（需要有效 GEMINI_API_KEY，或 --key）
node scripts/petgen/generate.mjs --id mycat --photo "$HOME\Pictures\mycat.jpg" --name "我家的猫"

# 登记 → 构建 → 验收
node scripts/petgen/register.mjs --id mycat --name "我家的猫"
npm run sync:assets
npm run build && npm run preview -- --port=4173
# 打开 http://127.0.0.1:4173/pet-studio.html （极简预览服务不做 /x → x.html 映射）
```

---

## 9. 相关 Owner

| 位置 | 职责 |
| --- | --- |
| `web/scripts/petgen/prep-plate.py` | 照片/产图 → 合规底板；抠图、构图归一、像素锁定变换、规范门禁（唯一实现） |
| `web/scripts/petgen/generate.mjs` | 外部生图驱动：三态提示词母模板、Gemini 调用、失败续跑 |
| `web/scripts/petgen/register.mjs` | 五槽校验 + 底板门禁 + 写自定义萌宠清单 |
| `web/lib/zoo/customPet.ts` | 清单类型、`createCustomPetSpec()` 工厂、通用五热区 |
| `web/app/pet-studio/page.tsx` | 自定义萌宠展示页（清单驱动，运行期 fetch） |
| `web/scripts/sync-assets.mjs` | `scanCustomPets()` 与 `CUSTOM_PETS` 导出；资产 `?v=` 唯一发号方 |
| `web/scripts/gen-pet-depth.py` | 深度图生成（本路线未改动，前提由 prep-plate 保证） |
| [interactive-pet-guide.md](./interactive-pet-guide.md) | 硬规格与母模板的唯一规范 owner |