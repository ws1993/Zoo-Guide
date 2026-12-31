/* =========================================================
   Lucky动物园 · 统一数据层（design-demos 三套方向共用）
   ---------------------------------------------------------
   · 完全虚拟园区，去除一切真实地名与来源标签
   · 接入 studio/assets/animals/*.jpg 现有博物版画资产，
     后续新增 <id>.jpg 自动点亮，无需改代码
   · 为每只动物补齐特征元数据（装帧主题、纹样、食性、作息、
     身高对比、自然栖息地、保护等级、特长标签、Lucky 互动提问）
   ========================================================= */
(function (root) {
  'use strict';

  /* 已知真实存在的图片映射（兼容 red_panda.jpg 下划线命名，其余按 <id>.jpg 自动尝试） */
  const KNOWN_ART = {
    panda: '../studio/assets/animals/panda.jpg',
    redpanda: '../studio/assets/animals/red_panda.jpg',
    goldenpheasant: '../studio/assets/animals/goldenpheasant.jpg',
    southtiger: '../studio/assets/animals/southtiger.jpg',
    leopard: '../studio/assets/animals/leopard.jpg',
    lynx: '../studio/assets/animals/lynx.jpg',
    blackbear: '../studio/assets/animals/blackbear.jpg',
    wolf: '../studio/assets/animals/wolf.jpg',
    fox: '../studio/assets/animals/fox.jpg',
    raccoondog: '../studio/assets/animals/raccoondog.jpg',
    dhole: '../studio/assets/animals/dhole.jpg',
    zebra: '../studio/assets/animals/zebra.jpg',
    lion: '../studio/assets/animals/lion.jpg'
  };

  /* 4 大自然地貌群落 */
  const CLUSTERS = [
    {
      id: 'highland',
      name: '北坡高地',
      desc: '翠竹坡、青岩岭与风声谷，藏着国宝团子、山林大猫和荒野小队',
      color: '#2D6A4F',
      soft: '#E6F2EC',
      zones: ['panda', 'beast', 'wolf']
    },
    {
      id: 'canopy',
      name: '林冠秘境',
      desc: '高架树冠栈道、桉树玻璃屋与天空大穹顶，抬头就能遇见惊喜',
      color: '#5C6F38',
      soft: '#EEF3E2',
      zones: ['primate', 'koala', 'birds']
    },
    {
      id: 'plain',
      name: '阳光原野',
      desc: '开阔草原、赤土坡地与软软的牧场草坪，奔跑和跳跃的乐园',
      color: '#C97B2A',
      soft: '#FBF1E3',
      zones: ['savanna', 'austral', 'farm']
    },
    {
      id: 'water',
      name: '南岸水世界',
      desc: '星月天鹅湖、清凉溪谷湿地与暖融融的热带两爬玻璃馆',
      color: '#1F7A8C',
      soft: '#E4F3F6',
      zones: ['lake', 'wetland', 'reptile']
    }
  ];

  /* 12 个生态区（完全虚拟化：去除任何现实山名、湖名与城市名） */
  const ZONES = [
    {
      id: 'panda', name: '大熊猫竹谷', cluster: 'highland', zoneNo: 1,
      landmark: '翠竹凉亭', x: 268, y: 185, r: 62,
      accent: '#3B7A57', tint: '#E6F3EA',
      weather: '晨雾微凉', sound: '竹叶沙沙、咔嚓啃竹',
      slogan: '咔嚓咔嚓，一天能吃掉三十斤新鲜竹子',
      desc: '顺着北坡缓步而上的一片翠绿竹谷，雾气散开时，黑白大团子和红棕小邻居正忙着吃早饭。',
      tip: '上午九点左右最有精神，记得看它们怎样用前爪捏竹子。',
      coverId: 'panda'
    },
    {
      id: 'beast', name: '青岩虎豹岭', cluster: 'highland', zoneNo: 2,
      landmark: '山脊岩壁', x: 525, y: 148, r: 68,
      accent: '#C7622B', tint: '#FBECE2',
      weather: '山风清朗', sound: '低沉的呼噜声',
      slogan: '顺着山脊岩壁往上瞧，大猫正在晒太阳',
      desc: 'Lucky动物园地势最高的层叠岩石山脊，宽阔的林地和岩石平台让大猫与黑熊自在攀爬。',
      tip: '观察栈道在岩壁下方，悄悄抬头往树杈和岩石高处找。',
      coverId: 'southtiger'
    },
    {
      id: 'wolf', name: '风声狼谷', cluster: 'highland', zoneNo: 3,
      landmark: '荒野草坡', x: 782, y: 196, r: 60,
      accent: '#546E7A', tint: '#E8EFF2',
      weather: '微风拂草', sound: '远远的一声长嚎',
      slogan: '草丛里藏着机灵的哨兵，脚步轻一点',
      desc: '北坡东侧保留着自然野草与土坡洞穴，狼群、赤狐、貉和豺在这里过着默契的群体生活。',
      tip: '傍晚微风吹过时最活跃，可以留意它们竖起的尖耳朵。',
      coverId: 'fox'
    },
    {
      id: 'birds', name: '彩羽天空林', cluster: 'canopy', zoneNo: 4,
      landmark: '天幕穹顶', x: 156, y: 315, r: 58,
      accent: '#B85437', tint: '#FCECE6',
      weather: '林间微风', sound: '清脆婉转的鸟鸣',
      slogan: '一整片树林被轻盈的大穹顶温柔罩住',
      desc: '走进双道森林门，彩色的羽毛从头顶轻盈掠过，丹顶鹤与红腹锦鸡在林间散步。',
      tip: '进出双道门记得轻推轻关，不要惊到正在理毛的小鸟。',
      coverId: 'goldenpheasant'
    },
    {
      id: 'koala', name: '桉树考拉屋', cluster: 'canopy', zoneNo: 5,
      landmark: '恒温木屋', x: 425, y: 274, r: 52,
      accent: '#3F8473', tint: '#E5F4F0',
      weather: '温暖恒温', sound: '安静得只听见呼吸',
      slogan: '一天睡二十小时，发呆也是认真工作',
      desc: '洒满柔和阳光的恒温玻璃林屋，满屋清香的桉树枝干上挂着毛茸茸的小睡神。',
      tip: '它们一天里醒着的时间很少，看到它动一下耳朵就算好运气！',
      coverId: 'koala'
    },
    {
      id: 'primate', name: '灵长树冠桥', cluster: 'canopy', zoneNo: 6,
      landmark: '空中木栈道', x: 842, y: 348, r: 62,
      accent: '#6F5899', tint: '#EFEBF8',
      weather: '斑驳树影', sound: '树枝摇晃的窸窣',
      slogan: '抬头看看，树梢上有好多双亮晶晶的眼睛',
      desc: '架在八米高空的环形木栈道，站上去就能和川金丝猴、长臂猿平视，看它们在枝头飞荡。',
      tip: '走得慢一点、声音轻一点，小猴子可能会好奇地凑近看你。',
      coverId: 'goldenmonkey'
    },
    {
      id: 'farm', name: '软萌牧场坡', cluster: 'plain', zoneNo: 7,
      landmark: '风车木栅栏', x: 168, y: 478, r: 58,
      accent: '#C96F4B', tint: '#FDEEE7',
      weather: '暖阳微风', sound: '嚼嫩草的咔嚓声',
      slogan: '山脚软软的草坡，可以和温和的小伙伴靠得很近',
      desc: '靠近西侧大门的平缓阳光草坡，羊驼、梅花鹿、垂耳兔和小山羊总爱凑过来打招呼。',
      tip: '可以轻声和它们打招呼，但不要把手伸进木栅栏里面哦。',
      coverId: 'alpaca'
    },
    {
      id: 'austral', name: '红土跳跳原', cluster: 'plain', zoneNo: 8,
      landmark: '赤土沙丘', x: 356, y: 452, r: 56,
      accent: '#C97B2A', tint: '#FCF1E1',
      weather: '晴朗干爽', sound: '尾巴拍地的咚咚声',
      slogan: '蹦、蹦、蹦，粗粗的大尾巴就是平衡杆',
      desc: '一片温暖的红土斜坡和稀疏桉树，红大袋鼠大步跳跃，鸸鹋晃着脑袋巡逻。',
      tip: '袋鼠不会往后倒着走，站在步道边静静看它们蹦跳最有趣。',
      coverId: 'kangaroo'
    },
    {
      id: 'savanna', name: '阳光大草原', cluster: 'plain', zoneNo: 9,
      landmark: '金合欢大树', x: 625, y: 394, r: 74,
      accent: '#B57B20', tint: '#FBF2DC',
      weather: '阳光充沛', sound: '风吹草浪的沙沙声',
      slogan: '最高的脖子、最长的鼻子、最神气的鬃毛',
      desc: 'Lucky动物园中心最辽阔的草原画卷，非洲狮、斑马、长颈鹿和亚洲象共享温暖阳光。',
      tip: '这片展区视野最开阔，可以顺着木栈道绕一圈慢慢找齐所有邻居。',
      coverId: 'lion'
    },
    {
      id: 'wetland', name: '清溪湿地湾', cluster: 'water', zoneNo: 10,
      landmark: '浅溪石滩', x: 325, y: 598, r: 56,
      accent: '#2A828F', tint: '#E2F3F5',
      weather: '水汽清凉', sound: '潺潺流水与噗通水花',
      slogan: '清清的水波里，总有调皮的身影一闪而过',
      desc: '从北坡流下的清澈溪水在这里汇成石滩与浅湾，小爪水獭翻着跟头，斑海豹在岸石晒太阳。',
      tip: '阳光照在水面会反光，顺着一圈圈涟漪找，最容易发现水獭！',
      coverId: 'otter'
    },
    {
      id: 'lake', name: '星月天鹅湖', cluster: 'water', zoneNo: 11,
      landmark: '亲水木桥', x: 564, y: 582, r: 66,
      accent: '#236F96', tint: '#E2F1FA',
      weather: '湖风轻柔', sound: '翅膀轻拍水面',
      slogan: '沿着亲水木栈道慢慢走，看湖面跳起的芭蕾',
      desc: '园区南岸一面映着云影的清澈湖泊，白天鹅、黑天鹅、鸳鸯和白鹈鹕在芦苇边悠然划水。',
      tip: '不要向湖里投喂面包哦，保持湖水清澈，水鸟才会一直健康快乐。',
      coverId: 'swan'
    },
    {
      id: 'reptile', name: '雨林两爬馆', cluster: 'water', zoneNo: 12,
      landmark: '热带玻璃穹', x: 805, y: 562, r: 58,
      accent: '#3F7D4C', tint: '#E6F2E8',
      weather: '温暖湿润', sound: '雨林水滴滴答',
      slogan: '玻璃屋里永远像热带午后，藏着神奇冷血邻居',
      desc: '暖意融融的热带生态玻璃馆，树叶上贴着红眼树蛙，岩石边趴着慢吞吞的老寿星象龟。',
      tip: '很多变色龙和树蛙会和树叶融为一体，像玩捉迷藏一样仔细找找看。',
      coverId: 'alligator'
    }
  ];

  /* 动物特征自动推导 + 精细配置 */
  const RAW_ANIMALS = [
    /* 1. 大熊猫竹谷 */
    { id: 'panda', name: '大熊猫', en: 'Giant Panda', zone: 'panda', cls: '哺乳纲', order: '食肉目', family: '熊科',
      habitat: '亚洲高山竹林', status: '国家一级', dietType: '草食', food: '鲜竹、竹笋', active: '晨昏', heightCm: 150, sizeLabel: '体长约 1.5 米',
      pattern: 'bamboo', palette: ['#2E2B26', '#6F8245', '#D4A544'], traits: ['爱吃竹子', '爱爬树', '黑白花纹'],
      tag: '国宝竹林团子', intro: '圆滚滚的黑白团子，一天里大半时间都在咔嚓咔嚓啃竹子。',
      fact: '它前爪上多长了一根「伪拇指」，能像小朋友的大拇指一样稳稳捏住竹竿！',
      luckyTip: '猜猜大熊猫明明属于食肉目，为什么每天都在啃竹子？点开卡片找秘密！' },

    { id: 'redpanda', name: '小熊猫', en: 'Red Panda', zone: 'panda', cls: '哺乳纲', order: '食肉目', family: '小熊猫科',
      habitat: '亚洲温带森林', status: '国家二级', dietType: '杂食', food: '嫩竹叶、苹果', active: '晨昏', heightCm: 60, sizeLabel: '体长约 60 厘米（不含长尾）',
      pattern: 'ring', palette: ['#B9542C', '#2E2B26', '#D49A42'], traits: ['大尾巴', '爱爬树', '爱吃竹子'],
      tag: '九节毛绒尾', intro: '披着火红栗色外套，九节环纹大尾巴像一把蓬松的大刷子。',
      fact: '天冷的时候，它会把毛茸茸的大尾巴卷成围巾盖住脸蛋保暖！',
      luckyTip: '嘿嘿，小熊猫就是我 Lucky 的本尊原型！你看我的大尾巴软不软？' },

    { id: 'goldenpheasant', name: '红腹锦鸡', en: 'Golden Pheasant', zone: 'panda', cls: '鸟纲', order: '鸡形目', family: '雉科',
      habitat: '山地竹林灌丛', status: '国家二级', dietType: '杂食', food: '种子、浆果、小虫', active: '昼行', heightCm: 95, sizeLabel: '全长约 95 厘米（含长尾羽）',
      pattern: 'feather', palette: ['#C8422C', '#D8A236', '#2E2B26'], traits: ['彩色羽毛', '大尾巴'],
      tag: '林间小凤凰', intro: '身披金红锦缎礼服的优雅鸟先生，拖着长长尾羽在竹林里闪闪发光。',
      fact: '古代传说中美丽的「凤凰」，很多人相信就是照着红腹锦鸡画出来的！',
      luckyTip: '看看红腹锦鸡脖子后面的金色披肩，是不是像穿了小斗篷？' },

    /* 2. 青岩虎豹岭 */
    { id: 'southtiger', name: '华南虎', en: 'South China Tiger', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '中国南方山林', status: '国家一级', dietType: '肉食', food: '鲜肉', active: '晨昏', heightCm: 230, sizeLabel: '体长约 2.3 米',
      pattern: 'stripe', palette: ['#C8622E', '#2E2B26', '#D9A143'], traits: ['花纹高手', '奔跑健将'],
      tag: '珍稀中国大猫', intro: '中国特有的珍贵老虎，条纹粗犷醒目，眼神威风凛凛。',
      fact: '每只老虎额头上的「王」字和全身条纹都是独一无二的，就像我们的指纹！',
      luckyTip: '仔细瞧瞧华南虎身上的黑条纹，世界上没有两只老虎的花纹完全相同哦！' },

    { id: 'tiger', name: '东北虎', en: 'Siberian Tiger', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '寒温带针阔叶林', status: '国家一级', dietType: '肉食', food: '鲜肉', active: '晨昏', heightCm: 280, sizeLabel: '体长可达 2.8 米',
      pattern: 'stripe', palette: ['#D47330', '#2E2B26', '#E5B968'], traits: ['花纹高手', '会游泳', '奔跑健将'],
      tag: '森林大块头', intro: '体型最大的虎族成员，脚底有厚厚肉垫，走起路来悄悄无声。',
      fact: '虽然是大猫，东北虎却非常喜欢泡水游泳，夏天最爱在清凉池塘里纳凉。',
      luckyTip: '东北虎走路为什么没有声音？秘密藏在它软软的肉垫和能收回的爪子里！' },

    { id: 'leopard', name: '金钱豹', en: 'Leopard', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '山地森林与草原', status: '国家一级', dietType: '肉食', food: '鲜肉', active: '夜行', heightCm: 165, sizeLabel: '体长约 1.6 米',
      pattern: 'spot', palette: ['#D29E44', '#2E2B26', '#B96A32'], traits: ['爱爬树', '花纹高手', '夜行侠'],
      tag: '树梢藏宝家', intro: '金黄皮毛上点缀着铜钱般的梅花斑，身手矫健得像树间闪电。',
      fact: '金钱豹力气大得惊人，能把比自己还重的食物一口气拖上高高的树枝藏起来！',
      luckyTip: '逛青岩岭记得抬头看大树杈，金钱豹最喜欢在高处午睡啦！' },

    { id: 'lynx', name: '猞猁', en: 'Eurasian Lynx', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '北方针叶林与山地', status: '国家二级', dietType: '肉食', food: '野兔、小型动物', active: '晨昏', heightCm: 100, sizeLabel: '体长约 1 米',
      pattern: 'spot', palette: ['#B9976B', '#2E2B26', '#D9B886'], traits: ['爱爬树', '夜行侠'],
      tag: '耳尖小天线', intro: '两只尖耳顶着俏皮的黑色毛簇，脚掌宽大毛茸茸像穿了雪地靴。',
      fact: '耳朵尖那两撮黑毛可不是白长的，能帮它放大远处的细微声音！',
      luckyTip: '你注意到猞猁耳朵尖尖的两撮小黑毛了吗？那可是它的声音天线！' },

    { id: 'blackbear', name: '亚洲黑熊', en: 'Asiatic Black Bear', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '熊科',
      habitat: '亚洲山地森林', status: '国家二级', dietType: '杂食', food: '浆果、蜂蜜、嫩叶', active: '晨昏', heightCm: 160, sizeLabel: '站立身高约 1.6 米',
      pattern: 'paw', palette: ['#2E2B26', '#6F8245', '#D6B97A'], traits: ['爱爬树'],
      tag: '胸口一弯月', intro: '乌黑发亮的皮毛胸前挂着一弯浅色月牙，爬起高树比想象中灵活得多。',
      fact: '胸口那道 V 形白毛像一弯新月，所以科学家也亲切地叫它「月熊」。',
      luckyTip: '月熊虽然胖乎乎的，但它可是爬树找蜂蜜的一等一高手！' },

    /* 3. 风声狼谷 */
    { id: 'wolf', name: '灰狼', en: 'Grey Wolf', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '犬科',
      habitat: '北方森林与旷野', status: '国家二级', dietType: '肉食', food: '鲜肉', active: '晨昏', heightCm: 130, sizeLabel: '体长约 1.3 米',
      pattern: 'paw', palette: ['#6D7478', '#2E2B26', '#BFA87E'], traits: ['奔跑健将', '大尾巴'],
      tag: '荒野团队长', intro: '纪律严明的家庭小队，靠悠长的嚎叫在山谷间互相传递消息。',
      fact: '狼群走路时会踩着头狼留下的脚印排成一列，既省力又能藏起队伍数量！',
      luckyTip: '听到山谷远处传来“嗷呜——”吗？那是狼群在互相报平安呢！' },

    { id: 'fox', name: '赤狐', en: 'Red Fox', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '犬科',
      habitat: '森林边缘与丘陵', status: '自然常见', dietType: '杂食', food: '鼠类、野果、浆果', active: '夜行', heightCm: 75, sizeLabel: '体长约 75 厘米',
      pattern: 'leaf', palette: ['#BD5A32', '#D9A243', '#2E2B26'], traits: ['大尾巴', '夜行侠'],
      tag: '雪地小雷达', intro: '一身赤红毛衣配白色尾巴尖，耳朵敏锐，机灵得像童话主角。',
      fact: '赤狐能听见厚厚雪层下面小老鼠爬动的声音，然后高高跃起精准扎进去！',
      luckyTip: '赤狐的大尾巴足有身体一半长，跑步转弯时全靠它稳住方向！' },

    { id: 'raccoondog', name: '貉', en: 'Raccoon Dog', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '犬科',
      habitat: '溪谷灌木与丘陵', status: '国家二级', dietType: '杂食', food: '鱼虾、浆果、昆虫', active: '夜行', heightCm: 65, sizeLabel: '体长约 65 厘米',
      pattern: 'leaf', palette: ['#856D52', '#2E2B26', '#C8A569'], traits: ['夜行侠', '爱爬树'],
      tag: '圆脸小眼罩', intro: '眼周像戴了黑色小墨镜，脸蛋圆滚滚，秋天会把肚子吃得鼓鼓囊囊。',
      fact: '它是犬科家族里极少数会冬眠的小伙伴，冬天会缩在温暖洞穴里呼呼大睡。',
      luckyTip: '别把貉认成小浣熊啦！貉的尾巴没有黑白环纹，它是狗狗的远房亲戚哦！' },

    { id: 'dhole', name: '豺', en: 'Dhole', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '犬科',
      habitat: '山地森林与草甸', status: '国家一级', dietType: '肉食', food: '鲜肉', active: '昼行', heightCm: 95, sizeLabel: '体长约 95 厘米',
      pattern: 'paw', palette: ['#BD5631', '#2E2B26', '#D8A24A'], traits: ['奔跑健将', '大尾巴'],
      tag: '会吹口哨的队友', intro: '圆耳朵配金红皮毛，和家族伙伴一起在林间默契协作、轻快奔跑。',
      fact: '豺不像狗那样汪汪叫，它们会发出清脆的口哨声和「吱吱」声来互相联络！',
      luckyTip: '你知道吗？豺家族打招呼的声音像清脆的小口哨，超特别！' },

    { id: 'badger', name: '狗獾', en: 'Eurasian Badger', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '鼬科',
      habitat: '林地土坡', status: '自然常见', dietType: '杂食', food: '蚯蚓、根茎、浆果', active: '夜行', heightCm: 70, sizeLabel: '体长约 70 厘米',
      pattern: 'stripe', palette: ['#73706B', '#2E2B26', '#C4B79B'], traits: ['夜行侠', '黑白花纹'],
      tag: '地下建筑师', intro: '脸颊挂着黑白两道帅气花纹，宽大前爪就像自带的挖土小铲子。',
      fact: '狗獾挖的地下之家有好几个洞口和卧室，还会铺上干草并定期大扫除！',
      luckyTip: '狗獾可是最爱干净的地下建筑师，连卧室里的干草垫都会晒太阳更换！' },

    /* 4. 彩羽天空林 */
    { id: 'crane', name: '丹顶鹤', en: 'Red-crowned Crane', zone: 'birds', cls: '鸟纲', order: '鹤形目', family: '鹤科',
      habitat: '芦苇沼泽与湿地', status: '国家一级', dietType: '杂食', food: '小鱼、水草、贝类', active: '昼行', heightCm: 155, sizeLabel: '站立身高约 1.55 米',
      pattern: 'feather', palette: ['#2E2B26', '#C84331', '#8EA59D'], traits: ['大长腿', '彩色羽毛'],
      tag: '湿地优雅舞者', intro: '雪白长羽配头顶一抹绯红，迈着纤细长腿走起路来优雅极了。',
      fact: '丹顶鹤开心或找伴侣时会跳「鹤舞」：鞠躬、抛起小草、一起轻盈转圈！',
      luckyTip: '丹顶鹤站直了比 6 岁小朋友还要高出一大截呢！' },

    { id: 'peacock', name: '蓝孔雀', en: 'Indian Peafowl', zone: 'birds', cls: '鸟纲', order: '鸡形目', family: '雉科',
      habitat: '热带疏林与草地', status: '自然常见', dietType: '杂食', food: '谷物、浆果、小虫', active: '昼行', heightCm: 110, sizeLabel: '开屏尾羽长超 1.5 米',
      pattern: 'feather', palette: ['#23648E', '#3D8F7B', '#D5A23C'], traits: ['彩色羽毛', '大尾巴'],
      tag: '宝石大扇子', intro: '尾屏缓缓展开的那一刻，宛如一把缀满翡翠与蓝宝石的华丽大扇。',
      fact: '能开大屏的其实是孔雀哥哥，它把羽毛抖得沙沙响是在吸引大家注意呢！',
      luckyTip: '蓝孔雀尾羽上的“大眼睛”斑纹，其实还能吓退靠近的小天敌！' },

    { id: 'macaw', name: '金刚鹦鹉', en: 'Scarlet Macaw', zone: 'birds', cls: '鸟纲', order: '鹦形目', family: '鹦鹉科',
      habitat: '热带雨林树冠', status: '珍稀保护', dietType: '草食', food: '坚果、热带水果', active: '昼行', heightCm: 85, sizeLabel: '全长约 85 厘米',
      pattern: 'feather', palette: ['#C94032', '#D8A333', '#2F6E9C'], traits: ['彩色羽毛', '爱爬树'],
      tag: '彩虹大嗓门', intro: '披着红黄蓝三色彩虹羽衣，强壮的弯钩嘴能轻松咬开最硬的坚果。',
      fact: '金刚鹦鹉会像小朋友拿零食一样，用灵活的爪子抓起果子送到嘴边吃！',
      luckyTip: '看金刚鹦鹉用爪子抓坚果吃，是不是像极了用小手拿苹果？' },

    { id: 'owl', name: '雕鸮', en: 'Eurasian Eagle-Owl', zone: 'birds', cls: '鸟纲', order: '鸮形目', family: '鸱鸮科',
      habitat: '山林岩崖', status: '国家二级', dietType: '肉食', food: '小型鼠类', active: '夜行', heightCm: 70, sizeLabel: '站高约 70 厘米',
      pattern: 'feather', palette: ['#8D7253', '#D9A13B', '#2E2B26'], traits: ['夜行侠'],
      tag: '静音夜行守卫', intro: '一双橙黄大圆眼在夜里闪闪发光，拍打翅膀飞行时悄无声息。',
      fact: '它的羽毛边缘长着像小梳子一样的锯齿，能把气流打散，实现「静音飞行」！',
      luckyTip: '雕鸮的脖子能转 270 度，不用转身也能看清身后发生的事！' },

    { id: 'flamingo', name: '火烈鸟', en: 'Flamingo', zone: 'birds', cls: '鸟纲', order: '红鹳目', family: '红鹳科',
      habitat: '温暖浅水咸水湖', status: '自然常见', dietType: '杂食', food: '小虾、蓝绿藻', active: '昼行', heightCm: 135, sizeLabel: '站高约 1.35 米',
      pattern: 'feather', palette: ['#D86B78', '#E9A5AE', '#2E2B26'], traits: ['大长腿', '彩色羽毛', '会游泳'],
      tag: '单腿平衡达人', intro: '一身浪漫珊瑚粉，总爱把一条长腿收进羽毛里单腿稳稳站着。',
      fact: '刚出生的火烈鸟宝宝是灰白色的，长大后因为爱吃小虾和藻类才慢慢变粉！',
      luckyTip: '火烈鸟站着睡觉也不容易倒，是因为单腿站立反而更省力更保暖哦！' },

    { id: 'eagle', name: '金雕', en: 'Golden Eagle', zone: 'birds', cls: '鸟纲', order: '鹰形目', family: '鹰科',
      habitat: '高山峭壁与开阔原野', status: '国家一级', dietType: '肉食', food: '野兔、小型鸟兽', active: '昼行', heightCm: 85, sizeLabel: '体长约 85 厘米（翼展超 2 米）',
      pattern: 'feather', palette: ['#5A4331', '#C8923A', '#2E2B26'], traits: ['展翅滑翔', '千里眼'],
      tag: '老鹰天空王者', intro: '身披深棕羽衣、后颈闪着金色光泽的大老鹰，展开超两米的宽大翅膀能在高空乘风滑翔。',
      fact: '金雕的视力大约是人类的四到八倍，飞在几百米高空也能一眼发现草丛里的小兔子！',
      luckyTip: '抬头看天空！金雕不用一直拍翅膀，会借着暖气流像风筝一样在云下盘旋呢！' },

    /* 5. 桉树考拉屋 */
    { id: 'koala', name: '考拉', en: 'Koala', zone: 'koala', cls: '哺乳纲', order: '双门齿目', family: '树袋熊科',
      habitat: '澳洲桉树林', status: '易危保护', dietType: '草食', food: '桉树嫩叶', active: '夜行', heightCm: 75, sizeLabel: '体长约 75 厘米',
      pattern: 'leaf', palette: ['#7F8685', '#4E7D5E', '#2E2B26'], traits: ['爱爬树', '夜行侠'],
      tag: '抱树小睡神', intro: '两只绒球大圆耳紧紧贴着桉树干，一天二十小时都在打盹，连做梦都在抱树。',
      fact: '考拉几乎不用喝水，它身体所需的水分大多来自每天啃下去的新鲜桉树叶！',
      luckyTip: '嘘——小声点！考拉吃桉树叶能量不高，多睡觉才能省力气呀！' },

    { id: 'sloth', name: '二趾树懒', en: 'Two-toed Sloth', zone: 'koala', cls: '哺乳纲', order: '披毛目', family: '树懒科',
      habitat: '热带雨林树冠', status: '自然常见', dietType: '草食', food: '树叶、嫩芽、果实', active: '夜行', heightCm: 65, sizeLabel: '体长约 65 厘米',
      pattern: 'leaf', palette: ['#857359', '#5A7F52', '#2E2B26'], traits: ['爱爬树', '夜行侠'],
      tag: '倒挂慢生活家', intro: '最喜欢四脚朝天挂在树枝上，连打个哈欠都像开了慢动作回放。',
      fact: '它毛发里住着绿色的微藻，让它远远看着像树上一团绿苔藓，自带隐身衣！',
      luckyTip: '树懒在陆地上走得很慢，但掉进水里反而是一名厉害的游泳健将呢！' },

    /* 6. 灵长树冠桥 */
    { id: 'goldenmonkey', name: '川金丝猴', en: 'Golden Snub-nosed Monkey', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '猴科',
      habitat: '高山阔叶与针叶林', status: '国家一级', dietType: '草食', food: '树叶、松萝、野果', active: '昼行', heightCm: 68, sizeLabel: '体长约 68 厘米',
      pattern: 'leaf', palette: ['#D4952E', '#5F93B8', '#2E2B26'], traits: ['爱爬树', '大尾巴'],
      tag: '蓝脸金毛精灵', intro: '淡蓝色的俏皮小脸配上阳光般的金色长毛，在林梢跳跃轻盈如风。',
      fact: '它们住在高冷雪山森林里，天冷时会几十只抱在一起挤成一团互相取暖！',
      luckyTip: '川金丝猴小小的仰鼻超可爱，在寒冷高山上也不容易被冻伤！' },

    { id: 'macaque', name: '猕猴', en: 'Macaque', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '猴科',
      habitat: '山地疏林与溪谷', status: '国家二级', dietType: '杂食', food: '野果、嫩叶、种子', active: '昼行', heightCm: 55, sizeLabel: '体长约 55 厘米',
      pattern: 'leaf', palette: ['#A6754A', '#D6B185', '#2E2B26'], traits: ['爱爬树', '会游泳'],
      tag: '表情模仿大师', intro: '机灵好动的小猴子，会剥水果皮、会做鬼脸，两腮还能存满小零食。',
      fact: '猕猴之间互相梳理毛发，其实就像好朋友拉拉手说“我喜欢你”！',
      luckyTip: '看看猕猴鼓鼓的腮帮子，那是它用来藏食物的天然小口袋！' },

    { id: 'chimp', name: '黑猩猩', en: 'Chimpanzee', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '人科',
      habitat: '非洲热带森林', status: '珍稀濒危', dietType: '杂食', food: '水果、坚果、嫩叶', active: '昼行', heightCm: 130, sizeLabel: '站高约 1.3 米',
      pattern: 'leaf', palette: ['#35302B', '#A8825E', '#627C4A'], traits: ['爱爬树'],
      tag: '工具发明家', intro: '眼神灵动聪明，会用手势表达心情，还能挑顺手的小树枝找零食。',
      fact: '黑猩猩会拿石头砸开硬壳坚果，还会把树叶揉成团当小海绵蘸水喝！',
      luckyTip: '黑猩猩是动物界超厉害的小小科学家，会自己挑工具解决问题！' },

    { id: 'orangutan', name: '红毛猩猩', en: 'Orangutan', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '人科',
      habitat: '热带雨林树冠', status: '珍稀濒危', dietType: '草食', food: '热带水果、嫩芽', active: '昼行', heightCm: 140, sizeLabel: '臂展可达 2 米',
      pattern: 'leaf', palette: ['#B2552B', '#617C46', '#2E2B26'], traits: ['爱爬树'],
      tag: '树冠筑床大师', intro: '披着长长红棕色绒毛，长手臂轻轻一伸就能优雅穿过整片树冠。',
      fact: '它每天晚上都会折新鲜树枝编一张柔软的新床，下雨还会顶片大叶子当雨伞！',
      luckyTip: '红毛猩猩每晚都自己搭一张崭新树枝吊床，从不睡旧床哦！' },

    { id: 'gibbon', name: '长臂猿', en: 'Gibbon', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '长臂猿科',
      habitat: '热带雨林高树冠', status: '国家一级', dietType: '草食', food: '鲜果、嫩叶、花朵', active: '昼行', heightCm: 60, sizeLabel: '手臂比身体还长',
      pattern: 'leaf', palette: ['#2E2B26', '#C9A44A', '#5D7D50'], traits: ['爱爬树'],
      tag: '树梢晨歌王', intro: '长长的双臂在树枝间交替一荡，就像森林里的体操飞人一样轻快。',
      fact: '每天清晨，长臂猿一家会一起放声合唱，嘹亮歌声能传出一两公里远！',
      luckyTip: '在树冠桥上听见清亮的“呜——哇——”合唱了吗？那是长臂猿在练歌！' },

    { id: 'lemur', name: '环尾狐猴', en: 'Ring-tailed Lemur', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '狐猴科',
      habitat: '干燥疏林与岩石坡', status: '珍稀濒危', dietType: '草食', food: '水果、树叶、花朵', active: '昼行', heightCm: 45, sizeLabel: '尾巴比身体还长',
      pattern: 'ring', palette: ['#8A857C', '#2E2B26', '#D8A83E'], traits: ['大尾巴', '黑白花纹', '爱爬树'],
      tag: '日光浴小旗手', intro: '高举着黑白相间的长环纹尾巴，迎着晨光盘腿张开双臂晒太阳。',
      fact: '走路时它把长尾巴竖成一面黑白小旗子，这样草丛里的同伴一眼就能找到它！',
      luckyTip: '早晨去灵长树冠桥，常能看到环尾狐猴盘腿坐着做“日光瑜伽”！' },

    { id: 'squirrelmonkey', name: '松鼠猴', en: 'Squirrel Monkey', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '卷尾猴科',
      habitat: '热带溪岸树林', status: '自然常见', dietType: '杂食', food: '水果、小昆虫', active: '昼行', heightCm: 32, sizeLabel: '身长仅约 32 厘米',
      pattern: 'leaf', palette: ['#CE9A37', '#6E8547', '#2E2B26'], traits: ['爱爬树', '大尾巴'],
      tag: '迷你树梢精灵', intro: '小巧玲珑得像小松鼠，长尾巴搭在肩上，成群结队在枝头轻跳。',
      fact: '别看它个子小，松鼠猴会发出二十多种不同叫声，像一群爱聊天的孩子！',
      luckyTip: '松鼠猴的大脑占体重比例在灵长类里可是名列前茅的聪明鬼！' },

    /* 7. 软萌牧场坡 */
    { id: 'alpaca', name: '羊驼', en: 'Alpaca', zone: 'farm', cls: '哺乳纲', order: '偶蹄目', family: '骆驼科',
      habitat: '高原阳光草场', status: '自然常见', dietType: '草食', food: '青草、干草', active: '昼行', heightCm: 145, sizeLabel: '抬头高约 1.45 米',
      pattern: 'leaf', palette: ['#D4BC96', '#7A8C58', '#2E2B26'], traits: ['大长腿'],
      tag: '软绵绵云朵', intro: '一身蓬松卷卷的软毛，修长脖子配呆萌表情，像朵会走路的云。',
      fact: '羊驼毛又轻又保暖，还不怎么扎皮肤，是大自然送来的天然毛衣原料！',
      luckyTip: '羊驼生气时才会轻轻吐口水，平时对温柔的小朋友超级友好哦！' },

    { id: 'sikadeer', name: '梅花鹿', en: 'Sika Deer', zone: 'farm', cls: '哺乳纲', order: '偶蹄目', family: '鹿科',
      habitat: '温带林缘草坡', status: '国家一级', dietType: '草食', food: '嫩草、树叶', active: '晨昏', heightCm: 105, sizeLabel: '肩高约 90 厘米',
      pattern: 'spot', palette: ['#B27446', '#E3D1B4', '#2E2B26'], traits: ['花纹高手', '奔跑健将'],
      tag: '落满梅花瓣', intro: '暖棕色的夏日毛皮上洒满白色梅花斑点，眼睛清澈温柔。',
      fact: '林间斑驳的阳光照在梅花鹿的白点上，能帮它完美藏进树影里不被发现！',
      luckyTip: '冬天梅花鹿换上厚厚的灰棕色冬毛，身上的小白点就会变淡藏起来！' },

    { id: 'mildeer', name: '麋鹿', en: 'Père David\'s Deer', zone: 'farm', cls: '哺乳纲', order: '偶蹄目', family: '鹿科',
      habitat: '湿润草泽平原', status: '国家一级', dietType: '草食', food: '水草、嫩叶', active: '昼行', heightCm: 130, sizeLabel: '肩高约 1.25 米',
      pattern: 'leaf', palette: ['#886949', '#64805A', '#2E2B26'], traits: ['会游泳', '大长腿'],
      tag: '传奇四不像', intro: '角似鹿、脸似马、蹄似牛、尾似驴，步履稳健，特别喜欢在水边散步。',
      fact: '麋鹿的蹄子又宽又大，踩在软软的泥地里也不容易陷进去，还会游泳！',
      luckyTip: '仔细找找麋鹿的角、脸、蹄、尾，看看古人为什么叫它“四不像”！' },

    { id: 'rabbit', name: '垂耳兔', en: 'Lop Rabbit', zone: 'farm', cls: '哺乳纲', order: '兔形目', family: '兔科',
      habitat: '草坡牧场', status: '自然常见', dietType: '草食', food: '干草、胡萝卜叶', active: '晨昏', heightCm: 28, sizeLabel: '身长约 28 厘米',
      pattern: 'leaf', palette: ['#C29F7C', '#DF9B9C', '#2E2B26'], traits: ['奔跑健将'],
      tag: '软耳小绒球', intro: '两只长耳朵软软地垂在脸颊边，小鼻子一抖一抖嗅着青草香。',
      fact: '兔子的门牙一辈子都在不停长长，所以每天都要咔嚓啃干草来磨牙！',
      luckyTip: '其实胡萝卜只是兔子的小甜点，牧草才是它每天的主食哦！' },

    { id: 'goat', name: '小山羊', en: 'Dwarf Goat', zone: 'farm', cls: '哺乳纲', order: '偶蹄目', family: '牛科',
      habitat: '丘陵与山地坡', status: '自然常见', dietType: '草食', food: '青草、灌木叶', active: '昼行', heightCm: 55, sizeLabel: '肩高约 55 厘米',
      pattern: 'paw', palette: ['#CEBFA8', '#879360', '#2E2B26'], traits: ['爱爬树'],
      tag: '平衡爬坡王', intro: '下巴一撮俏皮小胡子，四只小蹄子稳如泰山，爱往石头高处跳。',
      fact: '山羊的瞳孔是横着的长方形，转一转眼珠就能看清几乎一整圈的风景！',
      luckyTip: '凑近看看小山羊的眼睛，你会发现它的瞳孔竟然是横着的小长条！' },

    { id: 'guineapig', name: '豚鼠', en: 'Guinea Pig', zone: 'farm', cls: '哺乳纲', order: '啮齿目', family: '豚鼠科',
      habitat: '温和草坡', status: '自然常见', dietType: '草食', food: '干草、新鲜蔬菜', active: '昼行', heightCm: 22, sizeLabel: '身长约 22 厘米',
      pattern: 'paw', palette: ['#C48249', '#E8CEAA', '#2E2B26'], traits: [],
      tag: '咕咕爆米花', intro: '圆滚滚像一颗会跑的小土豆，没有尾巴，高兴时会发出轻柔的咕咕声。',
      fact: '豚鼠特别开心时会原地蹦起来扭一下身子，这个可爱动作叫「爆米花跳」！',
      luckyTip: '如果看见小豚鼠突然原地乱蹦，别担心，它正开心得不得了呢！' },

    { id: 'squirrel', name: '红松鼠', en: 'Red Squirrel', zone: 'farm', cls: '哺乳纲', order: '啮齿目', family: '松鼠科',
      habitat: '温带针阔叶树林', status: '自然常见', dietType: '杂食', food: '松子、坚果、浆果', active: '昼行', heightCm: 24, sizeLabel: '体长约 24 厘米（不含蓬松大尾）',
      pattern: 'leaf', palette: ['#B85D32', '#D4A14B', '#2E2B26'], traits: ['爱爬树', '大尾巴'],
      tag: '坚果藏宝大尾巴', intro: '举着一把比身子还蓬松的红棕色大尾巴，抱起小松果咔嚓咔嚓啃得特别香。',
      fact: '松鼠秋天会把坚果埋在好多小土坑里过冬，偶尔忘记的那几颗，春天就长成了小树苗！',
      luckyTip: '松鼠的大尾巴既是跳树时的降落伞，冬天睡觉还能盖在身上当小被子！' },

    { id: 'hedgehog', name: '刺猬', en: 'Hedgehog', zone: 'farm', cls: '哺乳纲', order: '真盲缺目', family: '猬科',
      habitat: '林缘灌丛与草坡', status: '自然常见', dietType: '杂食', food: '昆虫、蚯蚓、野果', active: '夜行', heightCm: 20, sizeLabel: '身长约 20 厘米',
      pattern: 'leaf', palette: ['#7A6855', '#C7A97C', '#2E2B26'], traits: ['夜行侠'],
      tag: '带刺小饭团', intro: '背上披着几千根硬硬的小刺，尖尖黑鼻头一耸一耸，害羞时就团成圆圆刺球。',
      fact: '刺猬身上的刺其实是由特别硬的毛变来的，刚出生的小刺猬刺是软软的，不会扎到妈妈！',
      luckyTip: '其实刺猬不背大苹果回家，它晚上最爱在草丛里呼哧呼哧找小虫子吃！' },

    /* 8. 红土跳跳原 */
    { id: 'kangaroo', name: '红大袋鼠', en: 'Red Kangaroo', zone: 'austral', cls: '哺乳纲', order: '双门齿目', family: '袋鼠科',
      habitat: '澳洲红土草原', status: '自然常见', dietType: '草食', food: '青草、灌木叶', active: '晨昏', heightCm: 165, sizeLabel: '站高约 1.65 米',
      pattern: 'paw', palette: ['#BD5439', '#D6A15C', '#2E2B26'], traits: ['大尾巴', '奔跑健将', '大长腿'],
      tag: '弹簧跳跳冠军', intro: '修长有力的后腿像装了大弹簧，粗壮尾巴既是平衡杆也是小板凳。',
      fact: '袋鼠妈妈胸前有温暖育儿袋，刚出生的宝宝只有一颗小花生那么大！',
      luckyTip: '红大袋鼠一蹦能跳出七八米远，差不多跨越两辆小汽车呢！' },

    { id: 'emu', name: '鸸鹋', en: 'Emu', zone: 'austral', cls: '鸟纲', order: '鹤鸵目', family: '鸸鹋科',
      habitat: '澳洲开阔疏林', status: '自然常见', dietType: '杂食', food: '嫩草、种子、浆果', active: '昼行', heightCm: 170, sizeLabel: '身高约 1.7 米',
      pattern: 'feather', palette: ['#74695A', '#C8894B', '#2E2B26'], traits: ['大长腿', '奔跑健将'],
      tag: '超级奶爸长腿鸟', intro: '羽毛蓬松柔软的大长腿鸟，虽然不会飞，迈开步子奔跑快得像一阵风。',
      fact: '在鸸鹋家里，是由鸸鹋爸爸独自孵蛋近两个月，还要一直带大宝宝！',
      luckyTip: '鸸鹋的蛋是深墨绿色的，像一颗圆圆的大宝石！' },

    { id: 'cockatoo', name: '葵花凤头鹦鹉', en: 'Sulphur-crested Cockatoo', zone: 'austral', cls: '鸟纲', order: '鹦形目', family: '凤头鹦鹉科',
      habitat: '澳洲桉树林地', status: '自然常见', dietType: '草食', food: '种子、坚果、果子', active: '昼行', heightCm: 48, sizeLabel: '身长约 48 厘米',
      pattern: 'feather', palette: ['#E0B234', '#2E2B26', '#7F9E84'], traits: ['彩色羽毛'],
      tag: '会跳舞的白云', intro: '浑身雪白，头顶竖着一簇亮黄色凤头羽冠，听到音乐还会跟着点头摇摆。',
      fact: '它开心或好奇时会把头顶的黄色小皇冠高高立起来，就像打开一把小折扇！',
      luckyTip: '快看它头顶那撮金黄羽冠，立起来就说明它对你充满好奇！' },

    /* 9. 阳光大草原 */
    { id: 'lion', name: '非洲狮', en: 'African Lion', zone: 'savanna', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '非洲稀树草原', status: '易危保护', dietType: '肉食', food: '鲜肉', active: '晨昏', heightCm: 120, sizeLabel: '肩高约 1.2 米，体长超 2 米',
      pattern: 'mane', palette: ['#D49B3E', '#B36B2C', '#2E2B26'], traits: ['奔跑健将'],
      tag: '阳光鬃毛大王', intro: '披着金灿灿的圆弧大鬃毛，威风凛凛地卧在阳光草坡上守护狮群。',
      fact: '狮群里其实大多由母狮配合捕猎，雄狮的吼声能传到八公里以外！',
      luckyTip: '非洲狮是猫科家族里唯一喜欢大家庭群居生活的成员哦！' },

    { id: 'zebra', name: '斑马', en: 'Plains Zebra', zone: 'savanna', cls: '哺乳纲', order: '奇蹄目', family: '马科',
      habitat: '非洲阳光草原', status: '自然常见', dietType: '草食', food: '青草、嫩枝', active: '昼行', heightCm: 140, sizeLabel: '肩高约 1.4 米',
      pattern: 'zebra', palette: ['#2E2B26', '#D4A13E', '#748246'], traits: ['黑白花纹', '花纹高手', '奔跑健将'],
      tag: '会奔跑的条纹画', intro: '一身流动的黑白条纹，成群奔跑时在草原上交织成眩目的线条波浪。',
      fact: '斑马的黑白条纹不仅能帮同伴互相辨认，还能让爱叮人的小飞虫看花眼！',
      luckyTip: '考考你：斑马到底是白底黑条纹，还是黑底白条纹？（答案：皮肤其实是黑色的！）' },

    { id: 'giraffe', name: '长颈鹿', en: 'Giraffe', zone: 'savanna', cls: '哺乳纲', order: '偶蹄目', family: '长颈鹿科',
      habitat: '非洲金合欢草原', status: '易危保护', dietType: '草食', food: '金合欢树叶', active: '昼行', heightCm: 500, sizeLabel: '身高可达 5 米！',
      pattern: 'spot', palette: ['#D4A24B', '#7C542B', '#2E2B26'], traits: ['大长腿', '花纹高手'],
      tag: '云端树梢品尝家', intro: '站直了足足五米高，长脖子像伸进云端的望远镜，树冠顶上最嫩的新叶轻松够到。',
      fact: '长颈鹿的脖子和我们人类一样只有 7 块颈椎骨，只是每一块都拉得超级长！',
      luckyTip: '站在长颈鹿旁边，4 个小朋友叠罗汉才差不多够到它的头顶！' },

    { id: 'elephant', name: '亚洲象', en: 'Asian Elephant', zone: 'savanna', cls: '哺乳纲', order: '长鼻目', family: '象科',
      habitat: '亚洲热带森林与草地', status: '国家一级', dietType: '草食', food: '青草、甘蔗、香蕉', active: '昼行', heightCm: 290, sizeLabel: '肩高约 2.9 米',
      pattern: 'paw', palette: ['#7F7A73', '#C9A96A', '#2E2B26'], traits: ['会游泳'],
      tag: '长鼻温柔巨人', intro: '长长的鼻子既能稳稳卷起粗树干，又能灵巧地拾起地上一颗小花生。',
      fact: '大象耳朵布满血管，热的时候扇一扇就像自带两把天然降温大蒲扇！',
      luckyTip: '大象用长鼻子吸水喷到背上洗澡，还会裹一层泥巴当防晒霜！' },

    { id: 'hippo', name: '河马', en: 'Hippopotamus', zone: 'savanna', cls: '哺乳纲', order: '偶蹄目', family: '河马科',
      habitat: '非洲河流与浅湖', status: '易危保护', dietType: '草食', food: '水草、岸边青草', active: '夜行', heightCm: 150, sizeLabel: '肩高约 1.5 米',
      pattern: 'wave', palette: ['#7B6C77', '#3E8799', '#2E2B26'], traits: ['会游泳', '夜行侠'],
      tag: '水底散步大王', intro: '白天惬意泡在清凉池水里，只露出圆眼睛、小耳朵和宽宽的鼻孔。',
      fact: '别看河马天天泡水，它其实不太会游泳，而是靠双脚在水底优雅地踮脚走！',
      luckyTip: '河马的皮肤会分泌粉红色的天然防晒保湿液，不怕大太阳晒伤！' },

    { id: 'rhino', name: '白犀', en: 'White Rhinoceros', zone: 'savanna', cls: '哺乳纲', order: '奇蹄目', family: '犀科',
      habitat: '非洲开阔草原', status: '珍稀保护', dietType: '草食', food: '矮草', active: '晨昏', heightCm: 175, sizeLabel: '肩高约 1.75 米',
      pattern: 'paw', palette: ['#8A857E', '#C4A566', '#2E2B26'], traits: ['奔跑健将'],
      tag: '温柔铠甲骑士', intro: '厚实皮肤折叠得像古朴盔甲，鼻梁高举双角，平时其实是个安静的吃草派。',
      fact: '犀牛角里没有骨头，它的成分其实和我们的手指甲、头发一样是角蛋白！',
      luckyTip: '白犀名字里的“白”其实来自“宽嘴巴”的误传，它宽嘴巴剪草特别快！' },

    { id: 'ostrich', name: '非洲鸵鸟', en: 'Ostrich', zone: 'savanna', cls: '鸟纲', order: '鸵鸟目', family: '鸵鸟科',
      habitat: '非洲草原与荒漠边缘', status: '自然常见', dietType: '杂食', food: '草籽、嫩叶、小虫', active: '昼行', heightCm: 240, sizeLabel: '身高可达 2.4 米',
      pattern: 'feather', palette: ['#35302B', '#D67C62', '#D8B77C'], traits: ['大长腿', '奔跑健将'],
      tag: '草原超级飞毛腿', intro: '世界上个头最大的鸟，每只脚只长两根大脚趾，跑起来比小汽车还快。',
      fact: '鸵鸟奔跑时一步能跨出三四米远，遇到危险并不会真的把头埋进沙子里哦！',
      luckyTip: '一颗鸵鸟蛋足有二十多颗鸡蛋那么重，是世界上最大的鸟蛋！' },

    { id: 'meerkat', name: '细尾獴', en: 'Meerkat', zone: 'savanna', cls: '哺乳纲', order: '食肉目', family: '獴科',
      habitat: '非洲南部干燥草原', status: '自然常见', dietType: '肉食', food: '昆虫、白蚁', active: '昼行', heightCm: 30, sizeLabel: '站立仅约 30 厘米',
      pattern: 'paw', palette: ['#C29F6D', '#2E2B26', '#D9B985'], traits: [],
      tag: '笔直小哨兵', intro: '每天轮流站在土丘高处笔直挺胸、左顾右盼，认真替全家人放哨。',
      fact: '放哨小獴有专门的“暗号密码”：看到天上老鹰和地上小蛇会发出完全不同的叫声！',
      luckyTip: '细尾獴眼周黑黑的圈就像天然太阳镜，大太阳下也不刺眼！' },

    { id: 'camel', name: '双峰骆驼', en: 'Bactrian Camel', zone: 'savanna', cls: '哺乳纲', order: '偶蹄目', family: '骆驼科',
      habitat: '亚洲戈壁与干旱草原', status: '自然常见', dietType: '草食', food: '干草、灌木枝、胡萝卜', active: '昼行', heightCm: 210, sizeLabel: '肩高约 2.1 米',
      pattern: 'paw', palette: ['#C69352', '#8B6842', '#2E2B26'], traits: ['大长腿'],
      tag: '沙漠双峰大船', intro: '背上顶着两座圆滚滚的大驼峰，长长睫毛眨呀眨，迈着稳稳的步伐不怕风沙。',
      fact: '驼峰里装的不是水，而是满满的能量脂肪，帮它在沙漠里走好远都不怕饿！',
      luckyTip: '骆驼有两排浓密长睫毛，还能把鼻孔紧紧闭上，大风沙来了也完全不怕！' },

    /* 10. 清溪湿地湾 */
    { id: 'otter', name: '亚洲小爪水獭', en: 'Asian Small-clawed Otter', zone: 'wetland', cls: '哺乳纲', order: '食肉目', family: '鼬科',
      habitat: '清澈溪流与湿地', status: '国家二级', dietType: '肉食', food: '小鱼、螃蟹、贝类', active: '昼行', heightCm: 55, sizeLabel: '体长约 55 厘米',
      pattern: 'wave', palette: ['#7A5F46', '#2B8391', '#2E2B26'], traits: ['会游泳', '大尾巴'],
      tag: '水花开心果', intro: '在水里翻着轻快跟头，仰躺着把小石头当玩具拍拍打打。',
      fact: '水獭家族在水面打盹时会牵着彼此的小手，这样就不会被水流冲散啦！',
      luckyTip: '水獭毛发密得像天然防水羽绒服，游完泳甩甩身子很快就干了！' },

    { id: 'seal', name: '斑海豹', en: 'Spotted Seal', zone: 'wetland', cls: '哺乳纲', order: '食肉目', family: '海豹科',
      habitat: '近海与清凉水湾', status: '国家一级', dietType: '肉食', food: '小鱼、鱿鱼', active: '昼行', heightCm: 150, sizeLabel: '体长约 1.5 米',
      pattern: 'wave', palette: ['#7E8C96', '#2B8391', '#2E2B26'], traits: ['会游泳', '花纹高手'],
      tag: '圆润小泳将', intro: '流线型圆滚滚身躯一滑入水就像灵巧小鱼雷，上岸就喜欢圆滚滚晒肚皮。',
      fact: '斑海豹长长的胡须超级灵敏，哪怕闭着眼睛也能靠水流震动找到小鱼游过的方向！',
      luckyTip: '陆地上斑海豹挪动时像毛毛虫一样一拱一拱的，可到了水里就是冠军！' },

    { id: 'crocmonitor', name: '泽巨蜥', en: 'Water Monitor', zone: 'wetland', cls: '爬行纲', order: '有鳞目', family: '巨蜥科',
      habitat: '热带水岸与红树林', status: '国家一级', dietType: '肉食', food: '鱼类、螃蟹、蛋', active: '昼行', heightCm: 180, sizeLabel: '全长可达 1.8 米',
      pattern: 'scale', palette: ['#4F5642', '#2E7D6F', '#C7B668'], traits: ['会游泳', '大尾巴'],
      tag: '会划桨的大蜥蜴', intro: '身披细密鳞甲的游泳健将，长尾巴在水里左右摆动像一支强力船桨。',
      fact: '它不停吞吐分叉的长舌头，其实是在收集空气里的气味粒子来“闻”方向！',
      luckyTip: '泽巨蜥不仅会游泳，受到惊吓时还能蹭蹭爬上岸边大树呢！' },

    { id: 'penguin', name: '斑嘴环企鹅', en: 'African Penguin', zone: 'wetland', cls: '鸟纲', order: '企鹅目', family: '企鹅科',
      habitat: '温暖海岸与岩礁', status: '珍稀濒危', dietType: '肉食', food: '小鱼、乌贼、磷虾', active: '昼行', heightCm: 65, sizeLabel: '身高约 65 厘米',
      pattern: 'wave', palette: ['#2E2B26', '#2B8391', '#D48A7E'], traits: ['会游泳', '黑白花纹'],
      tag: '怕热的小绅士', intro: '穿着笔挺黑白小燕尾服，走起路来左右摇摆，一跳进水里就变成灵巧小飞箭。',
      fact: '它不住在冰天雪地的南极，老家在温暖的非洲海岸，眼睛上方粉红的小皮肤还能帮忙散热！',
      luckyTip: '企鹅的翅膀变成了结实的小船桨，虽然不能飞上天，却能在水里飞快“飞翔”！' },

    { id: 'capybara', name: '水豚', en: 'Capybara', zone: 'wetland', cls: '哺乳纲', order: '啮齿目', family: '豚鼠科',
      habitat: '热带水岸与湿润草滩', status: '自然常见', dietType: '草食', food: '水草、青草、树皮、瓜果', active: '昼行', heightCm: 120, sizeLabel: '体长约 1.2 米',
      pattern: 'wave', palette: ['#9B724C', '#2B8391', '#2E2B26'], traits: ['会游泳'],
      tag: '佛系泡汤大师', intro: '顶着圆润的方块脑袋，总是一副波澜不惊的淡定模样，泡在清凉浅水里发呆就是头等大事。',
      fact: '水豚是世界上体型最大的啮齿动物，脚趾间长着半蹼，潜水憋气最多能坚持整整五分钟！',
      luckyTip: '水豚脾气超级好，小鸟、小乌龟甚至小猴子都爱趴在它宽宽的背上一起晒太阳！' },

    /* 11. 星月天鹅湖 */
    { id: 'swan', name: '疣鼻天鹅', en: 'Mute Swan', zone: 'lake', cls: '鸟纲', order: '雁形目', family: '鸭科',
      habitat: '清澈湖泊与湿地', status: '国家二级', dietType: '草食', food: '水草、嫩茎', active: '昼行', heightCm: 145, sizeLabel: '全长约 1.45 米',
      pattern: 'wave', palette: ['#267399', '#D98634', '#2E2B26'], traits: ['会游泳'],
      tag: '星月湖芭蕾', intro: '洁白羽翼微微蓬起，优雅的 S 形长颈倒映在清澈湖面如画一般。',
      fact: '小天鹅刚孵出来时披着灰扑扑的绒毛，等长大了才会换上一身雪白羽毛！',
      luckyTip: '天鹅爸爸妈妈特别温柔，有时还会让走累的小天鹅爬到背上乘船呢！' },

    { id: 'mandarinduck', name: '鸳鸯', en: 'Mandarin Duck', zone: 'lake', cls: '鸟纲', order: '雁形目', family: '鸭科',
      habitat: '溪流与静谧林湖', status: '国家二级', dietType: '杂食', food: '橡果、种子、水草', active: '昼行', heightCm: 42, sizeLabel: '身长约 42 厘米',
      pattern: 'wave', palette: ['#C86B2C', '#2E836B', '#2E2B26'], traits: ['彩色羽毛', '会游泳'],
      tag: '彩翼小帆船', intro: '披着橙金与翡翠色羽毛的小水鸟，背上两片翘起的帆羽宛如风帆。',
      fact: '鸳鸯把窝筑在高高的树洞里，小宝宝出生后第一课就是勇敢从树洞跳进水里！',
      luckyTip: '只有鸳鸯哥哥穿着彩色礼服，鸳鸯姐姐穿素雅灰棕衣是为了孵蛋时更好隐身！' },

    { id: 'pelican', name: '白鹈鹕', en: 'Great White Pelican', zone: 'lake', cls: '鸟纲', order: '鹈形目', family: '鹈鹕科',
      habitat: '开阔湖泊与水湾', status: '国家二级', dietType: '肉食', food: '鲜鱼', active: '昼行', heightCm: 155, sizeLabel: '翼展超过 2.5 米',
      pattern: 'wave', palette: ['#D4A545', '#2A789B', '#2E2B26'], traits: ['会游泳'],
      tag: '自带大渔网', intro: '长长的嘴巴下面挂着一只柔软有弹性的金黄大喉囊，捕鱼一舀一个准。',
      fact: '白鹈鹕捕鱼懂得团队协作，大家会排成半圆把小鱼一起往浅水边赶！',
      luckyTip: '鹈鹕的大喉囊能装下好几升水，像一个小号渔网，把水挤出去就留下小鱼啦！' },

    { id: 'blackswan', name: '黑天鹅', en: 'Black Swan', zone: 'lake', cls: '鸟纲', order: '雁形目', family: '鸭科',
      habitat: '湖泊与宁静水湾', status: '自然常见', dietType: '草食', food: '水草、浮萍', active: '昼行', heightCm: 130, sizeLabel: '全长约 1.3 米',
      pattern: 'wave', palette: ['#2E2B26', '#C9443B', '#2A789B'], traits: ['会游泳'],
      tag: '红嘴墨羽舞者', intro: '通身如丝绒般乌黑发亮，偏偏配了一张鲜艳的红嘴，展翅时藏着洁白飞羽。',
      fact: '黑天鹅爸爸和妈妈会轮流坐窝孵蛋，另一位就在旁边寸步不离地站岗！',
      luckyTip: '当黑天鹅张开翅膀准备起飞时，你会惊喜发现它翅膀内侧藏着雪白羽毛！' },

    /* 12. 雨林两爬馆 */
    { id: 'alligator', name: '扬子鳄', en: 'Chinese Alligator', zone: 'reptile', cls: '爬行纲', order: '鳄目', family: '鳄科',
      habitat: '长江流域湿地水塘', status: '国家一级', dietType: '肉食', food: '螺类、鱼虾', active: '晨昏', heightCm: 150, sizeLabel: '体长约 1.5 米',
      pattern: 'scale', palette: ['#4F643E', '#9BA364', '#2E2B26'], traits: ['会游泳'],
      tag: '温和活化石', intro: '中国特有的娇小型鳄鱼，披着整齐骨鳞，静静浮在水面像一段浮木。',
      fact: '鳄鱼家族和远古恐龙做过邻居，已经在地球上安稳生活了两亿多年！',
      luckyTip: '扬子鳄在冬天会钻进自己挖的地下洞穴冬眠，脾气比热带大鳄鱼温和多啦！' },

    { id: 'python', name: '缅甸蟒', en: 'Burmese Python', zone: 'reptile', cls: '爬行纲', order: '有鳞目', family: '蟒科',
      habitat: '热带森林与水边', status: '国家一级', dietType: '肉食', food: '小型动物', active: '夜行', heightCm: 320, sizeLabel: '体长可达 3 米以上',
      pattern: 'scale', palette: ['#B99555', '#5C6E42', '#2E2B26'], traits: ['花纹高手', '会游泳', '夜行侠'],
      tag: '几何花毯行者', intro: '没有脚却能借着腹部鳞片无声前行，背上拼接般的褐色花纹像精致拼布。',
      fact: '每当身体长大了，它就会把整张旧皮像脱袜子一样完整蜕下来换上新衣！',
      luckyTip: '蟒蛇没有毒牙，它是靠强壮身躯温柔包裹来捉住猎物的！' },

    { id: 'tortoise', name: '亚达伯拉象龟', en: 'Aldabra Giant Tortoise', zone: 'reptile', cls: '爬行纲', order: '龟鳖目', family: '陆龟科',
      habitat: '温暖海岛草地', status: '易危保护', dietType: '草食', food: '青草、多汁叶片', active: '昼行', heightCm: 105, sizeLabel: '背甲长约 1 米',
      pattern: 'scale', palette: ['#6D5E46', '#728A52', '#2E2B26'], traits: [],
      tag: '百年慢老寿星', intro: '背着圆拱形厚实大甲壳，步伐稳重得像一位走过百年时光的老爷爷。',
      fact: '象龟的龟壳和它的肋骨长在一起，是永远脱不下来的随身小房子，能活超过一百岁！',
      luckyTip: '轻声和象龟老爷爷打招呼吧，它可能已经看过一百多次春夏秋冬啦！' },

    { id: 'chameleon', name: '高冠变色龙', en: 'Veiled Chameleon', zone: 'reptile', cls: '爬行纲', order: '有鳞目', family: '避役科',
      habitat: '热带灌木树枝', status: '自然常见', dietType: '肉食', food: '蟋蟀、小飞虫', active: '昼行', heightCm: 45, sizeLabel: '全长约 45 厘米',
      pattern: 'scale', palette: ['#588F49', '#D6AE3C', '#2E2B26'], traits: ['爱爬树', '花纹高手'],
      tag: '调色盘魔术师', intro: '头顶俏皮小高帽，两只小圆眼可以各自独立转动，同时看前后左右。',
      fact: '变色龙换颜色不只是为了伪装，开心、紧张或晒太阳时都会切换不同色彩！',
      luckyTip: '它的舌头比自己身子还长，弹出抓虫只需要眨眼十分之一的时间！' },

    { id: 'treefrog', name: '红眼树蛙', en: 'Red-eyed Tree Frog', zone: 'reptile', cls: '两栖纲', order: '无尾目', family: '树蛙科',
      habitat: '热带雨林叶片', status: '自然常见', dietType: '肉食', food: '小飞虫', active: '夜行', heightCm: 7, sizeLabel: '身长仅约 7 厘米',
      pattern: 'leaf', palette: ['#4A9648', '#C84336', '#D49A30'], traits: ['爱爬树', '夜行侠'],
      tag: '吸盘叶片精灵', intro: '翠绿小身子配亮红大眼睛，白天贴在绿叶背面闭眼藏起来，晚上才出动。',
      fact: '它脚趾尖带着软软的粘性小吸盘，哪怕在光滑竖直的玻璃上也能稳稳爬行！',
      luckyTip: '找找雨林馆宽大的绿叶片背面，红眼树蛙正闭着眼睛在上面午睡呢！' },

    { id: 'kingsnake', name: '眼镜王蛇', en: 'King Cobra', zone: 'reptile', cls: '爬行纲', order: '有鳞目', family: '眼镜蛇科',
      habitat: '热带密林溪边', status: '易危保护', dietType: '肉食', food: '其他小型蛇类', active: '昼行', heightCm: 300, sizeLabel: '体长可达 3 米以上',
      pattern: 'scale', palette: ['#5E5738', '#C7B05A', '#2E2B26'], traits: ['会游泳'],
      tag: '立身林间王者', intro: '竖起前半身撑开颈部鳞片时格外威严，是玻璃展窗里最受尊敬的神秘邻居。',
      fact: '眼镜王蛇妈妈非常特别，它会用落叶堆起一座小巢并守护蛇蛋直到宝宝孵化！',
      luckyTip: '眼镜王蛇隔着厚厚的安全玻璃观察最放心，它是唯一会自己筑巢孵蛋的蛇！' },

    /* 扩充第 1 批：高地补强（竹谷 + 虎豹岭） */
    { id: 'takin', name: '羚牛', en: 'Sichuan Takin', zone: 'panda', cls: '哺乳纲', order: '偶蹄目', family: '牛科',
      habitat: '亚洲高山岩壁', status: '国家一级', dietType: '草食', food: '树叶、青草、竹叶', active: '晨昏', heightCm: 170, sizeLabel: '体长约 1.7 米',
      pattern: 'mane', palette: ['#B8862F', '#2E2B26', '#6F8245'], traits: ['金毛披风', '爱爬岩壁', '群居'],
      tag: '六不像金毛', intro: '一身金黄色长毛，脸像牛、角像羚、背像熊，站在岩壁上远看像挂了件披风。',
      fact: '它爬陡坡时前腿比后腿更发达，走在几乎垂直的岩壁上也不打滑！',
      luckyTip: '猜猜它为什么被叫作「六不像」？点开卡片看看它到底像哪六种动物！' },

    { id: 'snowleopard', name: '雪豹', en: 'Snow Leopard', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '高山雪线与裸岩', status: '国家一级', dietType: '肉食', food: '岩羊、高原兔', active: '晨昏', heightCm: 115, sizeLabel: '体长约 1.15 米（尾长近 1 米）',
      pattern: 'spot', palette: ['#8B99A6', '#2E2B26', '#C8A96A'], traits: ['大尾巴', '花纹高手', '雪山健将'],
      tag: '雪山大尾幽灵', intro: '灰白厚毛上撒满黑色梅花斑，拖着一条又粗又长的毛绒大尾巴，在雪峰岩崖间悄悄穿行。',
      fact: '它天冷睡觉时会把长尾巴当围巾盖住鼻子，一跃还能轻松跳出十几米远！',
      luckyTip: '雪豹这么霸气的大猫其实不会像狮子一样大吼，点开卡片听听它怎么打招呼！' },

    { id: 'cloudedleopard', name: '云豹', en: 'Clouded Leopard', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '亚热带密林树冠', status: '国家一级', dietType: '肉食', food: '松鼠、鸟类、小型哺乳动物', active: '夜行', heightCm: 90, sizeLabel: '体长约 90 厘米',
      pattern: 'spot', palette: ['#B87846', '#2E2B26', '#D4A54C'], traits: ['爱爬树', '花纹高手', '夜行侠'],
      tag: '云朵斑爬树侠', intro: '金褐毛皮上铺满大片云朵般的深色斑纹，长尾巴一摆就能在树枝间轻巧飞跃。',
      fact: '它的后脚踝能翻转几乎一百八十度，不仅会倒挂在树枝上，还能头朝下直接冲下大树！',
      luckyTip: '你知道哪种猫科动物按体型比例牙齿最长、还能头朝下跑下树吗？点开看看！' },

    { id: 'brownbear', name: '棕熊', en: 'Brown Bear', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '熊科',
      habitat: '寒温带森林与山地溪流', status: '国家二级', dietType: '杂食', food: '浆果、坚果、鲜鱼、蜂蜜', active: '晨昏', heightCm: 220, sizeLabel: '站立身高可达 2.2 米',
      pattern: 'mane', palette: ['#7A4E32', '#2E2B26', '#C99652'], traits: ['会游泳', '奔跑健将'],
      tag: '肩背大块头', intro: '披着厚实棕褐长毛，肩背隆起一大块结实肌肉，站起来比大人还要高出一截。',
      fact: '别看它圆滚滚的，短跑冲刺比奥运短跑冠军还快，秋天还会拼命吃浆果和鱼囤脂肪过冬！',
      luckyTip: '冬天来临前棕熊为什么每天都在不停吃东西？点开卡片找找冬眠的小秘密！' },

    { id: 'jaguar', name: '美洲豹', en: 'Jaguar', zone: 'beast', cls: '哺乳纲', order: '食肉目', family: '猫科',
      habitat: '热带雨林与河岸湿地', status: '珍稀保护', dietType: '肉食', food: '鲜肉、鱼类、龟类', active: '晨昏', heightCm: 160, sizeLabel: '体长约 1.6 米',
      pattern: 'spot', palette: ['#C98A36', '#2E2B26', '#B35B2E'], traits: ['会游泳', '花纹高手', '爱爬树'],
      tag: '雨林游泳大猫', intro: '脑袋宽大、身躯格外结实，金黄皮毛上的大圆斑中间还点缀着一两颗小黑点。',
      fact: '它是猫科里咬合力最强的猛将，而且一点也不怕水，最爱潜进雨林河里抓鱼和游泳！',
      luckyTip: '美洲豹和金钱豹长得像双胞胎，怎样一眼分清它们？点开看看圆斑里的小黑点！' },

    /* 扩充第 2 批：狼谷 + 灵长 */
    { id: 'arcticfox', name: '北极狐', en: 'Arctic Fox', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '犬科',
      habitat: '北极苔原与雪地', status: '自然常见', dietType: '杂食', food: '旅鼠、海鸟、浆果', active: '晨昏', heightCm: 55, sizeLabel: '体长约 55 厘米（尾长约 30 厘米）',
      pattern: 'mane', palette: ['#8B9EAE', '#2E2B26', '#A89684'], traits: ['大尾巴', '雪地变装', '奔跑健将'],
      tag: '雪地毛球小狐', intro: '冬天披着一身雪白厚绒毛，夏天换成灰褐色短衣，拖着一条蓬松得像毛线团的大尾巴。',
      fact: '它的脚底也长满厚厚的绒毛，就像自带防滑雪地靴，踩在零下几十度的冰面上也不会冻脚！',
      luckyTip: '北极狐一年会换两套不同颜色的衣服来藏身，点开看看它冬天和夏天分别穿什么颜色！' },

    { id: 'fennecfox', name: '耳廓狐', en: 'Fennec Fox', zone: 'wolf', cls: '哺乳纲', order: '食肉目', family: '犬科',
      habitat: '北非沙漠与沙丘', status: '自然常见', dietType: '杂食', food: '昆虫、小型蜥蜴、沙漠果子', active: '夜行', heightCm: 35, sizeLabel: '体长约 35 厘米（耳长可达 15 厘米）',
      pattern: 'paw', palette: ['#CFA363', '#2E2B26', '#9C8770'], traits: ['大耳朵', '夜行侠', '大尾巴'],
      tag: '沙漠大耳精灵', intro: '世界上个头最小的狐狸，偏偏顶着一对快赶上身子一半长的大耳朵，像两把可爱小雷达。',
      fact: '它的大耳朵不只能听见沙子底下小虫爬动的细微声音，还能像小扇子一样帮身体散掉沙漠的热气！',
      luckyTip: '猜猜耳廓狐的大耳朵除了听声音还有什么妙用？点开卡片揭晓沙漠降温小秘密！' },

    { id: 'porcupine', name: '豪猪', en: 'Crested Porcupine', zone: 'wolf', cls: '哺乳纲', order: '啮齿目', family: '豪猪科',
      habitat: '干燥丘陵与灌木岩地', status: '自然常见', dietType: '草食', food: '树根、树皮、块茎、野果', active: '夜行', heightCm: 75, sizeLabel: '体长约 75 厘米',
      pattern: 'stripe', palette: ['#8C7B6B', '#2E2B26', '#C9A35E'], traits: ['黑白花纹', '夜行侠', '自带棘刺'],
      tag: '沙沙长刺卫士', intro: '背上披着一排排黑白相间的细长棘刺，走起路来尾巴上的空心刺还会发出沙沙响声。',
      fact: '豪猪其实并不会把刺像飞镖一样发射出去，遇到危险时会把刺全部竖起并倒退着吓退对手！',
      luckyTip: '很多人都以为豪猪会把长刺射出来，真相真的是这样吗？点开卡片找找答案！' },

    { id: 'mandrill', name: '山魈', en: 'Mandrill', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '猴科',
      habitat: '非洲热带雨林林下', status: '易危保护', dietType: '杂食', food: '水果、嫩叶、种子、昆虫', active: '昼行', heightCm: 80, sizeLabel: '体长约 80 厘米',
      pattern: 'stripe', palette: ['#C25238', '#5E7A4B', '#2E2B26'], traits: ['彩色脸谱', '爱爬树', '群居'],
      tag: '彩绘大脸猴王', intro: '脸上像画了鲜艳的蓝红两色彩绘，配着通红的长鼻子，是猴科家族里个头最大的一位。',
      fact: '山魈脸上的颜色越鲜艳，往往说明它在猴群里越威风，开心或激动时颜色还会变得更亮呢！',
      luckyTip: '山魈脸上天然自带蓝红彩绘面具，点开看看它为什么被叫做猴科里的大个子！' },

    { id: 'baboon', name: '阿拉伯狒狒', en: 'Hamadryas Baboon', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '猴科',
      habitat: '干旱高原与岩石峭壁', status: '自然常见', dietType: '杂食', food: '草籽、树根、野果、昆虫', active: '昼行', heightCm: 75, sizeLabel: '体长约 75 厘米',
      pattern: 'mane', palette: ['#B86B58', '#C9A462', '#2E2B26'], traits: ['银白披风', '群居', '爱爬岩壁'],
      tag: '银毛斗篷首领', intro: '公狒狒肩背披着一圈蓬松的银白色长毛，远看像穿着帅气斗篷，脸蛋却是粉红色的。',
      fact: '晚上它们会成群结队爬上陡峭的悬崖岩壁睡觉，这样地上爱偷袭的大猛兽就爬不上来啦！',
      luckyTip: '阿拉伯狒狒晚上不睡树上也不睡地上，猜猜它把卧室选在哪里？点开卡片看看！' },

    /* 扩充第 3 批：林冠 + 牧场 */
    { id: 'spidermonkey', name: '黑掌蜘蛛猴', en: 'Black-handed Spider Monkey', zone: 'primate', cls: '哺乳纲', order: '灵长目', family: '蜘蛛猴科',
      habitat: '中美洲热带雨林树冠', status: '珍稀濒危', dietType: '草食', food: '熟果、嫩叶、花朵、种子', active: '昼行', heightCm: 55, sizeLabel: '体长约 55 厘米（尾长可达 80 厘米）',
      pattern: 'ring', palette: ['#5D7246', '#C89B4C', '#2E2B26'], traits: ['长尾巴', '爱爬树', '群居'],
      tag: '树冠五手飞侠', intro: '四肢细长灵活，黑黑的小手像戴了手套，长尾巴卷住树枝一荡就像在树冠间飞翔。',
      fact: '它的长尾巴比身子还长，尾尖内侧有防滑纹路，能像第五只手一样稳稳勾住树枝！',
      luckyTip: '黑掌蜘蛛猴挂在树枝上腾出双手摘果子靠的是什么秘密武器？点开卡片看看！' },

    { id: 'hornbill', name: '双角犀鸟', en: 'Great Hornbill', zone: 'birds', cls: '鸟纲', order: '犀鸟目', family: '犀鸟科',
      habitat: '热带雨林高大乔木', status: '易危保护', dietType: '杂食', food: '无花果、野果、昆虫、小蜥蜴', active: '昼行', heightCm: 110, sizeLabel: '全长约 1.1 米（翼展可达 1.5 米）',
      pattern: 'feather', palette: ['#C9973E', '#5E7548', '#2E2B26'], traits: ['大嘴巴', '彩色羽毛', '会飞翔'],
      tag: '雨林头盔大嘴', intro: '弯弯的大嘴上方顶着一块亮黄色大盔突，像戴了顶威风头盔，扇起翅膀呼呼带风。',
      fact: '育雏时犀鸟妈妈会把树洞口用泥封起来，只留一道小缝，全靠爸爸每天飞回来递果子！',
      luckyTip: '双角犀鸟妈妈孵蛋为什么要把树洞门封得严严实实？点开卡片揭晓暖心护娃故事！' },

    { id: 'toucan', name: '托哥巨嘴鸟', en: 'Toco Toucan', zone: 'birds', cls: '鸟纲', order: '䴕形目', family: '巨嘴鸟科',
      habitat: '南美热带雨林与疏林', status: '自然常见', dietType: '杂食', food: '热带水果、浆果、昆虫', active: '昼行', heightCm: 60, sizeLabel: '全长约 60 厘米（嘴长约 20 厘米）',
      pattern: 'feather', palette: ['#D27F2E', '#C85332', '#2E2B26'], traits: ['大嘴巴', '彩色羽毛', '爱爬树'],
      tag: '空心橘嘴酷鸟', intro: '乌黑羽毛配上亮眼橘黄色大嘴，嘴巴快有身子三分之一长，看起来像拿着一把大彩勺。',
      fact: '它的大嘴看着沉甸甸，其实里面是蜂窝状空心骨架，轻巧得一点也不会把脑袋坠下去！',
      luckyTip: '托哥巨嘴鸟顶着比脑袋还长的大橘嘴，为什么不会一头栽下去？点开卡片找秘密！' },

    { id: 'binturong', name: '熊狸', en: 'Binturong', zone: 'koala', cls: '哺乳纲', order: '食肉目', family: '灵猫科',
      habitat: '东南亚热带雨林树冠', status: '国家一级', dietType: '杂食', food: '无花果、野果、嫩叶、小虫', active: '夜行', heightCm: 80, sizeLabel: '体长约 80 厘米（尾长约 75 厘米）',
      pattern: 'mane', palette: ['#5D7048', '#857158', '#2E2B26'], traits: ['大尾巴', '爱爬树', '夜行侠'],
      tag: '爆米花味毛团', intro: '蓬松黑棕长毛加上圆圆小耳朵，身子像只毛绒小黑熊，尾巴却能稳稳卷住高树枝。',
      fact: '它身上会散发出一股甜甜的黄油爆米花味，那是它留在树枝上和同伴打招呼的气味名片！',
      luckyTip: '动物园里居然有一种闻起来像热腾腾爆米花的小动物？点开卡片认识它！' },

    { id: 'sheep', name: '绵羊', en: 'Sheep', zone: 'farm', cls: '哺乳纲', order: '偶蹄目', family: '牛科',
      habitat: '温暖牧场与青草坡', status: '自然常见', dietType: '草食', food: '青草、干草、三叶草', active: '昼行', heightCm: 90, sizeLabel: '肩高约 80 厘米（体长约 1.2 米）',
      pattern: 'wave', palette: ['#6F8F53', '#C9A258', '#2E2B26'], traits: ['卷毛云朵', '群居'],
      tag: '软绵绵毛衣团', intro: '披着一身厚实又蓬松的卷卷白毛，远看像一朵落在牧场草坡上会吃草的小白云。',
      fact: '它的黑瞳孔是横着的长方形，低头专心啃青草时不用抬头也能看清四周三百度的动静！',
      luckyTip: '绵羊的眼睛里藏着一个奇妙的几何形状，帮它边吃草边放哨，点开看看是什么！' },

    /* 扩充第 4 批：牧场 + 红土原 */
    { id: 'donkey', name: '迷你驴', en: 'Miniature Donkey', zone: 'farm', cls: '哺乳纲', order: '奇蹄目', family: '马科',
      habitat: '温暖牧场与干爽草坡', status: '自然常见', dietType: '草食', food: '干草、青草、胡萝卜', active: '昼行', heightCm: 85, sizeLabel: '肩高约 85 厘米',
      pattern: 'paw', palette: ['#9A8672', '#C9A258', '#2E2B26'], traits: ['大耳朵', '群居'],
      tag: '长耳白睫毛', intro: '个子小小的比小马驹还娇巧，耳朵特别长，眼睛周围像画了一圈软萌的白睫毛。',
      fact: '它的大长耳朵不仅能听见几公里外的叫声，还能像小扇子一样帮身体散掉多余热气！',
      luckyTip: '迷你驴的大长耳朵除了听远处动静，天热时还有什么妙用？点开卡片看看！' },

    { id: 'pony', name: '设特兰矮马', en: 'Shetland Pony', zone: 'farm', cls: '哺乳纲', order: '奇蹄目', family: '马科',
      habitat: '海风牧场与草甸', status: '自然常见', dietType: '草食', food: '青草、干草、燕麦', active: '昼行', heightCm: 100, sizeLabel: '肩高约 95 厘米',
      pattern: 'mane', palette: ['#B35D36', '#C9964B', '#2E2B26'], traits: ['蓬松鬃毛', '奔跑健将'],
      tag: '瀑布鬃毛小马', intro: '只有小朋友那么高的矮萌小马，四条小短腿结实有力，长长的鬃毛像瀑布一样垂下来。',
      fact: '别看它个子娇小，按体型比例算，它是马家族里力气最惊人的大力士之一，冬天还会长双层厚毛！',
      luckyTip: '只有小朋友高的设特兰矮马，为什么不怕海岛的寒风大雪？点开卡片找秘密！' },

    { id: 'pig', name: '小香猪', en: 'Mini Pig', zone: 'farm', cls: '哺乳纲', order: '偶蹄目', family: '猪科',
      habitat: '温暖牧场与树荫草地', status: '自然常见', dietType: '杂食', food: '青菜、红薯、瓜果、谷物', active: '昼行', heightCm: 45, sizeLabel: '体长约 55 厘米（肩高约 40 厘米）',
      pattern: 'spot', palette: ['#6F8F53', '#C9A258', '#2E2B26'], traits: ['黑白花纹', '爱干净'],
      tag: '软鼻拱土萌宝', intro: '圆滚滚的小身子配着一个软乎乎的大圆鼻盘，摇着细细小尾巴，总爱低头到处拱土找吃的。',
      fact: '很多人以为小猪很邋遢，其实它超级爱干净，而且聪明得能听懂口令、记住自己的名字！',
      luckyTip: '小香猪老是拿圆圆的软鼻子到处拱呀拱，它到底在找什么宝贝？点开卡片看看！' },

    { id: 'wallaby', name: '沙袋鼠', en: 'Wallaby', zone: 'austral', cls: '哺乳纲', order: '双门齿目', family: '袋鼠科',
      habitat: '澳洲灌木林与红土原', status: '自然常见', dietType: '草食', food: '青草、嫩叶、树皮、根茎', active: '晨昏', heightCm: 75, sizeLabel: '站立身高约 75 厘米',
      pattern: 'paw', palette: ['#B55638', '#D49A42', '#2E2B26'], traits: ['大尾巴', '奔跑健将', '育儿袋'],
      tag: '迷你弹簧跳将', intro: '红大袋鼠的娇小迷你版，两条后腿结实有力，长尾巴往地上一撑当支架，蹦跳起来更轻巧。',
      fact: '它和袋鼠一样肚皮上有暖暖的育儿袋，在密密麻麻的灌木丛里转弯跳跃比大袋鼠还灵活！',
      luckyTip: '沙袋鼠和大袋鼠长得像亲兄弟，怎么一眼分清谁是谁？点开卡片找找身材密码！' },

    { id: 'wombat', name: '袋熊', en: 'Common Wombat', zone: 'austral', cls: '哺乳纲', order: '双门齿目', family: '袋熊科',
      habitat: '澳洲草坡与地下洞穴', status: '自然常见', dietType: '草食', food: '青草、树根、树皮、苔藓', active: '夜行', heightCm: 90, sizeLabel: '体长约 90 厘米',
      pattern: 'paw', palette: ['#A65638', '#C99A4E', '#2E2B26'], traits: ['挖洞高手', '夜行侠', '育儿袋'],
      tag: '方块便便萌熊', intro: '四条小短腿配着圆滚滚的结实大屁股，长得像只憨憨小棕熊，其实是个超会挖洞的有袋萌宝。',
      fact: '袋熊是全世界唯一会拉出正方体小方块便便的动物，叠在石头上不会滚下来，用来标记领地！',
      luckyTip: '猜猜袋熊的育儿袋为什么是朝屁股方向开口的？点开卡片揭晓挖洞不进土的绝招！' }
  ];

  /* 计算卡片装帧主题（按动物纲与生态特征自动分化 4 种样式） */
  function deriveCardTheme(a) {
    if (a.cls === '鸟纲') {
      return a.zone === 'lake' ? 'aquatic-shore' : 'bird-canopy';
    }
    if (a.cls === '爬行纲' || a.cls === '两栖纲') {
      return 'reptile-tropic';
    }
    if (a.zone === 'lake' || a.zone === 'wetland') {
      return 'aquatic-shore';
    }
    return 'mammal-forest';
  }

  const ZONE_BY_ID = {};
  ZONES.forEach(function (z) { ZONE_BY_ID[z.id] = z; });

  const CLUSTER_BY_ID = {};
  CLUSTERS.forEach(function (c) { CLUSTER_BY_ID[c.id] = c; });

  const ANIMALS = RAW_ANIMALS.map(function (a) {
    const z = ZONE_BY_ID[a.zone];
    const hasArt = Boolean(KNOWN_ART[a.id]);
    return Object.assign({}, a, {
      zoneName: z ? z.name : '',
      clusterId: z ? z.cluster : 'highland',
      zoneAccent: z ? z.accent : '#2D6A4F',
      cardTheme: deriveCardTheme(a),
      hasArt: hasArt,
      artUrl: hasArt ? KNOWN_ART[a.id] : ('../studio/assets/animals/' + a.id + '.jpg')
    });
  });

  const ANIMAL_BY_ID = {};
  ANIMALS.forEach(function (a) { ANIMAL_BY_ID[a.id] = a; });

  function uniq(arr) {
    const seen = {}, out = [];
    arr.forEach(function (v) { if (!seen[v]) { seen[v] = 1; out.push(v); } });
    return out;
  }

  const CLASSES = uniq(ANIMALS.map(function (a) { return a.cls; })).map(function (c) {
    return { cls: c, count: ANIMALS.filter(function (a) { return a.cls === c; }).length };
  });

  const FAMILIES = uniq(ANIMALS.map(function (a) { return a.family; })).map(function (f) {
    const members = ANIMALS.filter(function (a) { return a.family === f; });
    return { family: f, cls: members[0].cls, order: members[0].order, count: members.length, members: members };
  });

  const TRAITS = [
    { id: 'all', label: '全部动物' },
    { id: '爱爬树', label: '爱爬树' },
    { id: '大尾巴', label: '大尾巴' },
    { id: '会游泳', label: '会游泳' },
    { id: '花纹高手', label: '花纹高手' },
    { id: '夜行侠', label: '夜行侠' },
    { id: '彩色羽毛', label: '彩色羽毛' },
    { id: '大长腿', label: '大长腿' },
    { id: '奔跑健将', label: '奔跑健将' }
  ];

  /* 通用：生成「Lucky 3D 软陶电子萌宠」高质感分层立体形象
     说明：若后续配置 window.LUCKY_MASCOT_IMG（如 '../studio/assets/mascot/lucky-guide.png'）则优先渲染 AI 3D 实图；
     未配置时直接渲染 3D 渐变分层形象，避免浏览器产生 404 控制台报错 */
  function luckyMascotHTML(size) {
    const sz = size || 84;
    if (typeof window !== 'undefined' && window.LUCKY_MASCOT_IMG) {
      return (
        '<div class="lucky-pet-visual" style="width:' + sz + 'px;height:' + sz + 'px" data-mascot-slot="lucky">' +
          '<img class="lucky-pet-real" src="' + window.LUCKY_MASCOT_IMG + '" alt="Lucky 导览萌宠">' +
        '</div>'
      );
    }
    return (
      '<div class="lucky-pet-visual" style="width:' + sz + 'px;height:' + sz + 'px" data-mascot-slot="lucky">' +
        '<svg class="lucky-pet-fallback" viewBox="0 0 120 120" width="' + sz + '" height="' + sz + '" role="img" aria-label="Lucky 小熊猫导览萌宠">' +
          '<defs>' +
            '<radialGradient id="lkHead" cx="38%" cy="30%" r="68%">' +
              '<stop offset="0%" stop-color="#F18D4E"/><stop offset="58%" stop-color="#D36330"/><stop offset="100%" stop-color="#9A3E1B"/>' +
            '</radialGradient>' +
            '<radialGradient id="lkBody" cx="40%" cy="28%" r="72%">' +
              '<stop offset="0%" stop-color="#E77B3E"/><stop offset="65%" stop-color="#BD5226"/><stop offset="100%" stop-color="#7E3114"/>' +
            '</radialGradient>' +
            '<radialGradient id="lkCream" cx="45%" cy="35%" r="65%">' +
              '<stop offset="0%" stop-color="#FFFDF8"/><stop offset="72%" stop-color="#F7EAD6"/><stop offset="100%" stop-color="#E1CBA8"/>' +
            '</radialGradient>' +
            '<radialGradient id="lkScarf" cx="35%" cy="30%" r="70%">' +
              '<stop offset="0%" stop-color="#58A878"/><stop offset="68%" stop-color="#2E7450"/><stop offset="100%" stop-color="#1E4D35"/>' +
            '</radialGradient>' +
            '<radialGradient id="lkShadow" cx="50%" cy="50%" r="50%">' +
              '<stop offset="0%" stop-color="#2A2018" stop-opacity=".26"/><stop offset="100%" stop-color="#2A2018" stop-opacity="0"/>' +
            '</radialGradient>' +
            '<linearGradient id="lkGloss" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#FFFFFF" stop-opacity=".46"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>' +
            '</linearGradient>' +
          '</defs>' +
          /* 软阴影 */
          '<ellipse cx="60" cy="108" rx="32" ry="7" fill="url(#lkShadow)"/>' +
          /* 蓬松九节环纹尾 */
          '<g class="lk-tail">' +
            '<path d="M77 92 C98 94 111 77 104 61 C99 49 83 54 78 69 Z" fill="url(#lkBody)"/>' +
            '<path d="M89 83 C97 80 103 73 102 66" stroke="#F7E7CF" stroke-width="5" stroke-linecap="round" fill="none" opacity=".88"/>' +
            '<path d="M83 89 C91 88 96 84 99 78" stroke="#4D2414" stroke-width="4.2" stroke-linecap="round" fill="none" opacity=".58"/>' +
          '</g>' +
          /* 圆润身体 + 挥手小爪 */
          '<ellipse cx="59" cy="87" rx="25" ry="20" fill="url(#lkBody)"/>' +
          '<ellipse cx="59" cy="91" rx="14" ry="12" fill="url(#lkCream)" opacity=".92"/>' +
          '<ellipse cx="44" cy="102" rx="8.5" ry="5.5" fill="#462519"/>' +
          '<ellipse cx="74" cy="102" rx="8.5" ry="5.5" fill="#462519"/>' +
          '<g class="lk-paw">' +
            '<ellipse cx="33" cy="82" rx="8" ry="6.2" transform="rotate(-28 33 82)" fill="#4A271A"/>' +
            '<circle cx="31" cy="81" r="2.2" fill="#F2C8B6" opacity=".6"/>' +
          '</g>' +
          '<ellipse cx="83" cy="86" rx="7.5" ry="5.8" transform="rotate(24 83 86)" fill="#4A271A"/>' +
          /* 森林绿探险小领巾 */
          '<path d="M41 72 Q59 84 77 72 L73 82 Q59 91 45 82 Z" fill="url(#lkScarf)"/>' +
          '<path d="M55 78 L64 78 L61 90 L57 88 Z" fill="#3B8960"/>' +
          /* 圆圆 3D 大头 + 耳朵 */
          '<g class="lk-head">' +
            '<path d="M27 42 C20 22 36 16 46 29 Z" fill="url(#lkHead)"/>' +
            '<path d="M30 39 C26 26 36 22 42 31 Z" fill="url(#lkCream)"/>' +
            '<path d="M91 42 C98 22 82 16 72 29 Z" fill="url(#lkHead)"/>' +
            '<path d="M88 39 C92 26 82 22 76 31 Z" fill="url(#lkCream)"/>' +
            '<ellipse cx="59" cy="50" rx="34" ry="28" fill="url(#lkHead)"/>' +
            /* 额头柔和体积反光 */
            '<ellipse cx="52" cy="31" rx="18" ry="8" fill="url(#lkGloss)"/>' +
            /* 白眉 + 奶油脸颊 */
            '<ellipse cx="46" cy="40" rx="5.5" ry="3.2" transform="rotate(-10 46 40)" fill="url(#lkCream)"/>' +
            '<ellipse cx="72" cy="40" rx="5.5" ry="3.2" transform="rotate(10 72 40)" fill="url(#lkCream)"/>' +
            '<path d="M31 53 C32 67 45 74 59 74 C73 74 86 67 87 53 C79 56 72 52 59 52 C46 52 39 56 31 53 Z" fill="url(#lkCream)"/>' +
            /* 暖颊红晕 */
            '<ellipse cx="38" cy="59" rx="5.5" ry="3.2" fill="#F29486" opacity=".52"/>' +
            '<ellipse cx="80" cy="59" rx="5.5" ry="3.2" fill="#F29486" opacity=".52"/>' +
            /* 亮晶晶大眼睛（带眨眼组） */
            '<g class="lk-eyes">' +
              '<circle cx="46" cy="51" r="5.6" fill="#231915"/>' +
              '<circle cx="44.2" cy="49" r="2.1" fill="#FFFFFF"/>' +
              '<circle cx="48" cy="53" r="1" fill="#FFFFFF" opacity=".75"/>' +
              '<circle cx="72" cy="51" r="5.6" fill="#231915"/>' +
              '<circle cx="70.2" cy="49" r="2.1" fill="#FFFFFF"/>' +
              '<circle cx="74" cy="53" r="1" fill="#FFFFFF" opacity=".75"/>' +
            '</g>' +
            /* 小巧鼻头与微笑 */
            '<ellipse cx="59" cy="58" rx="4.2" ry="3.1" fill="#2A1D18"/>' +
            '<ellipse cx="58" cy="57" rx="1.4" ry=".8" fill="#FFFFFF" opacity=".45"/>' +
            '<path d="M53.5 63 Q59 68 64.5 63" stroke="#3D261C" stroke-width="2.1" stroke-linecap="round" fill="none"/>' +
          '</g>' +
        '</svg>' +
      '</div>'
    );
  }

  /* 动物卡片特征底纹（按物种 pattern 生成精致低对比 SVG 水印，体现一类一格） */
  function cardPatternSVG(pattern, color) {
    const c = color || '#2E2B26';
    switch (pattern) {
      case 'bamboo':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="2" fill="none" opacity=".11"><line x1="94" y1="6" x2="94" y2="114"/><line x1="88" y1="36" x2="100" y2="36"/><line x1="88" y1="74" x2="100" y2="74"/><path d="M94 36 C78 24 72 22 64 26 C74 34 82 36 94 36Z" fill="' + c + '"/><path d="M94 74 C106 64 112 62 117 65 C109 72 102 74 94 74Z" fill="' + c + '"/></g></svg>';
      case 'stripe':
      case 'zebra':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="4.5" stroke-linecap="round" fill="none" opacity=".09"><path d="M74 8 Q90 22 114 20"/><path d="M84 26 Q98 38 116 37"/><path d="M92 44 Q104 54 116 54"/><path d="M98 62 Q108 70 116 70"/></g></svg>';
      case 'spot':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g fill="' + c + '" opacity=".09"><circle cx="96" cy="22" r="9"/><circle cx="76" cy="36" r="5.5"/><circle cx="104" cy="46" r="6.5"/><circle cx="88" cy="58" r="4.5"/><circle cx="106" cy="70" r="5"/></g></svg>';
      case 'feather':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="1.8" fill="none" opacity=".12"><path d="M76 14 C102 18 112 44 102 74 C86 64 76 42 76 14 Z"/><path d="M76 14 Q92 42 102 74"/><path d="M84 30 L98 26 M88 44 L104 42 M92 56 L104 56"/></g></svg>';
      case 'wave':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="2" fill="none" stroke-linecap="round" opacity=".12"><path d="M42 96 Q54 88 66 96 T90 96 T114 96"/><path d="M54 107 Q66 99 78 107 T102 107 T118 107"/></g></svg>';
      case 'scale':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="1.5" fill="none" opacity=".11"><path d="M76 18 a12 12 0 0 0 24 0 M100 18 a12 12 0 0 0 24 0 M64 32 a12 12 0 0 0 24 0 M88 32 a12 12 0 0 0 24 0 M76 46 a12 12 0 0 0 24 0 M100 46 a12 12 0 0 0 24 0"/></g></svg>';
      case 'mane':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="2" fill="none" opacity=".11"><circle cx="106" cy="22" r="22"/><circle cx="106" cy="22" r="32" stroke-dasharray="6 5"/><circle cx="106" cy="22" r="42" stroke-dasharray="3 6"/></g></svg>';
      case 'ring':
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g stroke="' + c + '" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".1"><path d="M78 14 C94 24 104 42 106 66"/><path d="M76 26 L90 22 M84 38 L98 34 M90 50 L104 48 M94 62 L107 61"/></g></svg>';
      default:
        return '<svg class="card-motif" viewBox="0 0 120 120" aria-hidden="true"><g fill="' + c + '" opacity=".08"><ellipse cx="96" cy="34" rx="10" ry="8"/><circle cx="84" cy="22" r="4"/><circle cx="94" cy="17" r="4.2"/><circle cx="105" cy="20" r="4"/><circle cx="111" cy="29" r="3.6"/></g></svg>';
    }
  }

  /* 动物艺术插画渲染（真实图片无缝嵌入 + 未画物种精致印章占位，零 404 报错） */
  function animalArtHTML(a, sizeClass) {
    const cls = sizeClass ? ' ' + sizeClass : '';
    const initials = a.name.slice(0, 2);
    const col0 = (a.palette && a.palette[0]) || a.zoneAccent;
    const col1 = (a.palette && a.palette[1]) || '#C98A3D';
    const placeholder =
      '<div class="art-stamp" style="--st-c0:' + col0 + ';--st-c1:' + col1 + '">' +
        '<svg viewBox="0 0 160 160" aria-hidden="true">' +
          '<circle cx="80" cy="80" r="58" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 5" opacity=".42"/>' +
          '<line x1="80" y1="12" x2="80" y2="28" stroke="currentColor" stroke-width="1.6" opacity=".48"/>' +
          '<line x1="80" y1="132" x2="80" y2="148" stroke="currentColor" stroke-width="1.6" opacity=".48"/>' +
          '<line x1="12" y1="80" x2="28" y2="80" stroke="currentColor" stroke-width="1.6" opacity=".48"/>' +
          '<line x1="132" y1="80" x2="148" y2="80" stroke="currentColor" stroke-width="1.6" opacity=".48"/>' +
          '<circle cx="80" cy="80" r="36" fill="var(--st-c1)" opacity=".16"/>' +
          '<text x="80" y="90" text-anchor="middle" font-size="34" font-weight="700" fill="var(--st-c0)" opacity=".88">' + initials + '</text>' +
        '</svg>' +
      '</div>';

    if (a.hasArt) {
      return (
        '<div class="animal-art-frame has-art' + cls + '">' +
          '<img src="' + a.artUrl + '" alt="' + a.name + '博物插图" loading="lazy">' +
        '</div>'
      );
    }
    return (
      '<div class="animal-art-frame pending-art' + cls + '">' +
        '<div class="art-stamp-wrap">' + placeholder + '</div>' +
      '</div>'
    );
  }

  /* 与 6 岁小朋友（115cm）身高对比计算 */
  function heightCompare(a) {
    const kid = 115;
    const val = a.heightCm || 100;
    const maxV = Math.max(kid, val);
    const kidPct = Math.max(16, Math.round((kid / maxV) * 100));
    const aniPct = Math.max(12, Math.round((val / maxV) * 100));
    let summary = '个头和 6 岁小朋友差不多';
    if (val >= 280) summary = '大约有 ' + (val / kid).toFixed(1) + ' 个小朋友叠起来那么大！';
    else if (val >= 145) summary = '比 6 岁小朋友高大不少';
    else if (val <= 50) summary = '娇小玲珑，可以轻松捧在怀里看';
    else if (val < 95) summary = '大约到小朋友的膝盖或腰部';
    return { kidPct: kidPct, aniPct: aniPct, label: a.sizeLabel || (val + ' cm'), summary: summary };
  }

  root.LUCKY_ZOO = {
    NAME: 'Lucky动物园',
    CLUSTERS: CLUSTERS,
    CLUSTER_BY_ID: CLUSTER_BY_ID,
    ZONES: ZONES,
    ZONE_BY_ID: ZONE_BY_ID,
    ANIMALS: ANIMALS,
    ANIMAL_BY_ID: ANIMAL_BY_ID,
    CLASSES: CLASSES,
    FAMILIES: FAMILIES,
    TRAITS: TRAITS,
    animalsInZone: function (zid) { return ANIMALS.filter(function (a) { return a.zone === zid; }); },
    animalsInCluster: function (cid) { return ANIMALS.filter(function (a) { return a.clusterId === cid; }); },
    luckyMascotHTML: luckyMascotHTML,
    cardPatternSVG: cardPatternSVG,
    animalArtHTML: animalArtHTML,
    heightCompare: heightCompare,
    stats: {
      zones: ZONES.length,
      animals: ANIMALS.length,
      illustrated: ANIMALS.filter(function (a) { return a.hasArt; }).length,
      families: FAMILIES.length
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
