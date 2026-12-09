# 名称语音合成规范（`tts/name/` 专用）

> 本文是「动物名称朗读」这条音轨的**唯一口径**，2026-12 按实际落地版本定稿（62 个物种全量执行过一遍；2026-12-09 起新增物种按第九节单独走，当前含 `eagle` 共 63 条）。以后新增物种、修补单条、换音色，都按这里做。
> 讲解语音（`tts/curious/`、`tts/scout/`）不适用本规范，仍按 [external-tts-gen-guide.md](./external-tts-gen-guide.md) 执行；该文档第五节为 2026-12-09 定标的固定流程（基准音频锁定 + 后处理链 + 验收阈值），新增物种照那节做，不要再走 `npm run gen:tts`。

配套文件：
- 机器可读参数：[`tts-test/rollout/spec.json`](../../tts-test/rollout/spec.json)
- 生成脚本：[`tts-test/rollout/scripts/make_name_audio.py`](../../tts-test/rollout/scripts/make_name_audio.py)
- 切分诊断：[`tts-test/rollout/scripts/split_en.py`](../../tts-test/rollout/scripts/split_en.py)

---

## 一、成品形态

一条名称语音 = **中文名 → 320ms 静音 → 英文名**，播完即止，不做演绎、不加音效。

| 参数 | 取值 | 说明 |
| --- | --- | --- |
| 容器 / 编码 | MP3 / LAME | 与站内其他音轨一致 |
| 采样率 / 声道 | 24000 Hz / 单声道 | 与原素材一致，前端不重采样 |
| 比特率 | 96 kbps | 单条约 25–60 KB |
| 响度 | 两段各 `-20 LUFS` 后再拼接 | 中文与英文不能有音量跳变 |
| 中英间隔 | **320ms** | 见第三节「为什么不是 220ms」 |
| 首尾静音 | 开头 ≤ 0.10s，结尾 ≤ 0.15s | 逐字高亮依赖真实音频进度 |
| 中文段时长 | 正常语速念完名字即可（2 字约 0.7–1.0s） | 不允许拉长、加语气词 |

命名：`<animalId>.mp3`，全小写，落地 `web/public/assets/tts/name/`。

## 二、素材来源（不可混用）

- **中文段：必须自生成**（豆包自带语音合成，`text_to_audio_plus`）。**禁止调用小米 MiMo**（`MIMO_API_KEY` 只属于童声讲解轨，名称语音不用）；也**不要再跑 `web/scripts/gen-tts.mjs --roles=name`**，该入口已硬性报错，见第九节。
- **英文段：必须从原文件切出来**。`tts-test/rollout/backup-name/<id>.mp3` 是替换前的原始素材（中文女声 + 英文男声），英文部分直接 `atrim` 截尾段，**不许重新合成英文**——用户要求英文保持现状。
- 原始文件备份额度只有一份，**任何脚本的英文源都必须指向 `backup-name/`**。指向 `public/assets/tts/name/` 会把自己上一轮的成品当英文源，形成自我污染（踩过）。

## 三、三个必须遵守的规则（都是踩坑换来的）

**1. 中英分界 = 「最后一个后面仍有 ≥0.45s 语音的内部停顿」**

不能用「第一个 ≥0.25s 的停顿」，也不能用「基频落差最大的停顿」。原因：中文名内部本身会有停顿和音高掉档。`灰狼` 原素材里「灰」0–0.56s、「狼」0.94–1.36s，中间 0.38s 停顿且基频掉档明显，按前两种规则都会把分界切到 0.94s，导致英文段开头残留旧音色的「狼」，成品变成「灰狼（新声）+ 狼（旧声）+ grey wolf」。取最后一个候选后，wolf 落到 1.65s，与 ASR 一致。全量 62 条里 wolf / meerkat / zebra 有多于一个候选停顿，其余唯一。

**2. 间隔 320ms，不是原来的 220ms**

`scripts/check-tts.mjs` 用「最大间隙」定位中英分界。Two-toed Sloth 这类两词英文，词间停顿有时接近 220ms，间隔取 220ms 会被误判成中英分界，质检直接报错。320ms 能稳定压过英文内部词距，同时听感上仍是自然的一顿。

**3. 短英文段要防「响度测不出来」**

`loudnorm` 对 <0.4s 的片段测不出整合响度，返回 `-inf`，算出的增益是 `inf dB`，会把英文段直接变静音（gibbon 首次全量就中招）。规范做法：检测到 `-inf` 或 < -50 LUFS 时，回退用 `volumedetect` 的 `mean_volume + 3dB` 作为近似响度。

