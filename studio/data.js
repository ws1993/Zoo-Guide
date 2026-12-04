/* =========================================================
   动物星球 · 数据层（studio 三套原型共用）
   ---------------------------------------------------------
   地图基底：南京红山森林动物园（有大红山、小红山两座山丘，
             南边贴着玄武湖，园区沿山势层层向上）
   动物集合：红山森林动物园 + 上海动物园 + 苏州上方山森林动物世界
   缺失物种按同类生态位补充，标注 source 字段

   与旧 4 套原型的区别：
   ① 分区从「网格十宫格」改为「沿山势的 12 个生态区 + 3 条真实步道」
   ② 每只动物带 look{} 形态参数，由 mascot.js 生成 SVG 形象（不用 emoji）
   ③ 分类含 纲 / 目 / 科 三级，图鉴可按任一维聚合
   ========================================================= */
(function (root) {
  'use strict';

  /* ============================================================
     一、园区地理
     红山园区是「两山夹一谷」：西南小红山、东北大红山，
     中间一道谷地作为主轴步道，湖在南侧边缘。
     坐标系统一用 1000 × 760 的逻辑画布，三套原型各自变换。
     ============================================================ */
  const PARK = {
    /* 南缘水面：天鹅湖就在这片水上（湖本身即展区） */
    lake: [
      [452, 760], [470, 700], [508, 646], [560, 616], [620, 610],
      [676, 632], [702, 676], [706, 722], [700, 760]
    ],
    w: 1000, h: 760,
    name: '红山森林动物园',
    city: '南京',
    hills: [
      /* 大红山：东北主峰 */
      { id: 'big', name: '大红山', cx: 660, cy: 226, rx: 300, ry: 198, peak: 1 },
      /* 小红山：西南次峰 */
      { id: 'small', name: '小红山', cx: 252, cy: 300, rx: 196, ry: 156, peak: 0.82 }
    ],
    /* 等高线用同心椭圆近似，每座山 4 圈 */
    contourRings: 4,
    /* 谷地主轴步道：西门 → 谷底 → 东门（唯一横贯全园的路） */
    trailMain: [
      [44, 566], [140, 572], [250, 560], [360, 552], [470, 556],
      [580, 562], [690, 558], [800, 566], [900, 560], [956, 562]
    ],
    /* 上小红山的支路：从谷底缺口往上，尽头是观景台 */
    spurSmall: [[250, 560], [242, 480], [234, 398], [246, 336]],
    /* 上大红山的支路：走草原与灵长之间的那条缝 */
    spurBig: [[470, 556], [462, 478], [458, 404], [466, 338], [484, 288]],
    /* 索道：从谷底升到大红山山顶，跨过草原上空 */
    cable: [[556, 566], [600, 400], [642, 268]],
    /* 每条上山支路：由 _gen-trails.mjs 从主步道贪心生长并校验，不穿过任何展区 */
    /* 上山支路：由 _gen-trails.mjs 从主步道贪心生长并校验，不穿、不贴任何展区 */
    /* 上山支路：由 _gen-trails.mjs 从主步道贪心生长并校验，不穿、不贴任何展区 */
    spurs: [
      { id: 'austral', from: [338.7, 553.5], mid: [368.5, 534.4], to: [336.2, 519.8] },
      { id: 'lake', from: [580, 562], mid: [547.5, 576.5], to: [579.5, 592] },
      { id: 'primate', from: [880.5, 561.2], mid: [915.9, 538.3], to: [878, 519.8] },
      { id: 'savanna', from: [665.9, 558.9], mid: [707.4, 533.9], to: [664.2, 511.9] },
      { id: 'wetland', from: [368.5, 534.4], mid: [441.6, 456.1], to: [384.4, 365.6] },
      { id: 'koala', from: [384.4, 365.6], mid: [469, 358.3], to: [476.4, 273.6] },
      { id: 'panda', from: [476.4, 273.6], mid: [446.6, 221.5], to: [393.8, 193] },
      { id: 'birds', from: [393.8, 193], mid: [297.2, 237.9], to: [232.4, 153.4] },
      { id: 'farm', from: [260.1, 189.5], mid: [248.5, 257.8], to: [179.5, 251.3] },
      { id: 'beast', from: [441.6, 456.1], mid: [550.4, 347.3], to: [625.8, 213.1] },
      { id: 'wolf', from: [625.8, 213.1], mid: [705.6, 284.4], to: [792.1, 221.4] }
    ],
    gate: { west: [44, 566], east: [956, 562], south: [508, 598] },
    landmarks: [
      { id: 'gate-w', x: 46, y: 566, icon: 'gate', name: '西门' },
      { id: 'gate-e', x: 954, y: 562, icon: 'gate', name: '东门' },
      { id: 'gate-s', x: 508, y: 600, icon: 'gate', name: '南门' },
      { id: 'cable', x: 556, y: 566, icon: 'cable', name: '索道站' },
      { id: 'cafe', x: 300, y: 596, icon: 'cafe', name: '山谷食堂' },
      { id: 'shop', x: 880, y: 604, icon: 'shop', name: '纪念品屋' },
      { id: 'wcp', x: 180, y: 604, icon: 'wc', name: '洗手间' },
      { id: 'wcp2', x: 800, y: 600, icon: 'wc', name: '洗手间' },
      { id: 'care', x: 620, y: 600, icon: 'care', name: '救助站' }
    ]
  };

  /* ============================================================
     二、12 个生态区
     elev  = 海拔感（0 山脚 → 2 山顶），控制原型里的层叠关系
     hue   = 主色（HSL 基色，各原型自行取明度）
     ============================================================ */
  const ZONES = [
    {
      id: 'panda', name: '大熊猫苑', icon: 'panda', zoneNo: 1,
      elev: 1, hue: 96, cx: 325, cy: 126, r: 86,
      weather: '晨雾', sound: '竹叶沙沙',
      slogan: '咔嚓咔嚓，一天吃掉三十斤竹子',
      desc: '半山腰一片会沙沙响的竹林，藏着黑白色的大团子和它们火红的小邻居。',
      tip: '上午九点前后最有精神，能看到它们啃竹子',
      story: '竹林是顺着山坡种的，从下往上走，越走越凉快。大熊猫的院子在最里面，安静，还有小水池泡澡。'
    },
    {
      id: 'beast', name: '虎豹山脊', icon: 'tiger', zoneNo: 2,
      elev: 2, hue: 28, cx: 691, cy: 127, r: 98,
      weather: '山风', sound: '低沉的呼噜',
      slogan: '沿着山顶岩壁走，别太大声',
      desc: '大红山最高的那道山脊，岩石层层叠叠，大猫们在高处晒太阳、往下看。',
      tip: '参观道在岩壁下方，抬头看才是正确姿势',
      story: '山脊的岩壁是给大猫练爬的地方。老虎爱走山脊线，豹子更喜欢横着从这块石头跳到那块。'
    },
    {
      id: 'wolf', name: '狼谷荒野', icon: 'wolf', zoneNo: 3,
      elev: 1, hue: 200, cx: 884, cy: 226, r: 82,
      weather: '薄雾', sound: '远远的一声长嚎',
      slogan: '草丛里有哨兵，走路轻一点',
      desc: '山坡东侧的荒草坡和土洞，犬科和鼬科的朋友在这里安家。',
      tip: '傍晚最容易听到狼嚎，那是它们在报位置',
      story: '草坡故意留得乱，土洞是自己挖的。狼群每天傍晚沿着一道固定的路线巡逻，那叫「巡边」。'
    },
    {
      id: 'primate', name: '灵长树冠', icon: 'monkey', zoneNo: 4,
      elev: 1, hue: 268, cx: 872, cy: 420, r: 90,
      weather: '树影', sound: '树枝摇晃的窸窣',
      slogan: '抬头，头顶有好多双眼睛在看你',
      desc: '一片高架在树冠层的木栈道，猴子、猩猩、长臂猿就在你的视线高度荡来荡去。',
      tip: '栈道是环形的，走得慢一点才能看到树顶的动静',
      story: '树冠栈道架在离地八米的位置。站上去，你就和长臂猿一样高了——所以才看得见它们怎么荡。'
    },
    {
      id: 'koala', name: '考拉馆', icon: 'koala', zoneNo: 5,
      elev: 1, hue: 172, cx: 533, cy: 217, r: 70,
      weather: '恒温', sound: '几乎听不见',
      slogan: '一天睡二十小时，剩下的时间在发呆',
      desc: '恒温玻璃屋，屋里一片桉树林。考拉抱着树干，几乎一动不动。',
      tip: '它们最活跃的时段很短，看到它在动算运气好',
      story: '考拉只吃桉树叶。桉树叶营养少，所以它必须睡很久很省力气——睡觉也是它工作的一部分。'
    },
    {
      id: 'austral', name: '澳洲原野', icon: 'kangaroo', zoneNo: 6,
      elev: 0, hue: 40, cx: 330, cy: 434, r: 76,
      weather: '干热', sound: '尾巴拍地的咚咚',
      slogan: '蹦、蹦、蹦，尾巴是平衡杆',
      desc: '红土地和稀疏的桉树，袋鼠一蹦一蹦，鸸鹋迈着大步走来走去。',
      tip: '袋鼠不喜欢被追着跑，站着看就好',
      story: '袋鼠不会向后走，所以它总是朝前蹦。尾巴很粗，蹲下时正好当第三条腿。'
    },
    {
      id: 'savanna', name: '非洲草原', icon: 'giraffe', zoneNo: 7,
      elev: 0, hue: 34, cx: 660, cy: 396, r: 106,
      weather: '日晒', sound: '草叶摩擦',
      slogan: '最高的脖子、最大的鼻子、最厚的皮',
      desc: '园区中间最大的一片开阔草地，长颈鹿、大象、斑马、犀牛在这里一起晒太阳。',
      tip: '这片区最大，走完要留出半个多小时',
      story: '草原区是园里唯一「看得见天边」的地方。因为它太平了，所以能看见很远——动物们也安心。'
    },
    {
      id: 'reptile', name: '两爬秘境', icon: 'crocodile', zoneNo: 8,
      elev: 1, hue: 140, cx: 873, cy: 658, r: 78,
      weather: '湿热', sound: '水滴滴落',
      slogan: '屋里很暖，也很安静',
      desc: '一座温热潮湿的玻璃馆，水边趴着鳄鱼，树上盘着蟒蛇，沙里埋着龟。',
      tip: '馆内温度比外面高，进去先脱外套',
      story: '两爬馆要维持「热带下午」的感觉：暖、湿、光线斜着进来。它们靠环境温度调节体温。'
    },
    {
      id: 'birds', name: '鸟语林', icon: 'parrot', zoneNo: 9,
      elev: 1, hue: 320, cx: 145, cy: 132, r: 80,
      weather: '有风', sound: '此起彼伏的鸣叫',
      slogan: '整片林子被一张大网罩着',
      desc: '一张巨大的网罩住半片山坡，彩色的鸟从头顶、从身边飞过。',
      tip: '进网门要轻，别把鸟惊得撞网',
      story: '鸟语林的门是双道的：进一道、关一道，再开下一道。这样鸟不会跟着人飞出去。'
    },
    {
      id: 'lake', name: '天鹅湖', icon: 'swan', zoneNo: 10,
      elev: 0, hue: 196, cx: 578, cy: 686, r: 84,
      weather: '水面反光', sound: '翅膀拍水',
      slogan: '沿着岸边慢慢走，别急着拍照',
      desc: '园区南缘的一片水面，水禽在湖心慢慢游，岸上有一条贴着水面的木栈道。',
      tip: '别投喂面包，会把水弄脏',
      story: '湖是园区的边界，水从北边山上来。水鸟挑这里住，是因为水浅、有草、人走不到中间。'
    },
    {
      id: 'farm', name: '萌宠牧场', icon: 'alpaca', zoneNo: 11,
      elev: 0, hue: 8, cx: 116, cy: 300, r: 70,
      weather: '暖', sound: '嚼草的咔嚓声',
      slogan: '这里可以靠得很近',
      desc: '山脚一片软软的草坡，羊驼、小鹿、兔子在这里吃草，最喜欢有人来看。',
      tip: '可以近距离观察，但别把手伸进栏杆',
      story: '牧场选在山脚，因为这里地面平、有草、离西门近——小朋友走累了刚好到。'
    },
    {
      id: 'wetland', name: '湿地水岸', icon: 'otter', zoneNo: 12,
      elev: 0, hue: 168, cx: 392, cy: 284, r: 72,
      weather: '凉', sound: '流水和噗通一声',
      slogan: '水里有影子一闪而过',
      desc: '谷底的一条溪流和小水塘，水獭在里面翻跟头，岸边石头上晒着海豹。',
      tip: '水面反光强，用眼睛找水波更容易',
      story: '溪水从山上引下来，先过湿地、再进湖。水獭最喜欢水流拐弯的地方，因为鱼会在那里停一下。'
    }
  ];

  /* ============================================================
     三、动物
     look{} 交给 mascot.js：
       head   头型 round | wide | tall | egg | wedge | flat
       ears   耳型 round | point | tuft | long | floppy | tiny | horn | antler | crest | frill | none
       muzzle 口鼻 short | snout | beak-hook | beak-flat | trunk | wide | pig | none
       eyes   眼型 dot | big | sleep | side
       pat    花纹 none | panda | stripe | spot | ring | blaze | mask | scale | band
       tail   尾型 bushy | thin | long | curl | paddle | tuft | fan | none
       extra  附加 mane | neck | shell | wing | fin | pouch | tusk | plume | crest2 | none
       c      配色 { body, belly, dark, accent }
     ============================================================ */
  function A(o) { return o; }

  const ANIMALS = [
    /* ---------- 1 大熊猫苑 ---------- */
    A({ id: 'panda', name: '大熊猫', en: 'Giant Panda', zone: 'panda',
      cls: '哺乳纲', order: '食肉目', family: '熊科', source: '红山',
      food: '竹子、竹笋', tag: '国宝团子',
      intro: '圆滚滚的黑白团子，一天里大半时间都在咔嚓咔嚓啃竹子。',
      fact: '它前爪上有一根「伪拇指」，能像大拇指一样稳稳捏住竹子。',
      look: { head: 'round', ears: 'round', muzzle: 'short', eyes: 'dot', pat: 'panda',
              tail: 'tiny', extra: 'none', c: { body: '#fdfdfb', belly: '#ffffff', dark: '#2e2a26', accent: '#f3b7bd' } } }),

    A({ id: 'redpanda', name: '小熊猫', en: 'Red Panda', zone: 'panda',
      cls: '哺乳纲', order: '食肉目', family: '小熊猫科', source: '红山',
      food: '竹叶、苹果', tag: '九节尾巴',
      intro: '披着红棕色外套，尾巴毛茸茸像一把大刷子，走路一摇一摆。',
      fact: '天冷时它把大尾巴卷起来当围巾，正好盖住自己的脸。',
      look: { head: 'round', ears: 'point', muzzle: 'short', eyes: 'dot', pat: 'mask',
              tail: 'bushy', extra: 'none', c: { body: '#c85b28', belly: '#f3e0c8', dark: '#3a2418', accent: '#ffffff' } } }),

    A({ id: 'goldenpheasant', name: '红腹锦鸡', en: 'Golden Pheasant', zone: 'panda',
      cls: '鸟纲', order: '鸡形目', family: '雉科', source: '上海',
      food: '种子、小虫', tag: '金色小凤凰',
      intro: '穿金红色礼服的鸟先生，在竹林里一闪一闪地跑来跑去。',
      fact: '传说里的「凤凰」，很可能就是照着它的样子画出来的。',
      look: { head: 'round', ears: 'crest', muzzle: 'beak-flat', eyes: 'dot', pat: 'blaze',
              tail: 'fan', extra: 'none', c: { body: '#d9452c', belly: '#f7c744', dark: '#2f2a24', accent: '#f2e3b0' } } }),

    /* ---------- 2 虎豹山脊 ---------- */
    A({ id: 'tiger', name: '东北虎', en: 'Siberian Tiger', zone: 'beast',
      cls: '哺乳纲', order: '食肉目', family: '猫科', source: '红山',
      food: '鲜肉', tag: '森林之王',
      intro: '最大个的老虎，橘色外套配黑条纹，走起路来一点声音都没有。',
      fact: '每只老虎的条纹都不一样，就像我们每个人的指纹。',
      look: { head: 'wide', ears: 'round', muzzle: 'wide', eyes: 'dot', pat: 'stripe',
              tail: 'long', extra: 'none', c: { body: '#e8853c', belly: '#fbf3e6', dark: '#2b2320', accent: '#ffffff' } } }),

    A({ id: 'southtiger', name: '华南虎', en: 'South China Tiger', zone: 'beast',
      cls: '哺乳纲', order: '食肉目', family: '猫科', source: '苏州',
      food: '野猪肉', tag: '珍稀大猫',
      intro: '中国特有的老虎，苏州上方山有一座专门照顾它们的家。',
      fact: '它是全世界最稀少的老虎，野外已经很多年没有见过了。',
      look: { head: 'wide', ears: 'round', muzzle: 'wide', eyes: 'dot', pat: 'stripe',
              tail: 'long', extra: 'none', c: { body: '#d97a2e', belly: '#f8efdf', dark: '#33291f', accent: '#ffffff' } } }),

    A({ id: 'leopard', name: '金钱豹', en: 'Leopard', zone: 'beast',
      cls: '哺乳纲', order: '食肉目', family: '猫科', source: '红山',
      food: '羚羊肉', tag: '爬树高手',
      intro: '身上的圆斑像一枚枚小铜钱，轻手轻脚，最爱爬到高处的树上。',
      fact: '豹会把食物拖到高高的树枝上，免得被别的动物抢走。',
      look: { head: 'round', ears: 'round', muzzle: 'short', eyes: 'dot', pat: 'spot',
              tail: 'long', extra: 'none', c: { body: '#e0b25a', belly: '#fbf1dc', dark: '#2e2519', accent: '#ffffff' } } }),

    A({ id: 'lynx', name: '猞猁', en: 'Eurasian Lynx', zone: 'beast',
      cls: '哺乳纲', order: '食肉目', family: '猫科', source: '上海',
      food: '野兔', tag: '耳尖小天线',
      intro: '耳朵尖上竖着两撮黑毛，像小天线；脚掌又大又毛，像穿了雪地靴。',
      fact: '它跳起来能抓到飞在半空中的鸟。',
      look: { head: 'round', ears: 'tuft', muzzle: 'short', eyes: 'dot', pat: 'spot',
              tail: 'tiny', extra: 'mane', c: { body: '#c9ab86', belly: '#f2e7d6', dark: '#2e2822', accent: '#ffffff' } } }),

    A({ id: 'blackbear', name: '亚洲黑熊', en: 'Asiatic Black Bear', zone: 'beast',
      cls: '哺乳纲', order: '食肉目', family: '熊科', source: '红山',
      food: '浆果、蜂蜜', tag: '胸口一弯月亮',
      intro: '胸前有一道浅浅的白色月牙，看着笨重，爬起树来灵活得吓人。',
      fact: '胸口那道白毛像挂了一弯月亮，所以有人叫它「月熊」。',
      look: { head: 'round', ears: 'round', muzzle: 'short', eyes: 'dot', pat: 'blaze',
              tail: 'tiny', extra: 'none', c: { body: '#2f2b28', belly: '#4a443e', dark: '#14110f', accent: '#f7f2e6' } } }),

    /* ---------- 3 狼谷荒野 ---------- */
    A({ id: 'wolf', name: '灰狼', en: 'Grey Wolf', zone: 'wolf',
      cls: '哺乳纲', order: '食肉目', family: '犬科', source: '红山',
      food: '鲜肉', tag: '团队队长',
      intro: '一群狼一起行动，靠长长的嚎叫互相报告位置。',
      fact: '狼群里大家分工合作，像一支配合很好的小球队。',
      look: { head: 'wide', ears: 'point', muzzle: 'snout', eyes: 'dot', pat: 'none',
              tail: 'bushy', extra: 'none', c: { body: '#8d8f92', belly: '#e8e6e1', dark: '#2c2d2f', accent: '#ffffff' } } }),

    A({ id: 'fox', name: '赤狐', en: 'Red Fox', zone: 'wolf',
      cls: '哺乳纲', order: '食肉目', family: '犬科', source: '上海',
      food: '老鼠、果子', tag: '雪地猎手',
      intro: '火红色的尾巴蓬蓬松松，聪明又机灵，最会玩捉迷藏。',
      fact: '它能听见雪地下面老鼠的动静，然后一头扎进去抓个正着。',
      look: { head: 'round', ears: 'point', muzzle: 'snout', eyes: 'dot', pat: 'none',
              tail: 'bushy', extra: 'none', c: { body: '#e0722c', belly: '#fdf6ea', dark: '#2f221a', accent: '#ffffff' } } }),

    A({ id: 'raccoondog', name: '貉', en: 'Raccoon Dog', zone: 'wolf',
      cls: '哺乳纲', order: '食肉目', family: '犬科', source: '红山',
      food: '鱼虾、果子', tag: '圆脸隐士',
      intro: '眼睛周围像戴了小眼罩，脸圆圆的，秋天会吃得胖乎乎。',
      fact: '它是犬科里少数会爬树的，冬天还会缩成一团睡很久。',
      look: { head: 'round', ears: 'tiny', muzzle: 'pig', eyes: 'dot', pat: 'mask',
              tail: 'bushy', extra: 'none', c: { body: '#7d6a52', belly: '#e5dbcb', dark: '#231c15', accent: '#ffffff' } } }),

    A({ id: 'dhole', name: '豺', en: 'Dhole', zone: 'wolf',
      cls: '哺乳纲', order: '食肉目', family: '犬科', source: '上海',
      food: '鲜肉', tag: '荒野小分队',
      intro: '耳朵圆圆、毛色金红，喜欢和同伴一起在林子里小步快跑。',
      fact: '豺会互相「吱吱」打招呼，声音像小鸟叫。',
      look: { head: 'round', ears: 'round', muzzle: 'snout', eyes: 'dot', pat: 'none',
              tail: 'bushy', extra: 'none', c: { body: '#c1502a', belly: '#f5e2cd', dark: '#2c1d17', accent: '#ffffff' } } }),

    A({ id: 'badger', name: '狗獾', en: 'Eurasian Badger', zone: 'wolf',
      cls: '哺乳纲', order: '食肉目', family: '鼬科', source: '红山',
      food: '蚯蚓、果子', tag: '挖洞专家',
      intro: '脸上黑白两道花纹，前爪特别有力，一晚上能挖出长长的地道。',
      fact: '它的家有好多房间，还会铺干草当小床。',
      look: { head: 'wide', ears: 'tiny', muzzle: 'snout', eyes: 'dot', pat: 'stripe',
              tail: 'tuft', extra: 'none', c: { body: '#7c7a76', belly: '#3a3835', dark: '#1c1b19', accent: '#fdfbf5' } } }),

    /* ---------- 4 灵长树冠 ---------- */
    A({ id: 'goldenmonkey', name: '川金丝猴', en: 'Golden Snub-nosed Monkey', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '猴科', source: '上海',
      food: '树叶、嫩芽', tag: '金色小精灵',
      intro: '蓝蓝的脸、金色的毛，在树梢间跳来跳去像一道小闪电。',
      fact: '它们住在很冷的高山上，一群能有一百多只，互相帮忙找吃的。',
      look: { head: 'round', ears: 'round', muzzle: 'short', eyes: 'dot', pat: 'none',
              tail: 'long', extra: 'mane', c: { body: '#e6a52e', belly: '#f6dea0', dark: '#2d2a24', accent: '#8fc0e8' } } }),

    A({ id: 'macaque', name: '猕猴', en: 'Macaque', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '猴科', source: '红山',
      food: '水果、种子', tag: '模仿大师',
      intro: '最常见的小猴子，会剥香蕉、会做鬼脸，还会学你的动作。',
      fact: '猴群里互相梳理毛发，是它们说「我们是好朋友」的方式。',
      look: { head: 'round', ears: 'round', muzzle: 'short', eyes: 'dot', pat: 'none',
              tail: 'long', extra: 'none', c: { body: '#a9764a', belly: '#e3c8a8', dark: '#2a2018', accent: '#f2b9b0' } } }),

    A({ id: 'chimp', name: '黑猩猩', en: 'Chimpanzee', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '人科', source: '红山',
      food: '水果、坚果', tag: '聪明大哥哥',
      intro: '会用手势交流，还会拿小树枝「钓」白蚁吃，特别聪明。',
      fact: '黑猩猩会用石头砸开坚果，是会用工具的动物之一。',
      look: { head: 'round', ears: 'round', muzzle: 'wide', eyes: 'big', pat: 'none',
              tail: 'none', extra: 'none', c: { body: '#3a3129', belly: '#6a5a48', dark: '#171310', accent: '#e8c9a8' } } }),

    A({ id: 'orangutan', name: '红毛猩猩', en: 'Orangutan', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '人科', source: '上海',
      food: '水果、树叶', tag: '森林园丁',
      intro: '一身红棕长毛，手臂长长的，慢悠悠地在树上荡来荡去。',
      fact: '它每晚会折树枝搭一张新床，还会用大叶子当雨伞。',
      look: { head: 'round', ears: 'tiny', muzzle: 'wide', eyes: 'big', pat: 'none',
              tail: 'none', extra: 'mane', c: { body: '#b3562a', belly: '#d98252', dark: '#2a1a12', accent: '#e8c9a8' } } }),

    A({ id: 'gibbon', name: '长臂猿', en: 'Gibbon', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '长臂猿科', source: '红山',
      food: '嫩叶、果子', tag: '树梢歌唱家',
      intro: '胳膊比腿长得多，一荡就能飞过好几棵树，早上会唱响亮的歌。',
      fact: '长臂猿一家会一起合唱，声音能传遍整片树林。',
      look: { head: 'round', ears: 'tiny', muzzle: 'short', eyes: 'big', pat: 'none',
              tail: 'none', extra: 'neck', c: { body: '#2b2a2e', belly: '#4a4850', dark: '#131215', accent: '#f2d98a' } } }),

    A({ id: 'lemur', name: '环尾狐猴', en: 'Ring-tailed Lemur', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '狐猴科', source: '上海',
      food: '水果、花', tag: '条纹尾巴',
      intro: '黑白环纹的大尾巴竖得高高的，一双琥珀色大眼睛亮晶晶。',
      fact: '它把尾巴举起来当小旗子，让伙伴在草丛里认出自己。',
      look: { head: 'round', ears: 'round', muzzle: 'snout', eyes: 'big', pat: 'ring',
              tail: 'curl', extra: 'none', c: { body: '#9b978f', belly: '#f4f1e8', dark: '#1f1e1c', accent: '#f2c14a' } } }),

    A({ id: 'squirrelmonkey', name: '松鼠猴', en: 'Squirrel Monkey', zone: 'primate',
      cls: '哺乳纲', order: '灵长目', family: '卷尾猴科', source: '上海',
      food: '小虫、果子', tag: '迷你小不点',
      intro: '巴掌大的小猴子，尾巴长长的，成群在枝头窜来窜去。',
      fact: '它们有几十种不同的叫声，像在说悄悄话。',
      look: { head: 'round', ears: 'round', muzzle: 'short', eyes: 'big', pat: 'blaze',
              tail: 'curl', extra: 'none', c: { body: '#d8a13c', belly: '#f7f2e2', dark: '#2b2a24', accent: '#ffffff' } } }),

    /* ---------- 5 考拉馆 ---------- */
    A({ id: 'koala', name: '考拉', en: 'Koala', zone: 'koala',
      cls: '哺乳纲', order: '双门齿目', family: '树袋熊科', source: '红山',
      food: '桉树叶', tag: '抱树睡神',
      intro: '圆耳朵、黑鼻头，整天抱着桉树枝睡觉，一天能睡二十小时。',
      fact: '它只吃桉树叶，这种叶子别的小动物吃了会肚子疼，它却没事。',
      look: { head: 'round', ears: 'floppy', muzzle: 'pig', eyes: 'dot', pat: 'none',
              tail: 'none', extra: 'none', c: { body: '#9aa0a2', belly: '#f2f4f3', dark: '#1e2123', accent: '#ffffff' } } }),

    A({ id: 'sloth', name: '二趾树懒', en: 'Two-toed Sloth', zone: 'koala',
      cls: '哺乳纲', order: '披毛目', family: '树懒科', source: '补充',
      food: '树叶、嫩芽', tag: '倒挂慢慢来',
      intro: '一辈子大部分时间倒挂在树枝上，动一下要花好一会儿。',
      fact: '它一周才下树一次，毛上还会长绿色的藻，看起来像一团苔藓。',
      look: { head: 'round', ears: 'tiny', muzzle: 'short', eyes: 'sleep', pat: 'mask',
              tail: 'tiny', extra: 'none', c: { body: '#8b7a5f', belly: '#c9bda4', dark: '#2a241c', accent: '#ffffff' } } }),

    /* ---------- 6 澳洲原野 ---------- */
    A({ id: 'kangaroo', name: '红大袋鼠', en: 'Red Kangaroo', zone: 'austral',
      cls: '哺乳纲', order: '双门齿目', family: '袋鼠科', source: '红山',
      food: '青草、树叶', tag: '跳跳冠军',
      intro: '后腿强壮、尾巴当平衡杆，一蹦能跳出好远好远。',
      fact: '袋鼠妈妈的口袋里装着小宝宝，宝宝会在里面喝奶长大。',
      look: { head: 'round', ears: 'long', muzzle: 'snout', eyes: 'dot', pat: 'none',
              tail: 'long', extra: 'pouch', c: { body: '#c0553a', belly: '#efd8c0', dark: '#2a1a15', accent: '#ffffff' } } }),

    A({ id: 'emu', name: '鸸鹋', en: 'Emu', zone: 'austral',
      cls: '鸟纲', order: '鹤鸵目', family: '鸸鹋科', source: '上海',
      food: '种子、嫩草', tag: '澳洲长腿鸟',
      intro: '长得有点像鸵鸟，来自澳大利亚，跑起来一阵风。',
      fact: '鸸鹋爸爸负责孵蛋，连着八个星期几乎不吃不喝，特别称职。',
      look: { head: 'tall', ears: 'none', muzzle: 'beak-flat', eyes: 'dot', pat: 'none',
              tail: 'fan', extra: 'neck', c: { body: '#6b6357', belly: '#8c857a', dark: '#241f1a', accent: '#e8a05a' } } }),

    A({ id: 'cockatoo', name: '葵花凤头鹦鹉', en: 'Sulphur-crested Cockatoo', zone: 'austral',
      cls: '鸟纲', order: '鹦形目', family: '凤头鹦鹉科', source: '上海',
      food: '坚果、种子', tag: '会点头的鹦鹉',
      intro: '一身雪白，头顶一撮黄色的羽冠，高兴时会一边叫一边点头。',
      fact: '它能活六七十年，比很多人的记忆还长。',
      look: { head: 'round', ears: 'crest', muzzle: 'beak-hook', eyes: 'dot', pat: 'none',
              tail: 'fan', extra: 'plume', c: { body: '#fbfaf6', belly: '#ffffff', dark: '#2a2724', accent: '#f7c93c' } } }),

    /* ---------- 7 非洲草原 ---------- */
    A({ id: 'elephant', name: '亚洲象', en: 'Asian Elephant', zone: 'savanna',
      cls: '哺乳纲', order: '长鼻目', family: '象科', source: '红山',
      food: '甘蔗、香蕉', tag: '长鼻子大力士',
      intro: '鼻子能卷起一根树干，也能轻轻捡起一颗小花生。',
      fact: '象鼻里有几万束肌肉，还能当淋浴喷头给自己洗澡。',
      look: { head: 'wide', ears: 'floppy', muzzle: 'trunk', eyes: 'dot', pat: 'none',
              tail: 'thin', extra: 'tusk', c: { body: '#9a938c', belly: '#b8b1a8', dark: '#2b2825', accent: '#fdfaf2' } } }),

    A({ id: 'giraffe', name: '长颈鹿', en: 'Giraffe', zone: 'savanna',
      cls: '哺乳纲', order: '偶蹄目', family: '长颈鹿科', source: '红山',
      food: '金合欢树叶', tag: '最高个先生',
      intro: '脖子长长的，一抬头就能吃到树顶最嫩的那片叶子。',
      fact: '它和我们一样只有七块颈椎骨，只是每一块都特别长。',
      look: { head: 'tall', ears: 'long', muzzle: 'snout', eyes: 'dot', pat: 'spot',
              tail: 'tuft', extra: 'neck', c: { body: '#e0b25c', belly: '#f7ecd4', dark: '#4a3520', accent: '#ffffff' } } }),

    A({ id: 'zebra', name: '斑马', en: 'Plains Zebra', zone: 'savanna',
      cls: '哺乳纲', order: '奇蹄目', family: '马科', source: '上海',
      food: '青草', tag: '会动的斑马线',
      intro: '一身黑白条纹，跑起来像一条会动的斑马线。',
      fact: '每只斑马的条纹都不一样，伙伴们靠条纹认出彼此。',
      look: { head: 'tall', ears: 'long', muzzle: 'snout', eyes: 'dot', pat: 'stripe',
              tail: 'tuft', extra: 'mane', c: { body: '#faf8f2', belly: '#ffffff', dark: '#25221f', accent: '#ffffff' } } }),

    A({ id: 'hippo', name: '河马', en: 'Hippopotamus', zone: 'savanna',
      cls: '哺乳纲', order: '偶蹄目', family: '河马科', source: '上海',
      food: '水草、青草', tag: '泡澡大王',
      intro: '白天大半时间泡在水里，只露出眼睛和鼻孔。',
      fact: '它不太会游泳，其实是在水底「踮着脚走路」。',
      look: { head: 'wide', ears: 'tiny', muzzle: 'wide', eyes: 'dot', pat: 'none',
              tail: 'thin', extra: 'none', c: { body: '#8b7a86', belly: '#c2b3bb', dark: '#2a2429', accent: '#f2c8d8' } } }),

    A({ id: 'rhino', name: '白犀', en: 'White Rhinoceros', zone: 'savanna',
      cls: '哺乳纲', order: '奇蹄目', family: '犀科', source: '上海',
      food: '青草', tag: '盔甲大块头',
      intro: '鼻子上有两只角，皮肤厚得像披了铠甲，性子其实挺温和。',
      fact: '犀牛的角和我们的指甲是亲戚，都是角蛋白长成的。',
      look: { head: 'wide', ears: 'tuft', muzzle: 'wide', eyes: 'dot', pat: 'none',
              tail: 'thin', extra: 'horn', c: { body: '#a09a92', belly: '#bdb6ac', dark: '#28251f', accent: '#f2e8d4' } } }),

    A({ id: 'ostrich', name: '非洲鸵鸟', en: 'Ostrich', zone: 'savanna',
      cls: '鸟纲', order: '鸵鸟目', family: '鸵鸟科', source: '红山',
      food: '草籽、小虫', tag: '长腿飞毛腿',
      intro: '个子最高的鸟，翅膀小小的不会飞，两条长腿却跑得飞快。',
      fact: '它一步能跨出三米多，比一张小床还长。',
      look: { head: 'tall', ears: 'none', muzzle: 'beak-flat', eyes: 'big', pat: 'none',
              tail: 'fan', extra: 'neck', c: { body: '#37312c', belly: '#f7f3ea', dark: '#141110', accent: '#e85a5a' } } }),

    A({ id: 'meerkat', name: '细尾獴', en: 'Meerkat', zone: 'savanna',
      cls: '哺乳纲', order: '食肉目', family: '獴科', source: '上海',
      food: '白蚁、小虫', tag: '草原小哨兵',
      intro: '站得笔直、东张西望，负责替全家放哨。',
      fact: '放哨的獴会发出不同叫声：安全一声，有老鹰来是另一声。',
      look: { head: 'round', ears: 'tiny', muzzle: 'snout', eyes: 'dot', pat: 'mask',
              tail: 'thin', extra: 'none', c: { body: '#c4a678', belly: '#f2e6cf', dark: '#2a2118', accent: '#ffffff' } } }),

    /* ---------- 8 两爬秘境 ---------- */
    A({ id: 'alligator', name: '扬子鳄', en: 'Chinese Alligator', zone: 'reptile',
      cls: '爬行纲', order: '鳄目', family: '鳄科', source: '红山',
      food: '鱼虾、螺', tag: '活化石',
      intro: '中国特有的小个子鳄鱼，趴在水边一动不动像根木头。',
      fact: '鳄鱼和恐龙做过邻居，在地球上住了两亿多年。',
      look: { head: 'wedge', ears: 'none', muzzle: 'wide', eyes: 'side', pat: 'scale',
              tail: 'paddle', extra: 'none', c: { body: '#5d6b42', belly: '#a8b07a', dark: '#232a18', accent: '#e8d98a' } } }),

    A({ id: 'python', name: '缅甸蟒', en: 'Burmese Python', zone: 'reptile',
      cls: '爬行纲', order: '有鳞目', family: '蟒科', source: '红山',
      food: '小兽、鸟蛋', tag: '无声滑行',
      intro: '没有脚，靠身上一节一节的鳞片往前滑，花纹像披了件花外套。',
      fact: '蛇会长大一次就脱下一整件「旧衣服」，那叫蜕皮。',
      look: { head: 'wedge', ears: 'none', muzzle: 'snout', eyes: 'side', pat: 'ring',
              tail: 'long', extra: 'none', c: { body: '#c9a86a', belly: '#f0e2c4', dark: '#2a2015', accent: '#ffffff' } } }),

    A({ id: 'tortoise', name: '亚达伯拉象龟', en: 'Aldabra Giant Tortoise', zone: 'reptile',
      cls: '爬行纲', order: '龟鳖目', family: '陆龟科', source: '上海',
      food: '青草、仙人掌', tag: '慢吞吞老寿星',
      intro: '背着圆圆的大壳，走一步要慢好久，却是很长寿的老爷爷。',
      fact: '龟壳和骨头长在一起，是随身带的小房子，脱不下来。',
      look: { head: 'round', ears: 'none', muzzle: 'snout', eyes: 'dot', pat: 'scale',
              tail: 'tiny', extra: 'shell', c: { body: '#6b5b3e', belly: '#c9b47a', dark: '#251d12', accent: '#ffffff' } } }),

    A({ id: 'chameleon', name: '高冠变色龙', en: 'Veiled Chameleon', zone: 'reptile',
      cls: '爬行纲', order: '有鳞目', family: '避役科', source: '上海',
      food: '小昆虫', tag: '变色魔术师',
      intro: '皮肤会慢慢换颜色，两只眼睛还能各看各的方向。',
      fact: '它的舌头比身子还长，嗖一下就能粘住小虫。',
      look: { head: 'wedge', ears: 'crest', muzzle: 'snout', eyes: 'side', pat: 'band',
              tail: 'curl', extra: 'none', c: { body: '#7fbf5a', belly: '#c8e6a0', dark: '#22331a', accent: '#f2e05a' } } }),

    A({ id: 'treefrog', name: '红眼树蛙', en: 'Red-eyed Tree Frog', zone: 'reptile',
      cls: '两栖纲', order: '无尾目', family: '树蛙科', source: '补充',
      food: '小飞虫', tag: '玻璃攀爬家',
      intro: '脚趾上有小小的吸盘，能贴在玻璃和树叶上不掉下来。',
      fact: '下雨前它叫得特别起劲，像在播天气预报。',
      look: { head: 'wide', ears: 'none', muzzle: 'wide', eyes: 'big', pat: 'none',
              tail: 'none', extra: 'none', c: { body: '#5ec25a', belly: '#f2f6d8', dark: '#1d3a1a', accent: '#e8443a' } } }),

    A({ id: 'kingsnake', name: '眼镜王蛇', en: 'King Cobra', zone: 'reptile',
      cls: '爬行纲', order: '有鳞目', family: '眼镜蛇科', source: '补充',
      food: '小蛇、蜥蜴', tag: '会站起来的大蛇',
      intro: '受惊时把前半身立起来，脖子撑宽，模样很威风。',
      fact: '它是世界上最长毒的蛇类之一，但更爱吃别的蛇。',
      look: { head: 'wedge', ears: 'none', muzzle: 'snout', eyes: 'side', pat: 'band',
              tail: 'long', extra: 'frill', c: { body: '#5a5230', belly: '#c9c092', dark: '#1e1a10', accent: '#e8d04a' } } }),

    /* ---------- 9 鸟语林 ---------- */
    A({ id: 'crane', name: '丹顶鹤', en: 'Red-crowned Crane', zone: 'birds',
      cls: '鸟纲', order: '鹤形目', family: '鹤科', source: '红山',
      food: '小鱼、水草', tag: '湿地舞蹈家',
      intro: '头顶一点红，长腿细脖子，走起路来轻轻巧巧像在跳舞。',
      fact: '丹顶鹤会跳「求偶舞」：鞠躬、跳跃、一起转圈。',
      look: { head: 'round', ears: 'none', muzzle: 'beak-flat', eyes: 'dot', pat: 'blaze',
              tail: 'fan', extra: 'neck', c: { body: '#fbfaf4', belly: '#ffffff', dark: '#2a2724', accent: '#e8412e' } } }),

    A({ id: 'peacock', name: '蓝孔雀', en: 'Indian Peafowl', zone: 'birds',
      cls: '鸟纲', order: '鸡形目', family: '雉科', source: '红山',
      food: '谷物、小虫', tag: '开屏明星',
      intro: '尾巴一展开，像一把缀满蓝宝石的大扇子。',
      fact: '会开屏的是孔雀哥哥，它其实在说：「看我最漂亮！」',
      look: { head: 'round', ears: 'crest', muzzle: 'beak-flat', eyes: 'dot', pat: 'band',
              tail: 'fan', extra: 'plume', c: { body: '#2f6fb8', belly: '#4a9ad8', dark: '#141f33', accent: '#3ec2a8' } } }),

    A({ id: 'macaw', name: '金刚鹦鹉', en: 'Scarlet Macaw', zone: 'birds',
      cls: '鸟纲', order: '鹦形目', family: '鹦鹉科', source: '上海',
      food: '坚果、果子', tag: '彩色大嗓门',
      intro: '红黄蓝一身鲜艳羽毛，弯弯的喙能咬开硬硬的坚果。',
      fact: '它的舌头很灵活，能学人说话，还能用爪子抓着东西吃。',
      look: { head: 'round', ears: 'none', muzzle: 'beak-hook', eyes: 'dot', pat: 'band',
              tail: 'fan', extra: 'plume', c: { body: '#e23c2e', belly: '#f2c33c', dark: '#221a17', accent: '#3c8ad8' } } }),

    A({ id: 'owl', name: '雕鸮', en: 'Eurasian Eagle-Owl', zone: 'birds',
      cls: '鸟纲', order: '鸮形目', family: '鸱鸮科', source: '红山',
      food: '老鼠', tag: '夜班守卫',
      intro: '眼睛又大又圆，晚上悄悄出动，飞起来一点声音都没有。',
      fact: '它的头能转大半圈，羽毛边缘有小梳齿，所以飞得静悄悄。',
      look: { head: 'wide', ears: 'tuft', muzzle: 'beak-hook', eyes: 'big', pat: 'mask',
              tail: 'fan', extra: 'none', c: { body: '#a08a68', belly: '#e0d3b8', dark: '#26201a', accent: '#f2b93c' } } }),

    A({ id: 'flamingo', name: '火烈鸟', en: 'Flamingo', zone: 'birds',
      cls: '鸟纲', order: '红鹳目', family: '红鹳科', source: '上海',
      food: '小虾、藻类', tag: '单腿站立',
      intro: '一身粉红色，喜欢一条腿站着，弯弯的嘴像个小铲子。',
      fact: '它的粉色来自吃下去的虾和藻，吃得越多越粉。',
      look: { head: 'round', ears: 'none', muzzle: 'beak-hook', eyes: 'dot', pat: 'none',
              tail: 'fan', extra: 'neck', c: { body: '#f08aa8', belly: '#f7b8cc', dark: '#2a2024', accent: '#ffffff' } } }),

    /* ---------- 10 天鹅湖 ---------- */
    A({ id: 'swan', name: '疣鼻天鹅', en: 'Mute Swan', zone: 'lake',
      cls: '鸟纲', order: '雁形目', family: '鸭科', source: '红山',
      food: '水草、小鱼', tag: '湖面芭蕾',
      intro: '一身白羽毛，弯着长脖子在水面慢慢滑行，像在跳芭蕾。',
      fact: '天鹅爸妈一起带宝宝，小天鹅灰扑扑的，长大才变白。',
      look: { head: 'round', ears: 'none', muzzle: 'beak-flat', eyes: 'dot', pat: 'none',
              tail: 'fan', extra: 'neck', c: { body: '#fdfcf8', belly: '#ffffff', dark: '#2a2724', accent: '#f2a03c' } } }),

    A({ id: 'mandarinduck', name: '鸳鸯', en: 'Mandarin Duck', zone: 'lake',
      cls: '鸟纲', order: '雁形目', family: '鸭科', source: '上海',
      food: '种子、小虾', tag: '成双成对',
      intro: '羽毛花花绿绿，总爱一前一后在池塘里游。',
      fact: '鸳鸯会挑树洞做窝，鸭宝宝出生后要从高处跳进水里。',
      look: { head: 'round', ears: 'none', muzzle: 'beak-flat', eyes: 'dot', pat: 'band',
              tail: 'fan', extra: 'plume', c: { body: '#d9762e', belly: '#f2e2c0', dark: '#221c1a', accent: '#3e9a68' } } }),

    A({ id: 'pelican', name: '白鹈鹕', en: 'Great White Pelican', zone: 'lake',
      cls: '鸟纲', order: '鹈形目', family: '鹈鹕科', source: '上海',
      food: '鱼', tag: '自带鱼兜',
      intro: '嘴巴下面挂着一个大皮兜，捞鱼的时候一口能装好多。',
      fact: '它捕鱼时会一起把鱼往浅水赶，像在合作围网。',
      look: { head: 'round', ears: 'none', muzzle: 'wide', eyes: 'dot', pat: 'none',
              tail: 'fan', extra: 'neck', c: { body: '#faf7ef', belly: '#ffffff', dark: '#2a2724', accent: '#f2c452' } } }),

    A({ id: 'blackswan', name: '黑天鹅', en: 'Black Swan', zone: 'lake',
      cls: '鸟纲', order: '雁形目', family: '鸭科', source: '红山',
      food: '水草', tag: '红嘴黑衣',
      intro: '全身乌黑，嘴是亮红色的，游过来时像一小片会动的云。',
      fact: '黑天鹅爸妈会轮流孵蛋，另一个负责在旁边守着。',
      look: { head: 'round', ears: 'none', muzzle: 'beak-flat', eyes: 'dot', pat: 'none',
              tail: 'fan', extra: 'neck', c: { body: '#2a2a30', belly: '#3c3c44', dark: '#111114', accent: '#e83c3c' } } }),

    /* ---------- 11 萌宠牧场 ---------- */
    A({ id: 'alpaca', name: '羊驼', en: 'Alpaca', zone: 'farm',
      cls: '哺乳纲', order: '偶蹄目', family: '骆驼科', source: '红山',
      food: '青草、干草', tag: '毛绒云朵',
      intro: '一身卷卷的软毛，脖子长长的，表情总是一副呆呆的样子。',
      fact: '羊驼的毛又轻又暖，剪下来能织成围巾和毛衣。',
      look: { head: 'round', ears: 'long', muzzle: 'short', eyes: 'dot', pat: 'none',
              tail: 'tuft', extra: 'neck', c: { body: '#efe4d0', belly: '#fbf5e8', dark: '#2a251e', accent: '#ffffff' } } }),

    A({ id: 'sikadeer', name: '梅花鹿', en: 'Sika Deer', zone: 'farm',
      cls: '哺乳纲', order: '偶蹄目', family: '鹿科', source: '红山',
      food: '嫩草、树叶', tag: '身上有梅花',
      intro: '棕色的毛上落着白白的小点，像撒了一身梅花瓣。',
      fact: '小鹿出生时身上就有白斑，躲在草丛里像阳光的影子。',
      look: { head: 'round', ears: 'long', muzzle: 'snout', eyes: 'dot', pat: 'spot',
              tail: 'tiny', extra: 'antler', c: { body: '#b8794a', belly: '#f2e4cc', dark: '#2a1e15', accent: '#ffffff' } } }),

    A({ id: 'mildeer', name: '麋鹿', en: 'Père David\'s Deer', zone: 'farm',
      cls: '哺乳纲', order: '偶蹄目', family: '鹿科', source: '苏州',
      food: '水草、嫩叶', tag: '四不像',
      intro: '角像鹿、脸像马、蹄像牛、尾像驴，大家叫它「四不像」。',
      fact: '麋鹿曾在中国消失过，后来从海外回家，现在住得很好。',
      look: { head: 'round', ears: 'long', muzzle: 'snout', eyes: 'dot', pat: 'none',
              tail: 'tuft', extra: 'antler', c: { body: '#8c6a48', belly: '#d8c8ae', dark: '#261c13', accent: '#ffffff' } } }),

    A({ id: 'rabbit', name: '垂耳兔', en: 'Lop Rabbit', zone: 'farm',
      cls: '哺乳纲', order: '兔形目', family: '兔科', source: '红山',
      food: '胡萝卜、干草', tag: '软耳小可爱',
      intro: '两只耳朵软软地垂下来，一蹦一蹦，鼻子总在动。',
      fact: '兔子的门牙会一直长，所以要不停啃草磨牙。',
      look: { head: 'round', ears: 'floppy', muzzle: 'pig', eyes: 'dot', pat: 'none',
              tail: 'tuft', extra: 'none', c: { body: '#c8a98a', belly: '#f7efe2', dark: '#2a211a', accent: '#f2b0b8' } } }),

    A({ id: 'goat', name: '小山羊', en: 'Dwarf Goat', zone: 'farm',
      cls: '哺乳纲', order: '偶蹄目', family: '牛科', source: '红山',
      food: '青草、树叶', tag: '爱爬高',
      intro: '下巴一撮小胡子，蹄子稳稳的，再陡的土坡都敢上。',
      fact: '山羊的瞳孔是横着的长方形，能看到很宽的一圈。',
      look: { head: 'round', ears: 'floppy', muzzle: 'snout', eyes: 'dot', pat: 'none',
              tail: 'tuft', extra: 'horn', c: { body: '#e2d6c2', belly: '#fbf6ea', dark: '#2a2520', accent: '#c9b48a' } } }),

    A({ id: 'guineapig', name: '豚鼠', en: 'Guinea Pig', zone: 'farm',
      cls: '哺乳纲', order: '啮齿目', family: '豚鼠科', source: '补充',
      food: '干草、蔬菜', tag: '咕咕小声叫',
      intro: '小小一只，圆滚滚的没有尾巴，高兴时会发出咕咕的声音。',
      fact: '豚鼠开心时会蹦起来扭一下，那个动作叫「爆米花跳」。',
      look: { head: 'wide', ears: 'round', muzzle: 'pig', eyes: 'dot', pat: 'blaze',
              tail: 'none', extra: 'none', c: { body: '#c98a52', belly: '#f2dcc0', dark: '#2a1d12', accent: '#ffffff' } } }),

    /* ---------- 12 湿地水岸 ---------- */
    A({ id: 'otter', name: '亚洲小爪水獭', en: 'Asian Small-clawed Otter', zone: 'wetland',
      cls: '哺乳纲', order: '食肉目', family: '鼬科', source: '红山',
      food: '鱼、螃蟹', tag: '河边开心果',
      intro: '在水里翻跟头、仰着肚皮躺平，还会拿石头敲开贝壳。',
      fact: '水獭睡觉时会手拉手，免得被水流冲散。',
      look: { head: 'round', ears: 'tiny', muzzle: 'short', eyes: 'dot', pat: 'none',
              tail: 'thin', extra: 'none', c: { body: '#7a5f46', belly: '#e0cbaa', dark: '#221a12', accent: '#ffffff' } } }),

    A({ id: 'seal', name: '斑海豹', en: 'Spotted Seal', zone: 'wetland',
      cls: '哺乳纲', order: '食肉目', family: '海豹科', source: '上海',
      food: '小鱼、鱿鱼', tag: '圆滚滚泳将',
      intro: '身体像一颗圆滚滚的鱼雷，在水里一扭就窜出去好远。',
      fact: '它的胡须能感觉到水里的动静，闭着眼睛也能找到鱼。',
      look: { head: 'round', ears: 'none', muzzle: 'pig', eyes: 'big', pat: 'spot',
              tail: 'paddle', extra: 'fin', c: { body: '#9aa4ad', belly: '#e6ecf0', dark: '#20262b', accent: '#ffffff' } } }),

    A({ id: 'crocmonitor', name: '泽巨蜥', en: 'Water Monitor', zone: 'wetland',
      cls: '爬行纲', order: '有鳞目', family: '巨蜥科', source: '补充',
      food: '鱼、鸟蛋', tag: '会游泳的大蜥蜴',
      intro: '园里最大的蜥蜴，游泳时把长尾巴左右甩，像一支桨。',
      fact: '它会吐出长长的舌头，用舌头「闻」空气里的味道。',
      look: { head: 'wedge', ears: 'none', muzzle: 'snout', eyes: 'side', pat: 'scale',
              tail: 'long', extra: 'none', c: { body: '#4a4a3c', belly: '#b0a878', dark: '#181814', accent: '#e8d98a' } } })
  ];

  /* ============================================================
     四、派生索引
     ============================================================ */
  const ZONE_BY_ID = {};
  ZONES.forEach(function (z) { ZONE_BY_ID[z.id] = z; });

  const ANIMAL_BY_ID = {};
  ANIMALS.forEach(function (a) {
    a.zoneName = ZONE_BY_ID[a.zone] ? ZONE_BY_ID[a.zone].name : '未知';
    a.zoneHue = ZONE_BY_ID[a.zone] ? ZONE_BY_ID[a.zone].hue : 120;
    ANIMAL_BY_ID[a.id] = a;
  });

  function uniq(arr) {
    const seen = {}, out = [];
    arr.forEach(function (v) { if (!seen[v]) { seen[v] = 1; out.push(v); } });
    return out;
  }

  function animalsInZone(id) { return ANIMALS.filter(function (a) { return a.zone === id; }); }
  function animalsInFamily(f) { return ANIMALS.filter(function (a) { return a.family === f; }); }

  /* 科：按首次出现顺序，附所属目、纲、动物 */
  const FAMILIES = uniq(ANIMALS.map(function (a) { return a.family; })).map(function (f) {
    const list = animalsInFamily(f);
    return {
      family: f,
      order: list[0].order,
      cls: list[0].cls,
      members: list,
      count: list.length,
      icon: 'family:' + f
    };
  });

  /* 目 → 科 */
  const ORDERS = uniq(ANIMALS.map(function (a) { return a.order; })).map(function (o) {
    const fams = uniq(ANIMALS.filter(function (a) { return a.order === o; })
      .map(function (a) { return a.family; }));
    return {
      order: o,
      cls: ANIMALS.filter(function (a) { return a.order === o; })[0].cls,
      families: fams,
      count: ANIMALS.filter(function (a) { return a.order === o; }).length
    };
  });

  const CLASSES = uniq(ANIMALS.map(function (a) { return a.cls; })).map(function (c) {
    return { cls: c, count: ANIMALS.filter(function (a) { return a.cls === c; }).length };
  });

  /* 来源统计（红山 / 上海 / 苏州 / 补充） */
  const SOURCES = [
    { key: '红山', label: '红山原住民', note: '南京红山森林动物园的在册动物' },
    { key: '上海', label: '上海来客', note: '上海动物园的同类物种' },
    { key: '苏州', label: '苏州亲戚', note: '苏州上方山森林动物世界' },
    { key: '补充', label: '生态位补充', note: '为保持展区完整而补充的同类物种' }
  ].map(function (s) {
    s.count = ANIMALS.filter(function (a) { return a.source === s.key; }).length;
    return s;
  });

  root.ZOO = {
    PARK: PARK, ZONES: ZONES, ZONE_BY_ID: ZONE_BY_ID,
    ANIMALS: ANIMALS, ANIMAL_BY_ID: ANIMAL_BY_ID,
    FAMILIES: FAMILIES, ORDERS: ORDERS, CLASSES: CLASSES, SOURCES: SOURCES,
    animalsInZone: animalsInZone, animalsInFamily: animalsInFamily, uniq: uniq,
    stats: { zones: ZONES.length, animals: ANIMALS.length, families: FAMILIES.length }
  };
})(typeof window !== 'undefined' ? window : globalThis);
