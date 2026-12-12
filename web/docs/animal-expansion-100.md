# 动物扩充到 100 种 · 批次实施计划

> **用途**：把 Lucky 动物园从现册 **63 种**扩到 **100 种**，新增 **37 种**，分 **8 批**执行（7 批 × 5 种 + 末批 2 种）。
> 每批**只做「功能入口 + 文案」**：图片、叫声、语音 mp3 一律本轮不产出，后续单独补。
> 配图工单另见 [animal-art-requests-batch-37.md](./animal-art-requests-batch-37.md)（出图时带走那份）。
>
> 建立于 2026-11，基线为 12 展区 / 63 物种 / 63 张插图。

---

## 1. 三条硬前提（不同步 = `npm run verify` 必红）

| # | 位置                                                                   | 现状                 | 每批必须同步改成                                                         |
| :- | :--------------------------------------------------------------------- | :------------------- | :----------------------------------------------------------------------- |
| 1 | [tests/model.test.ts](../tests/model.test.ts) 第 40 行                  | `toHaveLength(63)` | 该批完成后的新总数（见第 4 节末列）                                      |
| 2 | [lib/zoo/model.ts](../lib/zoo/model.ts) 第 80 行 `ANIMAL_NAME_PINYIN` | 63 条逐字带调拼音    | 每个新 id 补一条，**音节数必须等于汉字字数**（第 74 行测试逐个查） |
| 3 | [lib/audio/kid-scripts.json](../lib/audio/kid-scripts.json)             | 63 条                | 每个新 id 补 `curious` / `scout` 两条，**各 > 25 字**          |

**第 3 条最容易误判**：`kid-scripts.json` 存的是**台词文本**，[tests/audio.test.ts](../tests/audio.test.ts) 第 300–305 行锁的是文本长度与等长关系，**不是 mp3 文件**。
所以「声音不生成」= 不往 `public/assets/tts/**` 放音频；**台词文本仍然必须写**，否则测试红。

---

## 2. 图与音缺失是合法降级态（但文案不能省）

| 资源                                  | 缺失时行为                                                     | 代码依据                                                                                                            |
| :------------------------------------ | :------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| 插图 `artUrl` / 缩略图 `thumbUrl` | `null` → 渲染「待解锁印章」，**不发请求、不产生 404** | [lib/zoo/model.ts](../lib/zoo/model.ts) 第 160–163 行；[components/zoo/art.tsx](../components/zoo/art.tsx) 第 141 行 |
| 叫声 `callUrl`                      | `null` → 无播放入口                                         | model.ts 第 164 行                                                                                                  |
| 名称语音 `nameAudioUrl`             | `null` → 无朗读按钮                                         | model.ts 第 165 行                                                                                                  |
| 童声语音 `kidAudioUrls`             | 该 tone 键不写入对象                                           | model.ts 第 166–170 行                                                                                             |

[tests/model.test.ts](../tests/model.test.ts) 第 141–146 行是**双向一致性**断言（允许缺失、要求 `hasArt === (artUrl !== null)`），因此缺图不会让测试失败。

---

## 3. 每批固定 6 步

1. **加数据**：在 [design-demos/lucky-data.js](../../design-demos/lucky-data.js) 的 `const RAW_ANIMALS = [` 数组末尾追加该批 5 条条目（字段模板见第 6 节）。
2. **重生成**：`cd web && npm run gen:data` → 刷新 [lib/zoo/data.ts](../lib/zoo/data.ts)。
3. **补拼音**：在 `lib/zoo/model.ts` 的 `ANIMAL_NAME_PINYIN` 里补该批的逐字拼音。
4. **补台词**：在 `lib/audio/kid-scripts.json` 里补该批的 `curious` / `scout` 台词。
5. **同步计数并验证**：把 `tests/model.test.ts` 第 40 行的数字改成新总数，然后 `npm run verify`。
6. **交出该批出图要求**：把本批每个物种的完整出图提示词（物种变量两行 + 母模板全文）整理成**可直接粘贴的成品文本**交给用户，并重申落盘目录与命名规则。**这一步只交要求，一个字节的图都不产。**

### 本轮不产出什么 / 必须交出什么

**不产出（文件层面，一个都不要写）**：

