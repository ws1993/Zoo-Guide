# studio 素材长名 → web 部署名 对照表

`studio/assets/animals/` 曾是插图原图的落盘位置，文件名取自设计稿的长名称（如 `Aldabra giant tortoise.jpg`）。
这些图已与 `web/public/assets/animals/` 下的同名 `animalId` 文件**逐字节相同**（57/57，MD5 一致），
为免仓库内保存两份相同素材，`studio/` 目录已移除，对照关系固化在此表。

- 图左：设计稿/素材工具产出时的原文件名
- 图右：`web/public/assets/animals/` 下的部署文件名 = `animalId`（见 `web/lib/zoo/data.ts`）

规则只覆盖部分情况，**不能靠简单改名推导**，因此保留本表：例如 `amur_tiger` → `tiger`、
`Elk` → `mildeer`、`King cobra` → `kingsnake`、`monitor` → `crocmonitor` 均非字面转换。

| studio 原文件名 | web 部署文件名 |
| --- | --- |
| `Aldabra giant tortoise.jpg` | `tortoise.jpg` |
| `Alpaca.jpg` | `alpaca.jpg` |
| `amur_tiger.jpg` | `tiger.jpg` |
| `Asian small-clawed otter.jpg` | `otter.jpg` |
| `asianelephant.jpg` | `elephant.jpg` |
| `badger.jpg` | `badger.jpg` |
| `Black Swan.jpg` | `blackswan.jpg` |
| `blackbear.jpg` | `blackbear.jpg` |
| `blue peacock.jpg` | `peacock.jpg` |
| `burmesepython.jpg` | `python.jpg` |
| `Chameleon.jpg` | `chameleon.jpg` |
| `chimp.jpg` | `chimp.jpg` |
| `chinesealligator.jpg` | `alligator.jpg` |
| `dhole.jpg` | `dhole.jpg` |
| `Elk.jpg` | `mildeer.jpg` |
| `emu.jpg` | `emu.jpg` |
| `Eurasian eagle-owl.jpg` | `owl.jpg` |
| `flamingo.jpg` | `flamingo.jpg` |
| `fox.jpg` | `fox.jpg` |
| `gibbon.jpg` | `gibbon.jpg` |
| `giraffe.jpg` | `giraffe.jpg` |
| `goat.jpg` | `goat.jpg` |
| `goldenmonkey.jpg` | `goldenmonkey.jpg` |
| `goldenpheasant.jpg` | `goldenpheasant.jpg` |
| `Guinea pig.jpg` | `guineapig.jpg` |
| `hippo.jpg` | `hippo.jpg` |
| `kangaroo.jpg` | `kangaroo.jpg` |
| `King cobra.jpg` | `kingsnake.jpg` |
| `koala.jpg` | `koala.jpg` |
| `lemur.jpg` | `lemur.jpg` |
| `leopard.jpg` | `leopard.jpg` |
| `lion.jpg` | `lion.jpg` |
| `Lop-eared rabbit.jpg` | `rabbit.jpg` |
| `lynx.jpg` | `lynx.jpg` |
| `macaque.jpg` | `macaque.jpg` |
| `Mandarin duck.jpg` | `mandarinduck.jpg` |
| `meerkat.jpg` | `meerkat.jpg` |
| `monitor.jpg` | `crocmonitor.jpg` |
| `mute swan.jpg` | `swan.jpg` |
| `orangutan.jpg` | `orangutan.jpg` |
| `ostrich.jpg` | `ostrich.jpg` |
| `panda.jpg` | `panda.jpg` |
| `pelican.jpg` | `pelican.jpg` |
| `raccoondog.jpg` | `raccoondog.jpg` |
| `red_panda.jpg` | `red_panda.jpg` |
| `Red-crowned crane.jpg` | `crane.jpg` |
| `Red-eyed tree frog.jpg` | `treefrog.jpg` |
| `rhino.jpg` | `rhino.jpg` |
| `scarlet macaw.jpg` | `macaw.jpg` |
| `Sika deer.jpg` | `sikadeer.jpg` |
| `sloth.jpg` | `sloth.jpg` |
| `southtiger.jpg` | `southtiger.jpg` |
| `Spotted seal.jpg` | `seal.jpg` |
| `squirrelmonkey.jpg` | `squirrelmonkey.jpg` |
| `sulphur-crestedcockatoo.jpg` | `cockatoo.jpg` |
| `wolf.jpg` | `wolf.jpg` |
| `zebra.jpg` | `zebra.jpg` |

`studio/assets/sounds/` 的 48 个 mp3 同理（与 `web/public/assets/sounds/` 逐字节相同），且已有
`studio/assets/sounds/manifest.json` 与 `CREDITS.md` 记录来源，删除时不保留额外映射（文件名即 `animalId.mp3`）。

> `design-demos/lucky-data.js` 里仍有 15 条 `../studio/assets/animals/...` 相对路径引用。
> `studio/` 移除后，直接浏览器打开 `design-demos/dir-1.html` 会缺图 —— 这是原型快照的预期状态，
> 不影响 `web/` 的任何构建（`web/` 只读 `public/assets/`）。