## 四、中文段生成口径

Prompt 模板（`spec.json → zh_generation.prompt_template`）：

```
一位年轻的中文女声，在安静的室内随口读出一个动物名字，语速正常，吐字自然，不加背景音乐和音效，只读这几个字：{中文名}。
```

- 音色取「普通年轻女声、正常语速」，不加演绎、不带播音腔、不带录音棚感；全站 62 条必须同一音色（实测 f0 中位数 227–250Hz 区间即视为同批）。
- 生僻字必须逐条核听。踩过两次错字：刺猬→「刺猜」、疣鼻天鹅→「疙鼻天鹅」，都要重生成。
- 单条验收三条：① ASR 能识别出与名称一致的词；② 中文内部无 ≥0.12s 静音（有的话质检会把中文段切碎，判「过短」）；③ f0 与同批中位数相差 ≤40Hz。
- 中文原始 wav（44.1kHz 立体声）留档在 `tts-test/rollout/_raw-zh/<id>.wav`，重跑任何一条都不必重新合成。

## 五、执行流程

```powershell
# 1) 新增/重做某几条：先放好中文源 _raw-zh/<id>.wav
cd F:\AI\Zoo-Guide\tts-test\rollout\scripts
python make_name_audio.py --id otter --install

# 2) 只构建不安装（预览）
python make_name_audio.py --id otter --out F:\AI\Zoo-Guide\tts-test\_preview

# 3) 手工指定分界（自动切分明显不对时）
python make_name_audio.py --id wolf --split 1.65 --install

# 4) 原素材英文缺失/被截断时，直接给一条独立英文音频（跳过切分）
python make_name_audio.py --id gibbon --en F:\AI\Zoo-Guide\tts-test\rollout\en-overrides\gibbon.mp3 --install

# 5) 全量重建
python make_name_audio.py --all --install
```

脚本会打印每条的分界点、中英时长、响度、f0，并对「中文过短」「音色可疑」「候选停顿偏多」给出提示。参数全部读 `spec.json`，不要改代码里的常量。

### 英文段必须重做时的规矩

只有原素材的英文确实缺失或被截断，才允许补英文，且：

1. **音色仍用 `name.enPresetVoice` = Dean**（`lib/audio/mimo-voices.json`），不能换别的音色、也不能用别的引擎，否则 62 条里会有一种声音格格不入。
2. 补出来的英文存 `tts-test/rollout/en-overrides/<id>.mp3`，构建时用 `--en` 传入，不要覆盖 `backup-name/`。
3. **验收别靠孤立单词的 ASR**：本项目 ASR 对 0.3–0.6s 的单个英文词基本不可用（已知正确的 `koala`、`ostrich` 段识别结果为空，`lynx` 被听成 "eurasian links"）。正确做法是把同一个词放进句子里用同音色再合成一条（如 `The gibbon is a small ape…`）做语境识别，确认音色本身的发音正确；必要时用 `scripts/word_sim.py` 把孤立词与句子里切出的词做相似度对比（gibbon：对 "gibbon" 0.53、对 "given" 0.42）。


## 六、验收门禁

1. `cd web && npm run check:tts` —— 基线（原始素材）是 **通过 12 / 警告 46–48 / 失败 2（panda、macaque）**。新版本失败数不得超过 2，超过的必须逐条定位，不能直接放过。
2. 全量 ASR 复核：每条成品必须识别出「中文名 + 英文名」。任务号与逐条结果留档在 `tts-test/rollout/qa-tasks.txt`、`qa-1~3.txt`。
3. 抽听：至少听 wolf、lynx、goat 三条（验证分界）、一条长英文（如 tortoise）、一条短英文（如 hippo）。

**关于质检告警的处置口径**：`ZH_TONE` 类警告是「新音色字调与原音色不同」的正常差异，人工复听即可；`ZH_TOO_SHORT` 类失败要先看 ASR——如果中文和英文都完整，说明是质检按最大间隙分段的口径误判（sloth、hippo 即属此类），不算内容缺陷，但必须写进交付说明。

## 七、例外与已知缺陷