- ❌ 图片：不在 `web/public/assets/animals/` 放任何图
- ❌ 音频：`public/assets/sounds/`、`public/assets/tts/{name,curious,scout}/` 都不放
- ❌ 不跑 `npm run gen:tts`、`npm run check:tts`（音频链，本轮无输入）
- ❌ 不手工放 `public/assets/thumb/**`（那是 `check:thumbs` 的构建产物）
- ❌ 不改 `web/docs/asset-art-prompts.md`（逐物种描述本轮集中放在出图工单里，见第 7 节）

**必须交出（这是「要求」的一部分，不许省）**：

- ✅ 该批每个物种**可直接粘贴的完整出图提示词**（不是关键词列表，是拼好母模板的成品）
- ✅ 图片落盘目录：`web/public/assets/animals/`
- ✅ 文件命名：`<animalId>.jpg`，**全小写英文字母、无分隔符**
- ✅ 规格：1:1 方图、短边 ≥ 1024、背景 `#FBF7EC`、图内无任何文字水印

> 图片一个不产**不影响页面可用**：缺图走「待解锁印章」降级，不发请求、不 404，测试也允许缺失（依据见第 2 节）。

---

## 4. 批次总表

| 批 | 物种（5 种）                                 | 主要展区                     | 本批完成后 ANIMALS 总数 |
| :- | :------------------------------------------- | :--------------------------- | :---------------------- |
| 1  | 羚牛、雪豹、云豹、棕熊、美洲豹               | 高地（竹谷 + 虎豹岭）        | **68**            |
| 2  | 北极狐、耳廓狐、豪猪、山魈、阿拉伯狒狒       | 高地（狼谷）+ 林冠（灵长）   | **73**            |
| 3  | 黑掌蜘蛛猴、双角犀鸟、托哥巨嘴鸟、熊狸、绵羊 | 林冠 + 原野（牧场）          | **78**            |
| 4  | 迷你驴、设特兰矮马、小香猪、沙袋鼠、袋熊     | 原野（牧场 + 红土原）        | **83**            |
| 5  | 针鼹、鹤鸵、猎豹、斑鬣狗、角马               | 原野（红土原 + 草原）        | **88**            |
| 6  | 疣猪、马来貘、河狸、加州海狮、浣熊           | 原野（草原）+ 水世界（湿地） | **93**            |
| 7  | 朱鹮、白琵鹭、灰冠鹤、尼罗鳄、科莫多巨蜥     | 水世界（天鹅湖 + 两爬馆）    | **98**            |
| 8  | 绿鬣蜥、绿森蚺                               | 水世界（两爬馆）             | **100**           |

---

## 5. 逐批明细

> 每批的「可直接复制的指令」就是下次开工要对 agent 说的话，原样粘贴即可。
> 拼音列已人工审校多音字与生僻字，直接抄进 `ANIMAL_NAME_PINYIN`，不要自行改调号。

### 5.1 第 1 批 —— 高地补强（竹谷 + 虎豹岭）

```text
请帮我添加羚牛、雪豹、云豹、棕熊、美洲豹 5 种动物（第 1 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 1 批。
完成后 ANIMALS 总数应为 68。
```

| # | animalId           | 中文名 | 英文名          | 展区      | 纲     | pattern  | 拼音            |
| :- | :----------------- | :----- | :-------------- | :-------- | :----- | :------- | :-------------- |
| 1 | `takin`          | 羚牛   | Sichuan Takin   | `panda` | 哺乳纲 | `mane` | líng niú      |
| 2 | `snowleopard`    | 雪豹   | Snow Leopard    | `beast` | 哺乳纲 | `spot` | xuě bào       |
| 3 | `cloudedleopard` | 云豹   | Clouded Leopard | `beast` | 哺乳纲 | `spot` | yún bào       |
| 4 | `brownbear`      | 棕熊   | Brown Bear      | `beast` | 哺乳纲 | `mane` | zōng xióng    |
| 5 | `jaguar`         | 美洲豹 | Jaguar          | `beast` | 哺乳纲 | `spot` | měi zhōu bào |

展区增量：`panda` 3→4、`beast` 5→9。

### 5.2 第 2 批 —— 狼谷 + 灵长

```text
请帮我添加北极狐、耳廓狐、豪猪、山魈、阿拉伯狒狒 5 种动物（第 2 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 2 批。
完成后 ANIMALS 总数应为 73。
```

