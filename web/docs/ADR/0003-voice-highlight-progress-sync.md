# ADR 0003 · 语音跟随高亮的时间基准：真实媒体时钟，而非字数估算

- 状态：已采纳（Accepted）
- 日期：2026-12-05
- 决策者：项目实现方（基于用户反馈「小朋友说：下面文字的标注进度快于语音的播报」）

## 背景

小朋友语音气泡（`KidVoiceBubble`）播放时会逐字高亮台词，并显示一条进度条。
旧实现没有接任何播放信号：它用 `estimateKidDurationSec()` 按「字数 × 0.175 秒」估一个总时长，
再用 `setInterval(90ms)` 让进度从 0 线性跑到 1。

实测（本项目 `public/assets/tts/**` 预生成 mp3 的帧头解析）：

| 台词 | 真实时长 | 旧估算 | 偏差 |
| --- | --- | --- | --- |
| panda / curious（54 字） | 14.3s | 9s | 提前 37% |
| panda / scout（49 字） | 12.2s | 9s | 提前 26% |
| redpanda / curious（56 字） | 15.8s | 10s | 提前 37% |
| lion / scout（59 字） | 19.4s | 10s | 提前 49% |

即：字幕永远跑在声音前面，读到句尾时语音才讲到一半——这是小朋友一眼就能看出的错位，
不是调参问题，是**拿估算当时钟**的结构问题。

## 决策

**高亮的唯一时间基准是真实播放信号，没有信号就显示等待态，绝不猜。**

- mp3 路线（绝大多数物种）：`ClipPlayer.play()` 新增可选 `onProgress(ratio)`，
  由音频元素的 `currentTime / duration` 驱动（rAF 采样，`duration` 未就绪时不上报）。
- 合成回退路线：`SpeechEngine.speak()` 新增可选 `onProgress(index, ratio)`，
  只从 `SpeechSynthesisUtterance.onboundary` 的 `charIndex/charLength` 换算，
  不派发该事件的浏览器（如部分 iOS 内核）不会回调。
- 通道层：`AudioChannel` 维护一份量化进度（`quantizeProgress`，1/200 步长），
  通过独立的 `subscribeProgress` 广播；进度的变化与播放态变化解耦，
  **不进 AudioContext**，避免几十张卡片的按钮跟着每帧重渲染。
- UI：`KidVoiceBubble` 订阅 `useKidProgress()`；`progress === 0` 表示还没有任何真实位置，
  此时文字不做高亮、进度条走不确定态流纹。
- `estimateKidDurationSec()` 降级为「语音条时长徽章」的显示近似值，系数按实测重标定为 0.265。

## 理由

1. **估算再准也不能跟随**：`rate` 之外的停顿、标点、音色、引擎实现差异都会让偏差随时变，
   只有媒体时钟/引擎事件能真正对齐。
2. **宁可滞后，不可超前**：等待态让高亮落后于声音（甚至暂时不亮），
   比「字幕抢跑」造成的误导小得多；儿童跟读场景里，超前会让孩子跳过正在念的字。
3. **不改交互契约**：单通道互斥、toggle 停止、mp3 优先合成兜底全部保持不变，
   只增加一条可选回调，旧调用（名称朗读、叫声）零改动。

## 后果

- 收益：高亮与声音严格同步（实测 panda 台词 24%→98% 的推进耗时与 14.3s 音频一致）；
  进度量化去重后约 14 次/秒更新，只有气泡重渲染。
- 代价：合成引擎不出 `boundary` 时没有逐字高亮（转为等待态）。这类浏览器在本项目里属于少数
  ——预生成 mp3 覆盖 60 个物种 × 2 种语气，mp3 缺失才会走合成。
- 时长徽章由估算改为重标定系数后仍有 ±10% 误差；要绝对准确需把 mp3 时长写入资产清单，
  当前不做（徽章只是观感信息，正片进度不受影响）。

## 相关

- 实现：`lib/audio/{plan,clips,speech,channel}.ts`、`components/audio/{AudioProvider,KidVoiceControls}.tsx`
- 样式：`styles/audio.css`（`.kid-bubble-progress.is-pending` 不确定态）
- 测试：`tests/audio.test.ts`（进度量化、媒体时钟上报、停止归零、无信号保持 0）
- 上游决策：ADR 0001（独立触发 + 单通道互斥）
