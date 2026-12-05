# 动物叫声资源目录

本目录存放物种叫声录音，供卡片上的「听叫声」按钮播放。

## 命名规则

```
<animalId>.<ext>
```

- `animalId` 取自 `web/lib/zoo/data.ts` 中每条物种的 `id`，例如 `panda`、`crane`、`southtiger`、`goldenpheasant`。
- 支持的扩展名：`.mp3`（推荐）、`.m4a`、`.ogg`、`.wav`、`.opus`、`.aac`。
- 匹配时忽略大小写与 `_`/`-` 分隔符，因此 `red_panda.mp3` 与 `redpanda.mp3` 等价。

## 生效方式

放入文件后执行 **`npm run sync:assets`**（构建时会自动执行），
`lib/zoo/assets.generated.ts` 会重新生成，对应物种的按钮即从「待补充」变为「听叫声」。
**无需修改任何业务代码。**

> 只上线音频文件而不重新构建是无效的：资产清单在构建期内联进页面包。
> 详见 `docs/OPERATIONS.md` §4。

## 音频建议

| 项 | 建议值 |
| --- | --- |
| 时长 | 1–5 秒 |
| 响度 | -16 LUFS 左右（播放端已把音量压到 0.9，避免惊吓） |
| 采样率 | 44.1 kHz / 48 kHz |
| 声道 | 单声道即可 |

## 缺省行为

未提供录音的物种，按钮渲染为禁用态并显示「待补充」：
不发网络请求、不产生 404、不影响名称朗读。

## 许可与署名

本目录录音取自 Wikimedia Commons 与 iNaturalist 的公开授权录音，每条录音的许可（CC0 / CC BY / CC BY-SA / CC BY-NC）、作者与原始文件链接
见同目录 **`CREDITS.md`**（随资产一同发布）。其中 `kangaroo.mp3` 为唯一 CC BY-NC 条目（禁商业用途），详见该文件的「直接补录说明」。

- `CREDITS.md` 由音频生成管线在 `studio/assets/sounds/` 下产出，此处为其发布副本；管线重跑后需重新复制，勿手工编辑。
- 部分物种改用同属 / 同科近缘种录音（如丹顶鹤代以蓑羽鹤、鸳鸯代以林鸳鸯、豺代以非洲野犬），
  实际情况以 `CREDITS.md` 的「近似种说明」与 `studio/assets/sounds/manifest.json` 的 `substitute` 字段为准。
- 尚未找到合规录音的物种列于 `CREDITS.md` 末节，其按钮保持「待补充」降级态。