| #  | animalId      | 中文名     | 英文名            | 展区        | 纲     | pattern    | 拼音                 |
| :- | :------------ | :--------- | :---------------- | :---------- | :----- | :--------- | :------------------- |
| 6  | `arcticfox` | 北极狐     | Arctic Fox        | `wolf`    | 哺乳纲 | `mane`   | běi jí hú         |
| 7  | `fennecfox` | 耳廓狐     | Fennec Fox        | `wolf`    | 哺乳纲 | `paw`    | ěr kuò hú         |
| 8  | `porcupine` | 豪猪       | Crested Porcupine | `wolf`    | 哺乳纲 | `stripe` | háo zhū            |
| 9  | `mandrill`  | 山魈       | Mandrill          | `primate` | 哺乳纲 | `stripe` | shān xiāo          |
| 10 | `baboon`    | 阿拉伯狒狒 | Hamadryas Baboon  | `primate` | 哺乳纲 | `mane`   | ā lā bó fèi fèi |

展区增量：`wolf` 5→8、`primate` 7→9。

### 5.3 第 3 批 —— 林冠 + 牧场

```text
请帮我添加黑掌蜘蛛猴、双角犀鸟、托哥巨嘴鸟、熊狸、绵羊 5 种动物（第 3 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 3 批。
完成后 ANIMALS 总数应为 78。
```

| #  | animalId         | 中文名     | 英文名                     | 展区        | 纲     | pattern     | 拼音                       |
| :- | :--------------- | :--------- | :------------------------- | :---------- | :----- | :---------- | :------------------------- |
| 11 | `spidermonkey` | 黑掌蜘蛛猴 | Black-handed Spider Monkey | `primate` | 哺乳纲 | `ring`    | hēi zhǎng zhī zhū hóu |
| 12 | `hornbill`     | 双角犀鸟   | Great Hornbill             | `birds`   | 鸟纲   | `feather` | shuāng jiǎo xī niǎo    |
| 13 | `toucan`       | 托哥巨嘴鸟 | Toco Toucan                | `birds`   | 鸟纲   | `feather` | tuō gē jù zuǐ niǎo    |
| 14 | `binturong`    | 熊狸       | Binturong                  | `koala`   | 哺乳纲 | `mane`    | xióng lí                 |
| 15 | `sheep`        | 绵羊       | Sheep                      | `farm`    | 哺乳纲 | `wave`    | mián yáng                |

展区增量：`primate` 9→10、`birds` 6→8、`koala` 2→3、`farm` 8→9。

### 5.4 第 4 批 —— 牧场 + 红土原

```text
请帮我添加迷你驴、设特兰矮马、小香猪、沙袋鼠、袋熊 5 种动物（第 4 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 4 批。
完成后 ANIMALS 总数应为 83。
```

| #  | animalId    | 中文名     | 英文名           | 展区        | 纲     | pattern  | 拼音                  |
| :- | :---------- | :--------- | :--------------- | :---------- | :----- | :------- | :-------------------- |
| 16 | `donkey`  | 迷你驴     | Miniature Donkey | `farm`    | 哺乳纲 | `paw`  | mí nǐ lǘ           |
| 17 | `pony`    | 设特兰矮马 | Shetland Pony    | `farm`    | 哺乳纲 | `mane` | shè tè lán ǎi mǎ |
| 18 | `pig`     | 小香猪     | Mini Pig         | `farm`    | 哺乳纲 | `spot` | xiǎo xiāng zhū     |
| 19 | `wallaby` | 沙袋鼠     | Wallaby          | `austral` | 哺乳纲 | `paw`  | shā dài shǔ        |
| 20 | `wombat`  | 袋熊       | Common Wombat    | `austral` | 哺乳纲 | `paw`  | dài xióng           |

展区增量：`farm` 9→12、`austral` 3→5。

### 5.5 第 5 批 —— 红土原 + 草原

```text
请帮我添加针鼹、鹤鸵、猎豹、斑鬣狗、角马 5 种动物（第 5 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 5 批。
完成后 ANIMALS 总数应为 88。
```