| 条目 | 状态 | 处理 |
| --- | --- | --- |
| `gibbon` 长臂猿 | 原始 mp3 的英文被截成 0.27s（`Gibbon` 没说完整） | **已修**：用原音色 Dean 补一条英文，见 `tts-test/rollout/en-overrides/gibbon.mp3`，构建时用 `--en` 指定 |
| `peacock` 蓝孔雀 | 原始 mp3 的英文不是缺失而是**念糊**：1.0s 挤完 `Indian Peafowl`，ASR 转成 “lizzie and p foul”，用户复听也听不出 indian 之后的词 | **已修**：用 Dean 重合成 `Indian Peafowl.`（自然语速 1.41s），见 `tts-test/rollout/en-overrides/peacock.mp3`，构建时用 `--en` 指定 |
| `panda` 大熊猫 | 原英文段仅 0.17s，音高几乎无起伏 | 原素材缺陷，质检一直失败，不作为回归指标 |
| `macaque` 猕猴 | 原英文段仅 0.09s | 同上 |
| `sloth` / `hippo` | 成品内容完整（ASR 已确认），质检判「中文过短 / 英文扁」 | 分段口径误判，接受并记录 |

## 八、回滚

```powershell
Copy-Item F:\AI\Zoo-Guide\tts-test\rollout\backup-name\*.mp3 F:\AI\Zoo-Guide\web\public\assets\tts\name\ -Force
# 或
git checkout -- web/public/assets/tts/name
```

单条回滚同理，只拷对应 `<id>.mp3`。

## 九、新增物种（没有替换前的原素材）

新增物种时没有 `backup-name/<id>.mp3` 可切英文，也没有旧版中文可参考，按下面三步走（金雕 `eagle`，2026-12-09 即此流程）：

1. **中文**：用豆包 `text_to_audio_plus`，prompt 直接套 `spec.json → zh_generation.prompt_template`（把 `{zh}` 换成中文名并带句号）。返回的 wav 已是 44.1kHz 立体声 s16，原样落 `_raw-zh/<id>.wav`。
   - 至少生成两条候选再挑：同一条 prompt 两次的中文段长度可能差 30% 以上（金雕一次 0.46s、一次 0.72s），取 **0.6–0.8s** 且 f0 落在 227–250Hz 的那条。
2. **英文**：没有原素材可切，用 `name.enPresetVoice`（Dean）单独合成英文名（如 `Golden Eagle.`），存 `en-overrides/<id>.mp3`。这是「英文必须从原文件切」的唯一例外，性质与 gibbon / peacock 相同——不补就没有英文。
3. **构建与验收**：
   ```powershell
   cd F:\AI\Zoo-Guide\tts-test\rollout\scripts
   python make_name_audio.py --id eagle --en ..\en-overrides\eagle.mp3 --install
   cd F:\AI\Zoo-Guide\web
   npm run check:tts -- --animal=eagle
   ```
   同时在 `spec.json → known_exceptions` 记一条（该条无备份、必须 `--en`），否则 `--all` 会当成「缺英文源」直接跳过。

### 名称轨唯一入口（不要再走 gen-tts）

`web/scripts/gen-tts.mjs` 自 2026-12-09 起对 `--roles=name` 直接报错，它只生成 `curious` / `scout`。原因：脚本里内置的是「中文苏打 + 220ms 间隔」的旧格式，与本文口径冲突，放行必然又产出一批旧音色。`lib/audio/mimo-voices.json` 的 name 角色也只保留 `enPresetVoice`（Dean）供补英文，`zhPresetVoice` / `gapMs` 已删除。

## 十、变更记录

| 日期 | 变更 |
| --- | --- |
| 2026-12-08 | 定稿。中文改为自生成（弃用 MiMo「苏打」），中英间隔 220→320ms，分界规则改为「最后一个候选停顿」，全量替换 61 条（gibbon 暂保留） |
| 2026-12-08 | `gibbon` 补齐：原英文被截断，用 Dean 重补一条（`--en`），62 条全部换成新中文。补记「孤立单词 ASR 不可用」的验收口径 |
| 2026-12-08 | `peacock` 英文重做：原素材英文念糊（非缺失），用 Dean 重合成 `Indian Peafowl.` 存 `en-overrides/peacock.mp3`，`--en` 重建；成品 2.26s，`check:tts` 0 失败 1 警告（两条 ZH_TONE） |
| 2026-12-09 | 新增物种 `eagle`（金雕）：中文豆包生成、英文 Dean 合成至 `en-overrides/eagle.mp3`，`--en` 构建，成品 2.05s（中文 0.72s / 间隔 0.32s / 英文 1.03s），`check:tts` 0 失败 0 警告 |
| 2026-12-09 | 补齐「新增物种」流程并收紧入口：`gen-tts.mjs` 对 `--roles=name` 直接报错，删除「中文苏打 + 220ms」拼接分支；`mimo-voices.json` 的 name 角色只保留 `enPresetVoice` |