| #  | animalId       | 中文名 | 英文名               | 展区        | 纲     | pattern     | 拼音           |
| :- | :------------- | :----- | :------------------- | :---------- | :----- | :---------- | :------------- |
| 21 | `echidna`    | 针鼹   | Short-beaked Echidna | `austral` | 哺乳纲 | `stripe`  | zhēn yǎn     |
| 22 | `cassowary`  | 鹤鸵   | Southern Cassowary   | `austral` | 鸟纲   | `feather` | hè tuó       |
| 23 | `cheetah`    | 猎豹   | Cheetah              | `savanna` | 哺乳纲 | `spot`    | liè bào      |
| 24 | `hyena`      | 斑鬣狗 | Spotted Hyena        | `savanna` | 哺乳纲 | `spot`    | bān liè gǒu |
| 25 | `wildebeest` | 角马   | Blue Wildebeest      | `savanna` | 哺乳纲 | `stripe`  | jiǎo mǎ      |

展区增量：`austral` 5→7、`savanna` 9→12。

### 5.6 第 6 批 —— 草原 + 湿地

```text
请帮我添加疣猪、马来貘、河狸、加州海狮、浣熊 5 种动物（第 6 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 6 批。
完成后 ANIMALS 总数应为 93。
```

| #  | animalId    | 中文名   | 英文名              | 展区        | 纲     | pattern    | 拼音                 |
| :- | :---------- | :------- | :------------------ | :---------- | :----- | :--------- | :------------------- |
| 26 | `warthog` | 疣猪     | Warthog             | `savanna` | 哺乳纲 | `stripe` | yóu zhū            |
| 27 | `tapir`   | 马来貘   | Malayan Tapir       | `wetland` | 哺乳纲 | `spot`   | mǎ lái mò         |
| 28 | `beaver`  | 河狸     | Eurasian Beaver     | `wetland` | 哺乳纲 | `wave`   | hé lí              |
| 29 | `sealion` | 加州海狮 | California Sea Lion | `wetland` | 哺乳纲 | `wave`   | jiā zhōu hǎi shī |
| 30 | `raccoon` | 浣熊     | Raccoon             | `wetland` | 哺乳纲 | `ring`   | huàn xióng         |

展区增量：`savanna` 12→13、`wetland` 5→9。

### 5.7 第 7 批 —— 天鹅湖 + 两爬馆

```text
请帮我添加朱鹮、白琵鹭、灰冠鹤、尼罗鳄、科莫多巨蜥 5 种动物（第 7 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 5 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 7 批。
完成后 ANIMALS 总数应为 98。
```

| #  | animalId             | 中文名     | 英文名             | 展区        | 纲     | pattern     | 拼音                 |
| :- | :------------------- | :--------- | :----------------- | :---------- | :----- | :---------- | :------------------- |
| 31 | `crestedibis`      | 朱鹮       | Crested Ibis       | `lake`    | 鸟纲   | `feather` | zhū huán           |
| 32 | `spoonbill`        | 白琵鹭     | Eurasian Spoonbill | `lake`    | 鸟纲   | `feather` | bái pí lù         |
| 33 | `greycrownedcrane` | 灰冠鹤     | Grey Crowned Crane | `lake`    | 鸟纲   | `feather` | huī guān hè       |
| 34 | `nilecrocodile`    | 尼罗鳄     | Nile Crocodile     | `reptile` | 爬行纲 | `scale`   | ní luó è          |
| 35 | `komododragon`     | 科莫多巨蜥 | Komodo Dragon      | `reptile` | 爬行纲 | `scale`   | kē mò duō jù xī |

展区增量：`lake` 4→7、`reptile` 6→8。

### 5.8 第 8 批 —— 两爬收尾

```text
请帮我添加绿鬣蜥、绿森蚺 2 种动物（第 8 批），只添加功能入口及文案，图片和声音都不生成；
同时把这 2 种动物的出图要求交给我（我自己去别处手动生成图片），并约定好图片放哪个目录、文件怎么命名。
执行口径按 web/docs/animal-expansion-100.md 第 3 节的 6 步走；本批出图要求见 web/docs/animal-art-requests-batch-37.md 第 8 批。
完成后 ANIMALS 总数应为 100。
```

| #  | animalId     | 中文名 | 英文名         | 展区        | 纲     | pattern   | 拼音          |
| :- | :----------- | :----- | :------------- | :---------- | :----- | :-------- | :------------ |
| 36 | `iguana`   | 绿鬣蜥 | Green Iguana   | `reptile` | 爬行纲 | `scale` | lǜ liè xī  |
| 37 | `anaconda` | 绿森蚺 | Green Anaconda | `reptile` | 爬行纲 | `scale` | lǜ sēn rán |

展区增量：`reptile` 8→10。

---

## 6. 数据条目字段模板

`RAW_ANIMALS` 一条的完整字段（以现有 `panda` 为例，**顺序与引号风格照抄**）：

```js
{ id: 'takin', name: '羚牛', en: 'Sichuan Takin', zone: 'panda', cls: '哺乳纲', order: '偶蹄目', family: '牛科',
  habitat: '亚洲高山岩壁', status: '国家一级', dietType: '草食', food: '树叶、青草、竹叶', active: '晨昏',
  heightCm: 170, sizeLabel: '体长约 1.7 米',
  pattern: 'mane', palette: ['#B8862F', '#2E2B26', '#6F8245'], traits: ['金毛披风', '爱爬岩壁', '群居'],
  tag: '六不像金毛', intro: '一身金黄色长毛，脸像牛、角像羚、背像熊，站在岩壁上远看像挂了件披风。',
  fact: '它爬陡坡时前腿比后腿更发达，走在几乎垂直的岩壁上也不打滑！',
  luckyTip: '猜猜它为什么被叫作「六不像」？点开卡片看看它到底像哪六种动物！' },
```

### 枚举约束（填错直接 typecheck 失败）

| 字段         | 允许值                                                                                                     |
| :----------- | :--------------------------------------------------------------------------------------------------------- |
| `cls`      | `哺乳纲` `鸟纲` `爬行纲` `两栖纲`                                                                  |
| `dietType` | `草食` `肉食` `杂食`                                                                                 |
| `active`   | `昼行` `夜行` `晨昏`                                                                                 |
| `pattern`  | `bamboo` `stripe` `spot` `feather` `wave` `scale` `mane` `ring` `paw` `leaf` `zebra` |
| `status`   | `自然常见` `国家一级` `国家二级` `易危保护` `珍稀濒危` `珍稀保护`                              |
| `palette`  | 必须正好 **3** 个色值                                                                                |
| `heightCm` | 代表体长/身高（cm），用于和 6 岁小朋友（约 115cm）比长短，**不要填体重**                             |

### 文案口径

- 全部儿童向、口语、一眼能懂；`intro` 一到两句说它长什么样，`fact` 给一个真能让孩子「哇」的冷知识，`luckyTip` 用提问收尾引导点开卡片。
- 严禁写生僻学术词（「偶蹄目反刍亚目」这类只许出现在 `order` / `family` 字段）。

---

## 7. 全部完成后

1. `ANIMALS` 应为 **100**，12 展区分布：`panda` 4 · `beast` 9 · `wolf` 8 · `birds` 8 · `koala` 3 · `primate` 10 · `farm` 12 · `austral` 7 · `savanna` 13 · `wetland` 9 · `lake` 7 · `reptile` 10。
2. 此阶段 100 种里 **37 种没有插图**，卡片显示「待解锁印章」属预期。
3. 补图时按 [animal-art-requests-batch-37.md](./animal-art-requests-batch-37.md) 出图 → 落 `web/public/assets/animals/<animalId>.jpg` → `cd web && npm run integrate:assets`。
4. 想再补声音，走 [tts-name-audio-spec.md](./tts-name-audio-spec.md)（名称轨）与 [external-tts-gen-guide.md](./external-tts-gen-guide.md)（童声轨），童声台词已在第 4 步写好，直接拿去合成即可。

---

## 8. 已知坑

- **id 命名**：全小写英文字母直接拼接，不带 `_` / `-`（现册 63 个无一例外）。虽然 `normalizeAssetKey` 兼容分隔符，但插图文件名要跟 id 对齐，别自找麻烦。
- **`en` 用通用英文俗名**，不写拉丁学名。
- **`order` / `family` 照抄「XX目 / XX科」**，与现册风格一致。
- **不要顺手改 `web/docs/asset-art-prompts.md`**：本轮 37 种的逐物种描述放在独立的配图工单里，避免同一份描述被两处维护。
- **`web/README.md` 是唯一真源**，若在 README 的物种数/marketing 文案里写了「63 种」，改完要 `npm run sync:readme` 并 `npm run check:readme`。
- **别手工改 `lib/zoo/data.ts`**：它由 `npm run gen:data` 从 `design-demos/lucky-data.js` 生成，手改会被下次生成覆盖。
