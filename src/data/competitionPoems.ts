import type { Comprehension, Genre, PoemSeed, SchoolGrade, Season } from './types';

// Imported from the user-provided competition poem catalog. Missing translations/hints are intentionally blank.
export const competitionPoems: PoemSeed[] = [

  { id: "competition-p0004", title: "七步诗", author: "曹植", dynasty: "三国", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "亲情家庭"], lines: ["煮豆燃豆萁，", "豆在釜中泣。", "本是同根生，", "相煎何太急。"], translation: '豆秸在灶下烧，豆子在锅里哭：我们本来同根而生，为什么要这样急着互相伤害？', hint: '' }, // P0004
  { id: "competition-p0007", title: "九溪十八涧", author: "俞樾", dynasty: "清", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "山水风景"], lines: ["重重叠叠山，", "曲曲环环路，", "丁丁东东泉，", "高高下下树。"], translation: '山重重叠叠，路弯弯曲曲，泉水叮叮咚咚，树高高低低。', hint: '' }, // P0007
  { id: "competition-p0008", title: "绝句（江碧鸟逾白）", author: "杜甫", dynasty: "唐", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "思乡怀人"], lines: ["江碧鸟逾白，", "山青花欲燃。", "今春看又过，", "何日是归年。"], translation: '江水碧绿显得鸟儿更白，山色青翠衬得花儿像要燃烧；今年春天眼看又过去了，哪一天才能回家？', hint: '' }, // P0008
  { id: "competition-p0009", title: "逢雪宿芙蓉山主人", author: "刘长卿", dynasty: "唐", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "咏冬"], lines: ["日暮苍山远，", "天寒白屋贫。", "柴门闻犬吠，", "风雪夜归人。"], translation: '傍晚青山显得遥远，天气寒冷，茅屋更显贫寒；柴门外传来狗叫，风雪夜里有人归来。', hint: '' }, // P0009
  { id: "competition-p0010", title: "“一”字诗", author: "佚名", dynasty: "不详", level: 2, source: '拓展', grade: "一上", themes: ["七言绝句", "咏秋"], lines: ["一帆一桨一渔舟，", "一个渔翁一钓钩。", "一俯一仰一场笑，", "一江明月一江秋。"], translation: '一叶帆、一支桨、一条渔船，一个渔翁、一根钓钩；身子一俯一仰笑一场，满江明月，满江秋色。', hint: '' }, // P0010
  { id: "competition-p0011", title: "乐游原", author: "李商隐", dynasty: "唐", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "哲理感悟"], lines: ["向晚意不适，", "驱车登古原。", "夕阳无限好，", "只是近黄昏。"], translation: '傍晚心情不好，驱车登上古原；夕阳无限美好，只是已经接近黄昏。', hint: '' }, // P0011
  { id: "competition-p0012", title: "秋浦歌", author: "李白", dynasty: "唐", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "愁思孤独"], lines: ["白发三千丈，", "缘愁似个长。", "不知明镜里，", "何处得秋霜？"], translation: '白发好像有三千丈长，因为愁绪也这样长；不知镜子里，这满头秋霜是从哪里来的。', hint: '' }, // P0012
  { id: "competition-p0015", title: "惜时", author: "陶渊明", dynasty: "东晋", level: 1, source: '拓展', grade: "一上", themes: ["五言绝句", "读书求学"], lines: ["盛年不重来，", "一日难再晨。", "及时当勉励，", "岁月不待人。"], translation: '壮年不会重来，一天难有两个早晨；应当及时努力，岁月不会等人。', hint: '' }, // P0015
  { id: "competition-p0021", title: "山雨", author: "偰逊", dynasty: "元", level: 1, source: '拓展', grade: "一下", themes: ["五言绝句", "山水风景"], lines: ["一夜山中雨，", "林端风怒号。", "不知溪水长，", "只觉钓船高。"], translation: '一夜山里下雨，树梢狂风怒号；不知溪水已经上涨，只觉得钓船升高了。', hint: '' }, // P0021
  { id: "competition-p0022", title: "条山苍", author: "韩愈", dynasty: "唐", level: 1, source: '拓展', grade: "一下", themes: ["古体诗", "山水风景"], lines: ["条山苍，", "河水黄。", "浪波沄沄去，", "松柏在山冈。"], translation: '条山青苍，河水浑黄；波浪滚滚流去，松柏长在山冈。', hint: '' }, // P0022
  { id: "competition-p0023", title: "莲石", author: "白居易", dynasty: "唐", level: 1, source: '拓展', grade: "一下", themes: ["五言绝句", "咏物明志"], lines: ["青石一两片，", "白莲三四枝。", "寄将东洛去，", "心与物相随。"], translation: '一两片青石，三四枝白莲；寄往东都洛阳，心也跟着这些东西一起走。', hint: '' }, // P0023
  { id: "competition-p0024", title: "题秋江独钓图", author: "王士禛", dynasty: "清", level: 2, source: '拓展', grade: "一下", themes: ["七言绝句", "咏秋"], lines: ["一蓑一笠一扁舟，", "一丈丝纶一寸钩。", "一曲高歌一樽酒，", "一人独钓一江秋。"], translation: '一件蓑衣、一顶斗笠、一叶扁舟，一丈钓线、一枚鱼钩；唱一曲歌、喝一壶酒，一个人独钓满江秋色。', hint: '' }, // P0024
  { id: "competition-p0025", title: "山中送别", author: "王维", dynasty: "唐", level: 1, source: '拓展', grade: "一下", themes: ["五言绝句", "送别友情"], lines: ["山中相送罢，", "日暮掩柴扉。", "春草年年绿，", "王孙归不归？"], translation: '山里送走朋友，傍晚关上柴门；春草年年变绿，朋友啊，你还会不会回来？', hint: '' }, // P0025
  { id: "competition-p0031", title: "塞下曲（其二）", author: "卢纶", dynasty: "唐", level: 1, source: '拓展', grade: "一下", themes: ["五言绝句", "边塞征战"], lines: ["林暗草惊风，", "将军夜引弓。", "平明寻白羽，", "没在石棱中。"], translation: '林中昏暗，风吹草动，将军夜里拉弓；天亮寻找白羽箭，箭头已深深没入石棱。', hint: '' }, // P0031
  { id: "competition-p0042", title: "蚕妇", author: "张俞", dynasty: "宋", level: 1, source: '拓展', grade: "二上", themes: ["五言绝句", "田园农事", "忧民讽刺"], lines: ["昨日入城市，", "归来泪满巾。", "遍身罗绮者，", "不是养蚕人。"], translation: '昨天进城，回来时泪水湿透手巾；那些浑身绫罗绸缎的人，并不是养蚕的人。', hint: '' }, // P0042
  { id: "competition-p0044", title: "题画", author: "袁枚", dynasty: "清", level: 1, source: '拓展', grade: "二上", themes: ["五言绝句", "山水风景", "田园农事", "儿童童趣"], lines: ["村落晚晴天，", "桃花映水鲜。", "牧童何处去？", "牛背一鸥眠。"], translation: '傍晚晴天的村庄，桃花映在水里格外鲜艳；牧童去哪儿了？牛背上只有一只鸥鸟在睡。', hint: '' }, // P0044
  { id: "competition-p0045", title: "舍外早梅", author: "翁卷", dynasty: "宋", level: 2, source: '拓展', grade: "二上", themes: ["七言绝句", "咏物明志"], lines: ["行遍江村未有梅，", "一花忽向暖枝开。", "黄蜂何处知消息，", "便解寻香隔舍来。"], translation: '走遍江村都没见到梅花，忽然有一朵在向阳的暖枝上开了；黄蜂怎么知道消息，隔着屋子就寻香飞来。', hint: '' }, // P0045
  { id: "competition-p0046", title: "咏兰诗", author: "萧詧", dynasty: "南朝", level: 1, source: '拓展', grade: "二上", themes: ["五言绝句", "咏物明志"], lines: ["折茎聊可佩，", "入室自成芳。", "开花不竞节，", "含秀委微霜。"], translation: '折下兰茎可以佩戴，放进屋里自然芳香；开花不与群芳争时，含着秀美承受微霜。', hint: '' }, // P0046
  { id: "competition-p0048", title: "兰室五咏·其五", author: "张羽", dynasty: "明", level: 1, source: '拓展', grade: "二下", themes: ["五言绝句", "咏物明志"], lines: ["能白更兼黄，", "无人亦自芳。", "寸心原不大，", "容得许多香。"], translation: '兰花能白又能黄，即使无人欣赏也自芬芳；它的心本来不大，却装得下许多香气。', hint: '' }, // P0048
  { id: "competition-p0050", title: "赋得古原草送别", author: "白居易", dynasty: "唐", level: 3, source: '拓展', grade: "二下", themes: ["五言律诗", "送别友情"], lines: ["离离原上草，", "一岁一枯荣。", "野火烧不尽，", "春风吹又生。", "远芳侵古道，", "晴翠接荒城。", "又送王孙去，", "萋萋满别情。"], translation: '原上草茂盛，一年一枯一荣；野火烧不尽，春风一吹又生。芳香漫上古道，晴翠连接荒城；又送朋友远去，萋萋芳草满是别情。', hint: '' }, // P0050
  { id: "competition-p0056", title: "菊花", author: "元稹", dynasty: "唐", level: 2, source: '拓展', grade: "二下", themes: ["七言绝句", "咏物明志", "咏秋"], lines: ["秋丛绕舍似陶家，", "遍绕篱边日渐斜。", "不是花中偏爱菊，", "此花开尽更无花。"], translation: '秋日一丛丛菊花绕着屋子，像陶渊明的家，我绕着篱边看，太阳渐渐西斜；不是偏爱菊花，而是它开过之后再也没有花了。', hint: '' }, // P0056
  { id: "competition-p0061", title: "暮春", author: "翁格", dynasty: "清", level: 1, source: '拓展', grade: "二下", themes: ["五言绝句", "咏春", "哲理感悟"], lines: ["莫怨春归早，", "花余几点红。", "留将根蒂在，", "岁岁有东风。"], translation: '不要怨春天走得太早，还剩几点红花；只要根蒂还在，年年都会有东风吹来。', hint: '' }, // P0061
  { id: "competition-p0063", title: "登幽州台歌", author: "陈子昂", dynasty: "唐", level: 2, source: '拓展', grade: "二下", themes: ["古体诗", "咏史怀古", "愁思孤独"], lines: ["前不见古人，", "后不见来者。", "念天地之悠悠，", "独怆然而涕下。"], translation: '往前看不见古代贤君，往后看不见后世来者；想到天地无穷无尽，我独自悲伤落泪。', hint: '' }, // P0063
  { id: "competition-p0068", title: "黄鹤楼", author: "崔颢", dynasty: "唐", level: 3, source: '拓展', grade: "三上", themes: ["七言律诗", "思乡怀人", "山水风景"], lines: ["昔人已乘黄鹤去，", "此地空余黄鹤楼。", "黄鹤一去不复返，", "白云千载空悠悠。", "晴川历历汉阳树，", "芳草萋萋鹦鹉洲。", "日暮乡关何处是？", "烟波江上使人愁。"], translation: '古人已乘黄鹤飞去，这里只剩空楼；黄鹤一去不回，白云千年空悠悠。晴川边汉阳树历历可见，鹦鹉洲芳草萋萋；傍晚故乡在哪里？江上烟波使人发愁。', hint: '' }, // P0068
  { id: "competition-p0072", title: "题都城南庄", author: "崔护", dynasty: "唐", level: 2, source: '拓展', grade: "三上", themes: ["七言绝句", "咏春"], lines: ["去年今日此门中，", "人面桃花相映红。", "人面不知何处去，", "桃花依旧笑春风。"], translation: '去年今日这扇门里，姑娘的脸和桃花相映红；如今姑娘不知去了哪里，桃花依旧在春风里笑。', hint: '' }, // P0072
  { id: "competition-p0073", title: "山中杂诗", author: "吴均", dynasty: "南朝", level: 1, source: '拓展', grade: "三上", themes: ["五言绝句", "隐逸闲适"], lines: ["山际见来烟，", "竹中窥落日。", "鸟向檐上飞，", "云从窗里出。"], translation: '山边升起烟雾，从竹缝里看见落日；鸟儿向屋檐上飞，云从窗户里飘出来。', hint: '' }, // P0073
  { id: "competition-p0074", title: "送灵澈上人", author: "刘长卿", dynasty: "唐", level: 1, source: '拓展', grade: "三上", themes: ["五言绝句", "送别友情"], lines: ["苍苍竹林寺，", "杳杳钟声晚。", "荷笠带斜阳，", "青山独归远。"], translation: '苍苍竹林寺，傍晚钟声悠远；他戴着斗笠，带着斜阳，独自向青山远去。', hint: '' }, // P0074
  { id: "competition-p0077", title: "山中雪后", author: "郑燮", dynasty: "清", level: 2, source: '拓展', grade: "三上", themes: ["七言绝句", "咏冬"], lines: ["晨起开门雪满山，", "雪晴云淡日光寒。", "檐流未滴梅花冻，", "一种清孤不等闲。"], translation: '早晨开门，大雪满山；雪后天晴云淡，阳光寒冷。屋檐的冰尚未滴落，梅花已冻，一种清冷孤高不同寻常。', hint: '' }, // P0077
  { id: "competition-p0078", title: "牧童", author: "吕洞宾", dynasty: "唐", level: 2, source: '拓展', grade: "三上", themes: ["七言绝句", "田园农事", "儿童童趣"], lines: ["草铺横野六七里，", "笛弄晚风三四声。", "归来饱饭黄昏后，", "不脱蓑衣卧月明。"], translation: '青草铺满六七里原野，晚风里传来三四声笛音；牧童回来吃饱饭，黄昏后连蓑衣也不脱，就躺在月光下。', hint: '' }, // P0078
  { id: "competition-p0079", title: "劝学", author: "颜真卿", dynasty: "唐", level: 2, source: '拓展', grade: "三上", themes: ["七言绝句", "读书求学", "励志报国"], lines: ["三更灯火五更鸡，", "正是男儿读书时。", "黑发不知勤学早，", "白首方悔读书迟。"], translation: '三更灯火、五更鸡鸣，正是男儿读书的时候；黑发时不知勤学早，白头才后悔读书迟。', hint: '' }, // P0079
  { id: "competition-p0082", title: "春雪", author: "韩愈", dynasty: "唐", level: 2, source: '拓展', grade: "三下", themes: ["七言绝句", "咏春", "咏冬"], lines: ["新年都未有芳华，", "二月初惊见草芽。", "白雪却嫌春色晚，", "故穿庭树作飞花。"], translation: '新年还没有芳华，二月才惊喜地看见草芽；白雪却嫌春色来得晚，故意穿过庭树化作飞花。', hint: '' }, // P0082
  { id: "competition-p0092", title: "登飞来峰", author: "王安石", dynasty: "宋", level: 2, source: '拓展', grade: "三下", themes: ["七言绝句", "哲理感悟"], lines: ["飞来山上千寻塔，", "闻说鸡鸣见日升。", "不畏浮云遮望眼，", "自缘身在最高层。"], translation: '飞来峰上千寻高塔，听说鸡鸣时能看见日出；不怕浮云遮住视线，只因为身在最高层。', hint: '' }, // P0092
  { id: "competition-p0093", title: "海棠", author: "苏轼", dynasty: "宋", level: 2, source: '拓展', grade: "三下", themes: ["七言绝句", "咏物明志", "咏春"], lines: ["东风袅袅泛崇光，", "香雾空蒙月转廊。", "只恐夜深花睡去，", "故烧高烛照红妆。"], translation: '东风轻柔，海棠泛着光泽，香雾蒙蒙，月亮转过回廊；只怕夜深花睡去，所以点起高烛照它的红妆。', hint: '' }, // P0093
  { id: "competition-p0094", title: "客中行", author: "李白", dynasty: "唐", level: 2, source: '拓展', grade: "三下", themes: ["七言绝句", "思乡怀人"], lines: ["兰陵美酒郁金香，", "玉碗盛来琥珀光。", "但使主人能醉客，", "不知何处是他乡。"], translation: '兰陵美酒带着郁金香，玉碗盛来泛着琥珀光；只要主人能让客人醉，就不知哪里是他乡了。', hint: '' }, // P0094
  { id: "competition-p0095", title: "田园乐", author: "王维", dynasty: "唐", level: 2, source: '拓展', grade: "三下", themes: ["古体诗", "田园农事", "咏春", "隐逸闲适"], lines: ["桃红复含宿雨，", "柳绿更带朝烟。", "花落家童未扫，", "莺啼山客犹眠。"], translation: '桃花还含着夜雨，柳绿更带着晨烟；花落家童没扫，莺啼山客还在睡。', hint: '' }, // P0095
  { id: "competition-p0098", title: "江南逢李龟年", author: "杜甫", dynasty: "唐", level: 2, source: '拓展', grade: "四上", themes: ["七言绝句", "咏史怀古"], lines: ["岐王宅里寻常见，", "崔九堂前几度闻。", "正是江南好风景，", "落花时节又逢君。"], translation: '当年在岐王宅里常常见到你，在崔九堂前也听过几次你的歌；如今江南风景正好，落花时节又遇见了你。', hint: '' }, // P0098
  { id: "competition-p0105", title: "夏日追凉", author: "杨万里", dynasty: "宋", level: 2, source: '拓展', grade: "四上", themes: ["七言绝句", "咏夏"], lines: ["夜热依然午热同，", "开门小立月明中。", "竹深树密虫鸣处，", "时有微凉不是风。"], translation: '夜里和中午一样热，开门在月光下站一会儿；竹林深、树木密、虫儿鸣叫的地方，时不时有一丝凉意，却不是风。', hint: '' }, // P0105
  { id: "competition-p0106", title: "劝学诗", author: "朱熹", dynasty: "宋", level: 2, source: '拓展', grade: "四上", themes: ["七言绝句", "读书求学"], lines: ["少年易老学难成，", "一寸光阴不可轻。", "未觉池塘春草梦，", "阶前梧叶已秋声。"], translation: '少年容易变老，学问却难学成，一寸光阴也不能轻视；还没觉得池塘春草的梦醒，台阶前梧桐叶已响起秋声。', hint: '' }, // P0106
  { id: "competition-p0107", title: "冬夜读书示子聿", author: "陆游", dynasty: "宋", level: 2, source: '拓展', grade: "四上", themes: ["七言绝句", "咏冬", "读书求学", "哲理感悟"], lines: ["古人学问无遗力，", "少壮工夫老始成。", "纸上得来终觉浅，", "绝知此事要躬行。"], translation: '古人做学问不遗余力，少壮时的功夫到老年才成；书上得来的终究浅薄，要真正弄懂必须亲身实践。', hint: '' }, // P0107
  { id: "competition-p0108", title: "赠花卿", author: "杜甫", dynasty: "唐", level: 2, source: '拓展', grade: "四上", themes: ["七言绝句", "忧民讽刺"], lines: ["锦城丝管日纷纷，", "半入江风半入云。", "此曲只应天上有，", "人间能得几回闻。"], translation: '锦城里的丝竹天天纷纷演奏，一半飘进江风，一半飘上云端；这样的曲子只应天上才有，人间能听到几回？', hint: '' }, // P0108
  { id: "competition-p0109", title: "浪淘沙·北戴河", author: "毛泽东", dynasty: "现代", level: 4, source: '拓展', grade: "四上", themes: ["词", "咏秋", "咏史怀古"], lines: ["大雨落幽燕，", "白浪滔天，", "秦皇岛外打鱼船。", "一片汪洋都不见，", "知向谁边？", "往事越千年，", "魏武挥鞭，", "东临碣石有遗篇。", "萧瑟秋风今又是，", "换了人间。"], translation: '大雨落在幽燕大地，白浪冲天，秦皇岛外的渔船隐没在汪洋中。千年往事里，曹操曾登碣石观海；如今秋风依旧，人间已经换了新貌。', hint: '海上白浪与千年往事连在一起。' }, // P0109
  { id: "competition-p0110", title: "明日歌", author: "钱福", dynasty: "明", level: 4, source: '拓展', grade: "四上", themes: ["乐府诗", "读书求学", "惜时"], lines: ["明日复明日，", "明日何其多！", "我生待明日，", "万事成蹉跎！", "世人若被明日累，", "春去秋来老将至。", "朝看水东流，", "暮看日西坠，", "百年明日能几何？", "请君听我《明日歌》。"], translation: '明天又一个明天，明天何其多！我一生都等明天，结果万事都耽误了。世人若被明天拖累，春去秋来很快衰老。早上看水东流，傍晚看日落，百年能有多少个明天？请你听我这首《明日歌》。', hint: '' }, // P0110
  { id: "competition-p0111", title: "题李凝幽居", author: "贾岛", dynasty: "唐", level: 3, source: '拓展', grade: "四上", themes: ["五言律诗", "隐逸闲适"], lines: ["闲居少邻并，", "草径入荒园。", "鸟宿池边树，", "僧敲月下门。", "过桥分野色，", "移石动云根。", "暂去还来此，", "幽期不负言。"], translation: '你闲居的地方邻居很少，草中小路通向荒园；鸟儿宿在池边树上，僧人月下敲门。过桥可见分野景色，移石惊动云根；我暂去还会再来，不会辜负这幽居之约。', hint: '' }, // P0111
  { id: "competition-p0154", title: "观沧海", author: "曹操", dynasty: "东汉", level: 4, source: '拓展', grade: "七上", themes: ["乐府诗", "山水风景", "咏秋", "励志报国", "长诗"], lines: ["东临碣石，", "以观沧海。", "水何澹澹，", "山岛竦峙。", "树木丛生，", "百草丰茂。", "秋风萧瑟，", "洪波涌起。", "日月之行，", "若出其中；", "星汉灿烂，", "若出其里。", "幸甚至哉，", "歌以咏志。"], translation: '东行登上碣石山，眺望苍茫大海：海水荡漾，山岛高耸，树木丛生，百草繁茂，秋风萧瑟，巨浪翻涌；日月仿佛从海中升起，银河仿佛从海中涌出。真是幸运极了，用诗歌来抒发志向。', hint: '' }, // P0154
  { id: "competition-p0155", title: "闻王昌龄左迁龙标遥有此寄", author: "李白", dynasty: "唐", level: 2, source: '拓展', grade: "七上", themes: ["七言绝句", "送别友情"], lines: ["杨花落尽子规啼，", "闻道龙标过五溪。", "我寄愁心与明月，", "随君直到夜郎西。"], translation: '杨花落尽、杜鹃啼叫时，听说你被贬到龙标，要经过五溪；我把忧愁托付给明月，让它一直陪你到夜郎以西。', hint: '' }, // P0155
  { id: "competition-p0159", title: "行军九日思长安故园", author: "岑参", dynasty: "唐", level: 1, source: '拓展', grade: "七上", themes: ["五言绝句", "思乡怀人", "边塞征战", "咏秋"], lines: ["强欲登高去，", "无人送酒来。", "遥怜故园菊，", "应傍战场开。"], translation: '重阳节勉强想登高，却没有人送酒来；远念长安故园的菊花，此时应傍着战场开放。', hint: '' }, // P0159
  { id: "competition-p0163", title: "十一月四日风雨大作（其二）", author: "陆游", dynasty: "宋", level: 2, source: '拓展', grade: "七上", themes: ["七言绝句", "边塞征战", "励志报国", "咏冬"], lines: ["僵卧孤村不自哀，", "尚思为国戍轮台。", "夜阑卧听风吹雨，", "铁马冰河入梦来。"], translation: '我僵直地躺在孤村里，并不为自己悲哀，还想着替国家戍守轮台；夜深听着风雨声，梦见自己骑着铁甲战马跨过冰河。', hint: '' }, // P0163
  { id: "competition-p0164", title: "潼关", author: "谭嗣同", dynasty: "清", level: 2, source: '拓展', grade: "七上", themes: ["七言绝句", "山水风景", "咏怀抒情"], lines: ["终古高云簇此城，", "秋风吹散马蹄声。", "河流大野犹嫌束，", "山入潼关不解平。"], translation: '自古以来高云簇拥着这座城，秋风吹散了马蹄声；黄河奔流在大野仍嫌受束缚，群山进入潼关也不懂什么叫平坦。', hint: '' }, // P0164
  { id: "competition-p0165", title: "木兰诗", author: "北朝民歌", dynasty: "北朝", level: 5, source: '拓展', grade: "七下", themes: ["乐府诗", "思乡怀人", "边塞征战", "亲情家庭", "长诗"], lines: ["唧唧复唧唧，", "木兰当户织。", "不闻机杼声，", "惟闻女叹息。", "问女何所思，", "问女何所忆。", "女亦无所思，", "女亦无所忆。", "昨夜见军帖，", "可汗大点兵，", "军书十二卷，", "卷卷有爷名。", "阿爷无大儿，", "木兰无长兄，", "愿为市鞍马，", "从此替爷征。", "东市买骏马，", "西市买鞍鞯，", "南市买辔头，", "北市买长鞭。", "旦辞爷娘去，", "暮宿黄河边，", "不闻爷娘唤女声，", "但闻黄河流水鸣溅溅。", "旦辞黄河去，", "暮至黑山头，", "不闻爷娘唤女声，", "但闻燕山胡骑鸣啾啾。", "万里赴戎机，", "关山度若飞。", "朔气传金柝，", "寒光照铁衣。", "将军百战死，", "壮士十年归。", "归来见天子，", "天子坐明堂。", "策勋十二转，", "赏赐百千强。", "可汗问所欲，", "木兰不用尚书郎，", "愿驰千里足，", "送儿还故乡。", "爷娘闻女来，", "出郭相扶将；", "阿姊闻妹来，", "当户理红妆；", "小弟闻姊来，", "磨刀霍霍向猪羊。", "开我东阁门，", "坐我西阁床。", "脱我战时袍，", "著我旧时裳。", "当窗理云鬓，", "对镜帖花黄。", "出门看火伴，", "火伴皆惊忙：同行十二年，", "不知木兰是女郎。", "雄兔脚扑朔，", "雌兔眼迷离；", "双兔傍地走，", "安能辨我是雄雌？"], translation: '木兰对着门织布，却听不见机杼声，只听见她叹息：可汗大规模征兵，军书卷卷都有父亲的名字，父亲没有大儿子，木兰便买鞍马替父从军。她行军万里、转战多年，立下战功；归来不愿做官，只求回乡。家人欢喜迎接，木兰换回女儿装，同伴才惊觉同行十二年，竟不知她是女子。', hint: '' }, // P0165
  { id: "competition-p0168", title: "晚春", author: "韩愈", dynasty: "唐", level: 2, source: '拓展', grade: "七下", themes: ["七言绝句", "咏春"], lines: ["草树知春不久归，", "百般红紫斗芳菲。", "杨花榆荚无才思，", "惟解漫天作雪飞。"], translation: '花草树木知道春天不久将归，万紫千红争芳斗艳；杨花榆荚没有才思，只会漫天飞舞，像雪一样。', hint: '' }, // P0168
  { id: "competition-p0171", title: "己亥杂诗（其五）", author: "龚自珍", dynasty: "清", level: 2, source: '拓展', grade: "七下", themes: ["七言绝句", "励志报国"], lines: ["浩荡离愁白日斜，", "吟鞭东指即天涯。", "落红不是无情物，", "化作春泥更护花。"], translation: '夕阳西下，我怀着浩荡离愁，挥鞭东指，从此远赴天涯；落花并非无情之物，化作春泥还要护养新花。', hint: '' }, // P0171
  { id: "competition-p0172", title: "泊秦淮", author: "杜牧", dynasty: "唐", level: 2, source: '拓展', grade: "七下", themes: ["七言绝句", "咏史怀古"], lines: ["烟笼寒水月笼沙，", "夜泊秦淮近酒家。", "商女不知亡国恨，", "隔江犹唱后庭花。"], translation: '烟雾笼罩寒水，月光笼罩沙岸，夜里船泊秦淮，靠近酒家；歌女不懂亡国之恨，隔着江还在唱《后庭花》。', hint: '' }, // P0172
  { id: "competition-p0173", title: "贾生", author: "李商隐", dynasty: "唐", level: 2, source: '拓展', grade: "七下", themes: ["七言绝句", "咏史怀古"], lines: ["宣室求贤访逐臣，", "贾生才调更无伦。", "可怜夜半虚前席，", "不问苍生问鬼神。"], translation: '汉文帝在宣室访求被贬的贤臣，贾生的才华无人能比；可惜半夜白白地向前移动坐席，不问百姓疾苦，却问鬼神之事。', hint: '' }, // P0173
  { id: "competition-p0180", title: "庭中有奇树", author: "《古诗十九首》", dynasty: "东汉", level: 3, source: '拓展', grade: "八上", themes: ["五言古诗", "爱情相思"], lines: ["庭中有奇树，", "绿叶发华滋。", "攀条折其荣，", "将以遗所思。", "馨香盈怀袖，", "路远莫致之。", "此物何足贵，", "但感别经时。"], translation: '', hint: '' }, // P0180
  { id: "competition-p0181", title: "龟虽寿", author: "曹操", dynasty: "东汉", level: 4, source: '拓展', grade: "八上", themes: ["乐府诗", "励志报国", "长诗"], lines: ["神龟虽寿，", "犹有竟时。", "腾蛇乘雾，", "终为土灰。", "老骥伏枥，", "志在千里。", "烈士暮年，", "壮心不已。", "盈缩之期，", "不但在天；", "养怡之福，", "可得永年。", "幸甚至哉，", "歌以咏志。"], translation: '', hint: '' }, // P0181
  { id: "competition-p0182", title: "赠从弟（其二）", author: "刘桢", dynasty: "东汉", level: 3, source: '拓展', grade: "八上", themes: ["五言古诗", "咏物明志", "咏冬"], lines: ["亭亭山上松，", "瑟瑟谷中风。", "风声一何盛，", "松枝一何劲。", "冰霜正惨凄，", "终岁常端正。", "岂不罹凝寒？", "松柏有本性。"], translation: '', hint: '' }, // P0182
  { id: "competition-p0183", title: "梁甫行", author: "曹植", dynasty: "三国", level: 3, source: '拓展', grade: "八上", themes: ["乐府诗", "励志报国", "忧民讽刺"], lines: ["八方各异气，", "千里殊风雨。", "剧哉边海民，", "寄身于草野。", "妻子象禽兽，", "行止依林阻。", "柴门何萧条，", "狐兔翔我宇。"], translation: '', hint: '' }, // P0183
  { id: "competition-p0184", title: "饮酒（其五）", author: "陶渊明", dynasty: "东晋", level: 4, source: '拓展', grade: "八上", themes: ["古体诗", "隐逸闲适", "咏秋"], lines: ["结庐在人境，", "而无车马喧。", "问君何能尔？", "心远地自偏。", "采菊东篱下，", "悠然见南山。", "山气日夕佳，", "飞鸟相与还。", "此中有真意，", "欲辨已忘言。"], translation: '', hint: '' }, // P0184
  { id: "competition-p0185", title: "春望", author: "杜甫", dynasty: "唐", level: 3, source: '拓展', grade: "八上", themes: ["五言律诗", "思乡怀人", "咏春"], lines: ["国破山河在，", "城春草木深。", "感时花溅泪，", "恨别鸟惊心。", "烽火连三月，", "家书抵万金。", "白头搔更短，", "浑欲不胜簪。"], translation: '', hint: '' }, // P0185
  { id: "competition-p0186", title: "雁门太守行", author: "李贺", dynasty: "唐", level: 3, source: '拓展', grade: "八上", themes: ["乐府诗", "七言古诗", "边塞征战", "励志报国", "咏秋"], lines: ["黑云压城城欲摧，", "甲光向日金鳞开。", "角声满天秋色里，", "塞上燕脂凝夜紫。", "半卷红旗临易水，", "霜重鼓寒声不起。", "报君黄金台上意，", "提携玉龙为君死。"], translation: '', hint: '' }, // P0186
  { id: "competition-p0187", title: "赤壁", author: "杜牧", dynasty: "唐", level: 2, source: '拓展', grade: "八上", themes: ["七言绝句", "咏史怀古"], lines: ["折戟沉沙铁未销，", "自将磨洗认前朝。", "东风不与周郎便，", "铜雀春深锁二乔。"], translation: '', hint: '' }, // P0187
  { id: "competition-p0188", title: "渔家傲", author: "李清照", dynasty: "宋", level: 3, source: '拓展', grade: "八上", themes: ["词", "神话想象", "哲理感悟"], lines: ["天接云涛连晓雾，", "星河欲转千帆舞。", "仿佛梦魂归帝所。", "闻天语，", "殷勤问我归何处。", "我报路长嗟日暮，", "学诗谩有惊人句。", "九万里风鹏正举。", "风休住，", "蓬舟吹取三山去！"], translation: '', hint: '' }, // P0188
  { id: "competition-p0189", title: "浣溪沙", author: "晏殊", dynasty: "宋", level: 3, source: '拓展', grade: "八上", themes: ["词", "咏春", "哲理感悟"], lines: ["一曲新词酒一杯，", "去年天气旧亭台。", "夕阳西下几时回？", "无可奈何花落去，", "似曾相识燕归来。", "小园香径独徘徊。"], translation: '', hint: '' }, // P0189
  { id: "competition-p0190", title: "采桑子", author: "欧阳修", dynasty: "宋", level: 3, source: '拓展', grade: "八上", themes: ["词", "山水风景", "咏春"], lines: ["轻舟短棹西湖好，", "绿水逶迤。", "芳草长堤，", "隐隐笙歌处处随。", "无风水面琉璃滑，", "不觉船移。", "微动涟漪，", "惊起沙禽掠岸飞。"], translation: '', hint: '' }, // P0190
  { id: "competition-p0191", title: "相见欢", author: "朱敦儒", dynasty: "宋", level: 3, source: '拓展', grade: "八上", themes: ["词", "愁思孤独", "咏秋"], lines: ["金陵城上西楼，", "倚清秋。", "万里夕阳垂地大江流。", "中原乱，", "簪缨散，", "几时收？", "试倩悲风吹泪过扬州。"], translation: '', hint: '' }, // P0191
  { id: "competition-p0193", title: "关雎", author: "诗经", dynasty: "先秦", level: 4, source: '拓展', grade: "八下", themes: ["诗经", "爱情相思", "长诗"], lines: ["关关雎鸠，", "在河之洲。", "窈窕淑女，", "君子好逑。", "参差荇菜，", "左右流之。", "窈窕淑女，", "寤寐求之。", "求之不得，", "寤寐思服。", "悠哉悠哉，", "辗转反侧。", "参差荇菜，", "左右采之。", "窈窕淑女，", "琴瑟友之。", "参差荇菜，", "左右芼之。", "窈窕淑女，", "钟鼓乐之。"], translation: '', hint: '' }, // P0193
  { id: "competition-p0194", title: "蒹葭", author: "诗经", dynasty: "先秦", level: 4, source: '拓展', grade: "八下", themes: ["诗经", "山水风景", "爱情相思", "长诗"], lines: ["蒹葭苍苍，", "白露为霜。", "所谓伊人，", "在水一方。", "溯洄从之，", "道阻且长。", "溯游从之，", "宛在水中央。", "蒹葭萋萋，", "白露未晞。", "所谓伊人，", "在水之湄。", "溯洄从之，", "道阻且跻。", "溯游从之，", "宛在水中坻。", "蒹葭采采，", "白露未已。", "所谓伊人，", "在水之涘。", "溯洄从之，", "道阻且右。", "溯游从之，", "宛在水中沚。"], translation: '', hint: '' }, // P0194
  { id: "competition-p0195", title: "式微", author: "诗经", dynasty: "先秦", level: 1, source: '拓展', grade: "八下", themes: ["诗经", "忧民讽刺"], lines: ["式微式微，", "胡不归？", "微君之故，", "胡为乎中露？", "式微式微，", "胡不归？", "微君之躬，", "胡为乎泥中？"], translation: '', hint: '' }, // P0195
  { id: "competition-p0196", title: "子衿", author: "诗经", dynasty: "先秦", level: 4, source: '拓展', grade: "八下", themes: ["诗经", "爱情相思", "长诗"], lines: ["青青子衿，", "悠悠我心。", "纵我不往，", "子宁不嗣音？", "青青子佩，", "悠悠我思。", "纵我不往，", "子宁不来？", "挑兮达兮，", "在城阙兮。", "一日不见，", "如三月兮。"], translation: '', hint: '' }, // P0196
  { id: "competition-p0198", title: "望洞庭湖赠张丞相", author: "孟浩然", dynasty: "唐", level: 3, source: '拓展', grade: "八下", themes: ["五言律诗", "山水风景", "赠友酬唱", "咏怀抒情", "咏秋"], lines: ["八月湖水平，", "涵虚混太清。", "气蒸云梦泽，", "波撼岳阳城。", "欲济无舟楫，", "端居耻圣明。", "坐观垂钓者，", "徒有羡鱼情。"], translation: '', hint: '' }, // P0198
  { id: "competition-p0201", title: "卜算子·黄州定慧院寓居作", author: "苏轼", dynasty: "宋", level: 3, source: '拓展', grade: "八下", themes: ["词", "愁思孤独"], lines: ["缺月挂疏桐，", "漏断人初静。", "谁见幽人独往来，", "缥缈孤鸿影。", "惊起却回头，", "有恨无人省。", "拣尽寒枝不肯栖，", "寂寞沙洲冷。"], translation: '', hint: '' }, // P0201
  { id: "competition-p0202", title: "卜算子·咏梅", author: "陆游", dynasty: "宋", level: 3, source: '拓展', grade: "八下", themes: ["词", "咏物明志", "愁思孤独", "咏冬"], lines: ["驿外断桥边，", "寂寞开无主。", "已是黄昏独自愁，", "更着风和雨。", "无意苦争春，", "一任群芳妒。", "零落成泥碾作尘，", "只有香如故。"], translation: '', hint: '' }, // P0202
  { id: "competition-p0203", title: "石壕吏", author: "杜甫", dynasty: "唐", level: 4, source: '拓展', grade: "八下", themes: ["古体诗", "忧民讽刺", "长诗"], lines: ["暮投石壕村，", "有吏夜捉人。", "老翁逾墙走，", "老妇出门看。", "吏呼一何怒！", "妇啼一何苦！", "听妇前致词：三男邺城戍。", "一男附书至，", "二男新战死。", "存者且偷生，", "死者长已矣！", "室中更无人，", "惟有乳下孙。", "有孙母未去，", "出入无完裙。", "老妪力虽衰，", "请从吏夜归。", "急应河阳役，", "犹得备晨炊。", "夜久语声绝，", "如闻泣幽咽。", "天明登前途，", "独与老翁别。"], translation: '', hint: '' }, // P0203
  { id: "competition-p0204", title: "茅屋为秋风所破歌", author: "杜甫", dynasty: "唐", level: 4, source: '拓展', grade: "八下", themes: ["古体诗", "咏秋", "忧民讽刺", "长诗"], lines: ["八月秋高风怒号，", "卷我屋上三重茅。", "茅飞渡江洒江郊，", "高者挂罥长林梢，", "下者飘转沉塘坳。", "南村群童欺我老无力，", "忍能对面为盗贼。", "公然抱茅入竹去，", "唇焦口燥呼不得，", "归来倚杖自叹息。", "俄顷风定云墨色，", "秋天漠漠向昏黑。", "布衾多年冷似铁，", "娇儿恶卧踏里裂。", "床头屋漏无干处，", "雨脚如麻未断绝。", "自经丧乱少睡眠，", "长夜沾湿何由彻！", "安得广厦千万间，", "大庇天下寒士俱欢颜！", "风雨不动安如山。", "呜呼！", "何时眼前突兀见此屋，", "吾庐独破受冻死亦足！"], translation: '', hint: '' }, // P0204
  { id: "competition-p0205", title: "卖炭翁", author: "白居易", dynasty: "唐", level: 4, source: '拓展', grade: "八下", themes: ["古体诗", "咏冬", "忧民讽刺", "长诗"], lines: ["卖炭翁，", "伐薪烧炭南山中。", "满面尘灰烟火色，", "两鬓苍苍十指黑。", "卖炭得钱何所营？", "身上衣裳口中食。", "可怜身上衣正单，", "心忧炭贱愿天寒。", "夜来城外一尺雪，", "晓驾炭车辗冰辙。", "牛困人饥日已高，", "市南门外泥中歇。", "翩翩两骑来是谁？", "黄衣使者白衫儿。", "手把文书口称敕，", "回车叱牛牵向北。", "一车炭，", "千余斤，", "宫使驱将惜不得。", "半匹红纱一丈绫，", "系向牛头充炭直。"], translation: '', hint: '' }, // P0205
  { id: "competition-p0206", title: "行路难（其一）", author: "李白", dynasty: "唐", level: 4, source: '拓展', grade: "九上", themes: ["古体诗", "励志报国", "长诗"], lines: ["金樽清酒斗十千，", "玉盘珍羞直万钱。", "停杯投箸不能食，", "拔剑四顾心茫然。", "欲渡黄河冰塞川，", "将登太行雪满山。", "闲来垂钓碧溪上，", "忽复乘舟梦日边。", "行路难！", "行路难！", "多歧路，", "今安在？", "长风破浪会有时，", "直挂云帆济沧海。"], translation: '', hint: '' }, // P0206
  { id: "competition-p0207", title: "酬乐天扬州初逢席上见赠", author: "刘禹锡", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["七言律诗", "赠友酬唱", "咏怀抒情", "哲理感悟"], lines: ["巴山楚水凄凉地，", "二十三年弃置身。", "怀旧空吟闻笛赋，", "到乡翻似烂柯人。", "沉舟侧畔千帆过，", "病树前头万木春。", "今日听君歌一曲，", "暂凭杯酒长精神。"], translation: '', hint: '' }, // P0207
  { id: "competition-p0208", title: "水调歌头", author: "苏轼", dynasty: "宋", level: 4, source: '拓展', grade: "九上", themes: ["词", "咏月", "思乡怀人", "亲情家庭", "节日节令", "咏秋", "长诗"], lines: ["明月几时有？", "把酒问青天。", "不知天上宫阙，", "今夕是何年。", "我欲乘风归去，", "又恐琼楼玉宇，", "高处不胜寒。", "起舞弄清影，", "何似在人间。", "转朱阁，", "低绮户，", "照无眠。", "不应有恨，", "何事长向别时圆？", "人有悲欢离合，", "月有阴晴圆缺，", "此事古难全。", "但愿人长久，", "千里共婵娟。"], translation: '', hint: '' }, // P0208
  { id: "competition-p0209", title: "月夜忆舍弟", author: "杜甫", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["五言律诗", "思乡怀人", "边塞征战", "亲情家庭", "咏秋", "咏月"], lines: ["戍鼓断人行，", "边秋一雁声。", "露从今夜白，", "月是故乡明。", "有弟皆分散，", "无家问死生。", "寄书长不达，", "况乃未休兵。"], translation: '', hint: '' }, // P0209
  { id: "competition-p0210", title: "长沙过贾谊宅", author: "刘长卿", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["七言律诗", "山水风景", "咏史怀古", "咏秋"], lines: ["三年谪宦此栖迟，", "万古惟留楚客悲。", "秋草独寻人去后，", "寒林空见日斜时。", "汉文有道恩犹薄，", "湘水无情吊岂知？", "寂寂江山摇落处，", "怜君何事到天涯！"], translation: '', hint: '' }, // P0210
  { id: "competition-p0211", title: "左迁至蓝关示侄孙湘", author: "韩愈", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["七言律诗", "咏怀抒情", "咏冬"], lines: ["一封朝奏九重天，", "夕贬潮州路八千。", "欲为圣明除弊事，", "肯将衰朽惜残年！", "云横秦岭家何在？", "雪拥蓝关马不前。", "知汝远来应有意，", "好收吾骨瘴江边。"], translation: '', hint: '' }, // P0211
  { id: "competition-p0212", title: "商山早行", author: "温庭筠", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["五言律诗", "思乡怀人", "咏秋"], lines: ["晨起动征铎，", "客行悲故乡。", "鸡声茅店月，", "人迹板桥霜。", "槲叶落山路，", "枳花明驿墙。", "因思杜陵梦，", "凫雁满回塘。"], translation: '', hint: '' }, // P0212
  { id: "competition-p0213", title: "咸阳城东楼", author: "许浑", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["七言律诗", "山水风景", "咏史怀古", "咏秋"], lines: ["一上高城万里愁，", "蒹葭杨柳似汀洲。", "溪云初起日沉阁，", "山雨欲来风满楼。", "鸟下绿芜秦苑夕，", "蝉鸣黄叶汉宫秋。", "行人莫问当年事，", "故国东来渭水流。"], translation: '', hint: '' }, // P0213
  { id: "competition-p0214", title: "无题", author: "李商隐", dynasty: "唐", level: 3, source: '拓展', grade: "九上", themes: ["七言律诗", "咏月", "爱情相思", "愁思孤独", "咏春"], lines: ["相见时难别亦难，", "东风无力百花残。", "春蚕到死丝方尽，", "蜡炬成灰泪始干。", "晓镜但愁云鬓改，", "夜吟应觉月光寒。", "蓬山此去无多路，", "青鸟殷勤为探看。"], translation: '', hint: '' }, // P0214
  { id: "competition-p0215", title: "行香子", author: "秦观", dynasty: "宋", level: 4, source: '拓展', grade: "九上", themes: ["词", "咏春", "长诗"], lines: ["树绕村庄，", "水满陂塘。", "倚东风，", "豪兴徜徉。", "小园几许，", "收尽春光。", "有桃花红，", "李花白，", "菜花黄。", "远远围墙，", "隐隐茅堂。", "飏青旗，", "流水桥旁。", "偶然乘兴，", "步过东冈。", "正莺儿啼，", "燕儿舞，", "蝶儿忙。"], translation: '', hint: '' }, // P0215
  { id: "competition-p0216", title: "丑奴儿·书博山道中壁", author: "辛弃疾", dynasty: "宋", level: 2, source: '拓展', grade: "九上", themes: ["词", "愁思孤独", "咏秋"], lines: ["少年不识愁滋味，", "爱上层楼。", "爱上层楼，", "为赋新词强说愁。", "而今识尽愁滋味，", "欲说还休。", "欲说还休，", "却道天凉好个秋。"], translation: '', hint: '' }, // P0216
  { id: "competition-p0217", title: "沁园春·雪", author: "毛泽东", dynasty: "现代", level: 4, source: '拓展', grade: "九上", themes: ["词", "山水风景", "咏冬", "长诗"], lines: ["北国风光，", "千里冰封，", "万里雪飘。", "望长城内外，", "惟余莽莽；", "大河上下，", "顿失滔滔。", "山舞银蛇，", "原驰蜡象，", "欲与天公试比高。", "须晴日，", "看红装素裹，", "分外妖娆。", "江山如此多娇，", "引无数英雄竞折腰。", "惜秦皇汉武，", "略输文采；", "唐宗宋祖，", "稍逊风骚。", "一代天骄，", "成吉思汗，", "只识弯弓射大雕。", "俱往矣，", "数风流人物，", "还看今朝。"], translation: '北国冰雪辽阔，山河像银蛇白象；晴日红装素裹格外娇艳。历代英雄都已成往事，真正风流人物还看今天。', hint: '先记千里冰雪，再记历代英雄。' }, // P0217
  { id: "competition-p0218", title: "渔家傲·秋思", author: "范仲淹", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["词", "边塞征战", "咏秋"], lines: ["塞下秋来风景异，", "衡阳雁去无留意。", "四面边声连角起，", "千嶂里，", "长烟落日孤城闭。", "浊酒一杯家万里，", "燕然未勒归无计。", "羌管悠悠霜满地，", "人不寐，", "将军白发征夫泪。"], translation: '', hint: '' }, // P0218
  { id: "competition-p0219", title: "江城子·密州出猎", author: "苏轼", dynasty: "宋", level: 4, source: '拓展', grade: "九下", themes: ["词", "励志报国", "长诗"], lines: ["老夫聊发少年狂，", "左牵黄，", "右擎苍，", "锦帽貂裘，", "千骑卷平冈。", "为报倾城随太守，", "亲射虎，", "看孙郎。", "酒酣胸胆尚开张。", "鬓微霜，", "又何妨！", "持节云中，", "何日遣冯唐？", "会挽雕弓如满月，", "西北望，", "射天狼。"], translation: '', hint: '' }, // P0219
  { id: "competition-p0220", title: "破阵子·为陈同甫赋壮词以寄之", author: "辛弃疾", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["词", "边塞征战", "咏秋", "励志报国"], lines: ["醉里挑灯看剑，", "梦回吹角连营。", "八百里分麾下炙，", "五十弦翻塞外声。", "沙场秋点兵。", "马作的卢飞快，", "弓如霹雳弦惊。", "了却君王天下事，", "赢得生前身后名。", "可怜白发生！"], translation: '', hint: '' }, // P0220
  { id: "competition-p0221", title: "满江红", author: "秋瑾", dynasty: "清", level: 4, source: '拓展', grade: "九下", themes: ["词", "咏秋", "节日节令", "励志报国", "长诗"], lines: ["小住京华，", "早又是中秋佳节。", "为篱下黄花开遍，", "秋容如拭。", "四面歌残终破楚，", "八年风味徒思浙。", "苦将侬强派作蛾眉，", "殊未屑！", "身不得，", "男儿列。", "心却比，", "男儿烈。", "算平生肝胆，", "因人常热。", "俗子胸襟谁识我？", "英雄末路当磨折。", "莽红尘何处觅知音？", "青衫湿！"], translation: '', hint: '' }, // P0221
  { id: "competition-p0222", title: "定风波", author: "苏轼", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["词", "哲理感悟", "咏春"], lines: ["莫听穿林打叶声，", "何妨吟啸且徐行。", "竹杖芒鞋轻胜马，", "谁怕？", "一蓑烟雨任平生。", "料峭春风吹酒醒，", "微冷，", "山头斜照却相迎。", "回首向来萧瑟处，", "归去，", "也无风雨也无晴。"], translation: '', hint: '' }, // P0222
  { id: "competition-p0223", title: "临江仙·夜登小阁忆洛中旧游", author: "陈与义", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["词", "咏史怀古"], lines: ["忆昔午桥桥上饮，", "坐中多是豪英。", "长沟流月去无声。", "杏花疏影里，", "吹笛到天明。", "二十余年如一梦，", "此身虽在堪惊。", "闲登小阁看新晴。", "古今多少事，", "渔唱起三更。"], translation: '', hint: '' }, // P0223
  { id: "competition-p0224", title: "太常引·建康中秋夜为吕叔潜赋", author: "辛弃疾", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["词", "咏秋", "节日节令", "咏月"], lines: ["一轮秋影转金波，", "飞镜又重磨。", "把酒问姮娥：被白发、欺人奈何？", "乘风好去，", "长空万里，", "直下看山河。", "斫去桂婆娑，", "人道是、清光更多。"], translation: '', hint: '' }, // P0224
  { id: "competition-p0225", title: "浣溪沙", author: "纳兰性德", dynasty: "清", level: 3, source: '拓展', grade: "九下", themes: ["词", "边塞征战", "咏秋"], lines: ["身向云山那畔行，", "北风吹断马嘶声，", "深秋远塞若为情。", "一抹晚烟荒戍垒，", "半竿斜日旧关城。", "古今幽恨几时平！"], translation: '', hint: '' }, // P0225
  { id: "competition-p0226", title: "南安军", author: "文天祥", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["五言律诗", "思乡怀人", "励志报国"], lines: ["梅花南北路，", "风雨湿征衣。", "出岭同谁出？", "归乡如不归！", "山河千古在，", "城郭一时非。", "饿死真吾志，", "梦中行采薇。"], translation: '', hint: '' }, // P0226
  { id: "competition-p0227", title: "别云间", author: "夏完淳", dynasty: "明", level: 3, source: '拓展', grade: "九下", themes: ["五言律诗", "思乡怀人", "励志报国"], lines: ["三年羁旅客，", "今日又南冠。", "无限山河泪，", "谁言天地宽。", "已知泉路近，", "欲别故乡难。", "毅魄归来日，", "灵旗空际看。"], translation: '', hint: '' }, // P0227
  { id: "competition-p0228", title: "山坡羊·骊山怀古", author: "张养浩", dynasty: "元", level: 3, source: '拓展', grade: "九下", themes: ["散曲", "咏史怀古"], lines: ["骊山四顾，", "阿房一炬，", "当时奢侈今何处？", "只见草萧疏，", "水萦纡。", "至今遗恨迷烟树。", "列国周齐秦汉楚。", "赢，", "都变做了土；", "输，", "都变做了土。"], translation: '', hint: '' }, // P0228
  { id: "competition-p0229", title: "朝天子·咏喇叭", author: "王磐", dynasty: "明", level: 3, source: '拓展', grade: "九下", themes: ["散曲", "咏物明志", "忧民讽刺"], lines: ["喇叭，", "唢呐，", "曲儿小腔儿大。", "官船来往乱如麻，", "全仗你抬声价。", "军听了军愁，", "民听了民怕。", "哪里去辨甚么真共假？", "眼见得吹翻了这家，", "吹伤了那家，", "只吹的水尽鹅飞罢！"], translation: '', hint: '' }, // P0229
  { id: "competition-p0230", title: "白雪歌送武判官归京", author: "岑参", dynasty: "唐", level: 4, source: '拓展', grade: "九下", themes: ["七言古诗", "思乡怀人", "送别友情", "边塞征战", "咏秋", "长诗"], lines: ["北风卷地白草折，", "胡天八月即飞雪。", "忽如一夜春风来，", "千树万树梨花开。", "散入珠帘湿罗幕，", "狐裘不暖锦衾薄。", "将军角弓不得控，", "都护铁衣冷难着。", "瀚海阑干百丈冰，", "愁云惨淡万里凝。", "中军置酒饮归客，", "胡琴琵琶与羌笛。", "纷纷暮雪下辕门，", "风掣红旗冻不翻。", "轮台东门送君去，", "去时雪满天山路。", "山回路转不见君，", "雪上空留马行处。"], translation: '', hint: '' }, // P0230
  { id: "competition-p0231", title: "十五从军征", author: "汉乐府", dynasty: "汉", level: 4, source: '拓展', grade: "九下", themes: ["乐府诗", "思乡怀人", "边塞征战", "忧民讽刺", "长诗"], lines: ["十五从军征，", "八十始得归。", "道逢乡里人：家中有阿谁？", "遥看是君家，", "松柏冢累累。", "兔从狗窦入，", "雉从梁上飞。", "中庭生旅谷，", "井上生旅葵。", "舂谷持作饭，", "采葵持作羹。", "羹饭一时熟，", "不知贻阿谁。", "出门东向看，", "泪落沾我衣。"], translation: '', hint: '' }, // P0231
  { id: "competition-p0232", title: "南乡子·登京口北固亭有怀", author: "辛弃疾", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["词", "咏史怀古"], lines: ["何处望神州？", "满眼风光北固楼。", "千古兴亡多少事？", "悠悠。", "不尽长江滚滚流。", "年少万兜鍪，", "坐断东南战未休。", "天下英雄谁敌手？", "曹刘。", "生子当如孙仲谋。"], translation: '', hint: '' }, // P0232
  { id: "competition-p0233", title: "过零丁洋", author: "文天祥", dynasty: "宋", level: 3, source: '拓展', grade: "九下", themes: ["七言律诗", "励志报国"], lines: ["辛苦遭逢起一经，", "干戈寥落四周星。", "山河破碎风飘絮，", "身世浮沉雨打萍。", "惶恐滩头说惶恐，", "零丁洋里叹零丁。", "人生自古谁无死？", "留取丹心照汗青。"], translation: '', hint: '' }, // P0233
  { id: "competition-p0234", title: "山坡羊·潼关怀古", author: "张养浩", dynasty: "元", level: 3, source: '拓展', grade: "九下", themes: ["散曲", "山水风景", "忧民讽刺", "咏史怀古"], lines: ["峰峦如聚，", "波涛如怒，", "山河表里潼关路。", "望西都，", "意踌躇。", "伤心秦汉经行处，", "宫阙万间都做了土。", "兴，", "百姓苦；", "亡，", "百姓苦。"], translation: '', hint: '' }, // P0234
  { id: "competition-p0237", title: "相见欢", author: "李煜", dynasty: "五代", level: 3, source: '拓展', grade: "课外", themes: ["词", "愁思孤独", "咏秋"], lines: ["无言独上西楼，", "月如钩。", "寂寞梧桐深院锁清秋。", "剪不断，", "理还乱，", "是离愁。", "别是一般滋味在心头。"], translation: '', hint: '' }, // P0237
  { id: "competition-p0238", title: "虞美人", author: "李煜", dynasty: "五代", level: 3, source: '拓展', grade: "课外", themes: ["词", "咏月", "愁思孤独"], lines: ["春花秋月何时了？", "往事知多少。", "小楼昨夜又东风，", "故国不堪回首月明中。", "雕栏玉砌应犹在，", "只是朱颜改。", "问君能有几多愁？", "恰似一江春水向东流。"], translation: '', hint: '' }, // P0238
  { id: "competition-p0239", title: "雨霖铃", author: "柳永", dynasty: "宋", level: 4, source: '拓展', grade: "课外", themes: ["词", "送别友情", "爱情相思", "咏秋", "长诗"], lines: ["寒蝉凄切，", "对长亭晚，", "骤雨初歇。", "都门帐饮无绪，", "留恋处，", "兰舟催发。", "执手相看泪眼，", "竟无语凝噎。", "念去去，", "千里烟波，", "暮霭沉沉楚天阔。", "多情自古伤离别，", "更那堪，", "冷落清秋节！", "今宵酒醒何处？", "杨柳岸，", "晓风残月。", "此去经年，", "应是良辰好景虚设。", "便纵有千种风情，", "更与何人说？"], translation: '', hint: '' }, // P0239
  { id: "competition-p0240", title: "念奴娇·赤壁怀古", author: "苏轼", dynasty: "宋", level: 4, source: '拓展', grade: "课外", themes: ["词", "山水风景", "咏史怀古", "长诗"], lines: ["大江东去，", "浪淘尽，", "千古风流人物。", "故垒西边，", "人道是，", "三国周郎赤壁。", "乱石穿空，", "惊涛拍岸，", "卷起千堆雪。", "江山如画，", "一时多少豪杰。", "遥想公瑾当年，", "小乔初嫁了，", "雄姿英发。", "羽扇纶巾，", "谈笑间，", "樯橹灰飞烟灭。", "故国神游，", "多情应笑我，", "早生华发。", "人生如梦，", "一尊还酹江月。"], translation: '', hint: '' }, // P0240
  { id: "competition-p0241", title: "青玉案·元夕", author: "辛弃疾", dynasty: "宋", level: 4, source: '拓展', grade: "课外", themes: ["词", "节日节令", "咏春", "长诗"], lines: ["东风夜放花千树。", "更吹落、星如雨。", "宝马雕车香满路。", "凤箫声动，", "玉壶光转，", "一夜鱼龙舞。", "蛾儿雪柳黄金缕。", "笑语盈盈暗香去。", "众里寻他千百度。", "蓦然回首，", "那人却在，", "灯火阑珊处。"], translation: '', hint: '' }, // P0241
  { id: "competition-p0242", title: "春江花月夜（节选）", author: "张若虚", dynasty: "唐", level: 4, source: '拓展', grade: "课外", themes: ["七言古诗", "山水风景", "咏春", "咏月", "长诗"], lines: ["春江潮水连海平，", "海上明月共潮生。", "滟滟随波千万里，", "何处春江无月明！", "江流宛转绕芳甸，", "月照花林皆似霰。", "空里流霜不觉飞，", "汀上白沙看不见。", "江天一色无纤尘，", "皎皎空中孤月轮。", "江畔何人初见月？", "江月何年初照人？", "人生代代无穷已，", "江月年年望相似。"], translation: '', hint: '' }, // P0242
  { id: "competition-p0244", title: "送春", author: "王令", dynasty: "宋", level: 2, source: '拓展', grade: "课外", themes: ["七言绝句", "咏春", "惜春"], lines: ["三月残花落更开，", "小檐日日燕飞来。", "子规夜半犹啼血，", "不信东风唤不回。"], translation: '三月残花落了又开，小檐下燕子天天飞来；杜鹃半夜还在啼血，不信春风唤不回来。', hint: '' }, // P0244
  { id: "competition-p0245", title: "清平乐·六盘山", author: "毛泽东", dynasty: "现代", level: 3, source: '拓展', grade: "课外", themes: ["词", "咏秋", "励志报国"], lines: ["天高云淡，", "望断南飞雁。", "不到长城非好汉，", "屈指行程二万。", "六盘山上高峰，", "红旗漫卷西风。", "今日长缨在手，", "何时缚住苍龙？"], translation: '天高云淡，南飞雁渐渐远去；不到长城就不是好汉，屈指已走过二万里。六盘山高峰红旗迎风，今天长缨在手，何时能擒住强敌？', hint: '南飞雁、二万里、山顶红旗。' }, // P0245
  { id: "competition-p0246", title: "秋夜寄邱二十二员外", author: "韦应物", dynasty: "唐", level: 1, source: '拓展', grade: "课外", themes: ["五言绝句", "咏秋", "赠友酬唱"], lines: ["怀君属秋夜，", "散步咏凉天。", "山空松子落，", "幽人应未眠。"], translation: '在这秋夜想念你，散步吟咏凉天；山中空寂，松子落下，我想你这位幽居的人应该还没睡。', hint: '' }, // P0246
  { id: "competition-p0247", title: "长安遇冯著", author: "韦应物", dynasty: "唐", level: 3, source: '拓展', grade: "课外", themes: ["五言律诗", "咏春", "赠友酬唱"], lines: ["客从东方来，", "衣上灞陵雨。", "问客何为来，", "采山因买斧。", "冥冥花正开，", "飏飏燕新乳。", "昨别今已春，", "鬓丝生几缕。"], translation: '客人从东方来，衣上还带着灞陵的雨；问他为何而来，说是要上山采木买斧。花开得幽暗茂盛，新燕轻快地哺雏；昨天才分别，如今已是春天，两鬓又添了几缕白发。', hint: '' }, // P0247
  { id: "competition-p0248", title: "寄全椒山中道士", author: "韦应物", dynasty: "唐", level: 3, source: '拓展', grade: "课外", themes: ["五言律诗", "咏秋", "隐逸闲适", "赠友酬唱"], lines: ["今朝郡斋冷，", "忽念山中客。", "涧底束荆薪，", "归来煮白石。", "欲持一瓢酒，", "远慰风雨夕。", "落叶满空山，", "何处寻行迹。"], translation: '今早郡斋寒冷，忽然想起山中的你；你在涧底捆柴，回来煮白石充饥。我想带一瓢酒，在风雨之夜远道去慰问；可落叶铺满空山，到哪里寻找你的行迹？', hint: '' }, // P0248
  { id: "competition-p0249", title: "长安春望", author: "卢纶", dynasty: "唐", level: 3, source: '拓展', grade: "课外", themes: ["七言律诗", "思乡怀人", "咏春"], lines: ["东风吹雨过青山，", "却望千门草色闲。", "家在梦中何日到，", "春生江上几人还。", "川原缭绕浮云外，", "宫阙参差落照间。", "谁念为儒逢世难，", "独将衰鬓客秦关。"], translation: '', hint: '' }, // P0249
  { id: "competition-p0250", title: "晚次鄂州", author: "卢纶", dynasty: "唐", level: 3, source: '拓展', grade: "课外", themes: ["七言律诗", "思乡怀人", "咏秋"], lines: ["云开远见汉阳城，", "犹是孤帆一日程。", "估客昼眠知浪静，", "舟人夜语觉潮生。", "三湘衰鬓逢秋色，", "万里归心对月明。", "旧业已随征战尽，", "更堪江上鼓鼙声。"], translation: '', hint: '' }, // P0250
  { id: "competition-p0251", title: "苏幕遮·怀旧", author: "范仲淹", dynasty: "宋", level: 4, source: '拓展', grade: "课外", themes: ["词", "山水风景", "愁思孤独", "咏秋", "思乡怀人", "长诗"], lines: ["碧云天，", "黄叶地。", "秋色连波，", "波上寒烟翠。", "山映斜阳天接水。", "芳草无情，", "更在斜阳外。", "黯乡魂，", "追旅思。", "夜夜除非，", "好梦留人睡。", "明月楼高休独倚。", "酒入愁肠，", "化作相思泪。"], translation: '', hint: '' }, // P0251
  { id: "competition-p0252", title: "琵琶行（节选）", author: "白居易", dynasty: "唐", level: 4, source: '拓展', grade: "课外", themes: ["古体诗", "山水风景", "咏月", "音乐描写", "咏秋", "长诗"], lines: ["大弦嘈嘈如急雨，", "小弦切切如私语。", "嘈嘈切切错杂弹，", "大珠小珠落玉盘。", "间关莺语花底滑，", "幽咽泉流冰下难。", "冰泉冷涩弦凝绝，", "凝绝不通声暂歇。", "别有幽愁暗恨生，", "此时无声胜有声。", "银瓶乍破水浆迸，", "铁骑突出刀枪鸣。", "曲终收拨当心画，", "四弦一声如裂帛。", "东船西舫悄无言，", "唯见江心秋月白。"], translation: '', hint: '' }, // P0252
  { id: "competition-p0253", title: "渡百里湖", author: "查慎行", dynasty: "清", level: 3, source: '拓展', grade: "课外", themes: ["五言律诗", "山水风景", "咏秋", "忧民讽刺"], lines: ["湖面宽千顷，", "湖流浅半篙。", "远帆如不动，", "原树竞相高。", "岁已占秋旱，", "民犹望雨膏。", "涸鳞如可拯，", "吾敢畏波涛。"], translation: '', hint: '' }, // P0253
  { id: "competition-p0254", title: "孔雀东南飞（节选）", author: "佚名", dynasty: "汉", level: 3, source: '拓展', grade: "课外", themes: ["乐府诗", "叙事诗", "爱情相思"], lines: ["孔雀东南飞，", "五里一徘徊。", "十三能织素，", "十四学裁衣，", "十五弹箜篌，", "十六诵诗书。", "十七为君妇，", "心中常苦悲。"], translation: '', hint: '' }, // P0254
];

export const competitionPoemMeta: Record<string, { season: Season | null; genre: Genre }> = {

  "competition-p0004": { season: null, genre: "咏物言志" },
  "competition-p0007": { season: null, genre: "咏物言志" },
  "competition-p0008": { season: null, genre: "咏物言志" },
  "competition-p0009": { season: "冬", genre: "咏物言志" },
  "competition-p0010": { season: null, genre: "咏物言志" },
  "competition-p0011": { season: null, genre: "哲理励志" },
  "competition-p0012": { season: "秋", genre: "咏物言志" },
  "competition-p0015": { season: null, genre: "哲理励志" },
  "competition-p0021": { season: null, genre: "山水田园" },
  "competition-p0022": { season: null, genre: "山水田园" },
  "competition-p0023": { season: null, genre: "咏物言志" },
  "competition-p0024": { season: "秋", genre: "咏物言志" },
  "competition-p0025": { season: null, genre: "赠友送别" },
  "competition-p0031": { season: null, genre: "边塞征战" },
  "competition-p0042": { season: null, genre: "山水田园" },
  "competition-p0044": { season: null, genre: "童趣生活" },
  "competition-p0045": { season: null, genre: "咏物言志" },
  "competition-p0046": { season: null, genre: "咏物言志" },
  "competition-p0048": { season: null, genre: "咏物言志" },
  "competition-p0050": { season: null, genre: "赠友送别" },
  "competition-p0056": { season: "秋", genre: "咏物言志" },
  "competition-p0061": { season: "春", genre: "咏物言志" },
  "competition-p0063": { season: null, genre: "咏物言志" },
  "competition-p0068": { season: null, genre: "羁旅思乡" },
  "competition-p0072": { season: "春", genre: "咏物言志" },
  "competition-p0073": { season: null, genre: "咏物言志" },
  "competition-p0074": { season: null, genre: "赠友送别" },
  "competition-p0077": { season: "冬", genre: "咏物言志" },
  "competition-p0078": { season: null, genre: "童趣生活" },
  "competition-p0079": { season: null, genre: "哲理励志" },
  "competition-p0082": { season: "春", genre: "咏物言志" },
  "competition-p0092": { season: null, genre: "哲理励志" },
  "competition-p0093": { season: "春", genre: "咏物言志" },
  "competition-p0094": { season: null, genre: "羁旅思乡" },
  "competition-p0095": { season: "春", genre: "山水田园" },
  "competition-p0098": { season: null, genre: "咏物言志" },
  "competition-p0105": { season: "夏", genre: "咏物言志" },
  "competition-p0106": { season: null, genre: "哲理励志" },
  "competition-p0107": { season: "冬", genre: "哲理励志" },
  "competition-p0108": { season: null, genre: "赠友送别" },
  "competition-p0110": { season: null, genre: "哲理励志" },
  "competition-p0111": { season: null, genre: "咏物言志" },
  "competition-p0154": { season: "秋", genre: "哲理励志" },
  "competition-p0155": { season: null, genre: "赠友送别" },
  "competition-p0159": { season: null, genre: "羁旅思乡" },
  "competition-p0163": { season: null, genre: "边塞征战" },
  "competition-p0164": { season: null, genre: "边塞征战" },
  "competition-p0165": { season: null, genre: "羁旅思乡" },
  "competition-p0168": { season: "春", genre: "咏物言志" },
  "competition-p0171": { season: null, genre: "哲理励志" },
  "competition-p0172": { season: null, genre: "咏物言志" },
  "competition-p0173": { season: null, genre: "咏物言志" },
  "competition-p0180": { season: null, genre: "咏物言志" },
  "competition-p0181": { season: null, genre: "哲理励志" },
  "competition-p0182": { season: "冬", genre: "赠友送别" },
  "competition-p0183": { season: null, genre: "哲理励志" },
  "competition-p0184": { season: null, genre: "咏物言志" },
  "competition-p0185": { season: "春", genre: "羁旅思乡" },
  "competition-p0186": { season: "秋", genre: "咏物言志" },
  "competition-p0187": { season: null, genre: "咏物言志" },
  "competition-p0188": { season: null, genre: "羁旅思乡" },
  "competition-p0189": { season: null, genre: "羁旅思乡" },
  "competition-p0190": { season: null, genre: "山水田园" },
  "competition-p0191": { season: null, genre: "咏物言志" },
  "competition-p0193": { season: null, genre: "边塞征战" },
  "competition-p0194": { season: null, genre: "山水田园" },
  "competition-p0195": { season: null, genre: "咏物言志" },
  "competition-p0196": { season: null, genre: "咏物言志" },
  "competition-p0198": { season: null, genre: "赠友送别" },
  "competition-p0201": { season: null, genre: "咏物言志" },
  "competition-p0202": { season: null, genre: "咏物言志" },
  "competition-p0203": { season: null, genre: "边塞征战" },
  "competition-p0204": { season: "秋", genre: "山水田园" },
  "competition-p0205": { season: "冬", genre: "咏物言志" },
  "competition-p0206": { season: null, genre: "哲理励志" },
  "competition-p0207": { season: null, genre: "赠友送别" },
  "competition-p0208": { season: null, genre: "咏物言志" },
  "competition-p0209": { season: "秋", genre: "羁旅思乡" },
  "competition-p0210": { season: null, genre: "山水田园" },
  "competition-p0211": { season: null, genre: "边塞征战" },
  "competition-p0212": { season: "秋", genre: "羁旅思乡" },
  "competition-p0213": { season: null, genre: "山水田园" },
  "competition-p0214": { season: null, genre: "山水田园" },
  "competition-p0215": { season: "春", genre: "咏物言志" },
  "competition-p0216": { season: null, genre: "羁旅思乡" },
  "competition-p0218": { season: "秋", genre: "边塞征战" },
  "competition-p0219": { season: null, genre: "哲理励志" },
  "competition-p0220": { season: null, genre: "边塞征战" },
  "competition-p0221": { season: "秋", genre: "节日民俗" },
  "competition-p0222": { season: null, genre: "咏物言志" },
  "competition-p0223": { season: null, genre: "咏物言志" },
  "competition-p0224": { season: "秋", genre: "节日民俗" },
  "competition-p0225": { season: null, genre: "边塞征战" },
  "competition-p0226": { season: null, genre: "羁旅思乡" },
  "competition-p0227": { season: null, genre: "赠友送别" },
  "competition-p0228": { season: null, genre: "咏物言志" },
  "competition-p0229": { season: null, genre: "羁旅思乡" },
  "competition-p0230": { season: "冬", genre: "赠友送别" },
  "competition-p0231": { season: null, genre: "羁旅思乡" },
  "competition-p0232": { season: null, genre: "咏物言志" },
  "competition-p0233": { season: null, genre: "哲理励志" },
  "competition-p0234": { season: null, genre: "山水田园" },
  "competition-p0237": { season: null, genre: "咏物言志" },
  "competition-p0238": { season: null, genre: "咏物言志" },
  "competition-p0239": { season: null, genre: "赠友送别" },
  "competition-p0240": { season: null, genre: "山水田园" },
  "competition-p0241": { season: null, genre: "节日民俗" },
  "competition-p0242": { season: "春", genre: "山水田园" },
  "competition-p0244": { season: "春", genre: "赠友送别" },
  "competition-p0246": { season: "秋", genre: "咏物言志" },
  "competition-p0247": { season: null, genre: "咏物言志" },
  "competition-p0248": { season: null, genre: "咏物言志" },
  "competition-p0249": { season: "春", genre: "羁旅思乡" },
  "competition-p0250": { season: null, genre: "咏物言志" },
  "competition-p0251": { season: null, genre: "山水田园" },
  "competition-p0252": { season: null, genre: "边塞征战" },
  "competition-p0253": { season: null, genre: "山水田园" },
  "competition-p0254": { season: null, genre: "哲理励志" },
};

export const competitionBookGrade: Record<string, SchoolGrade> = {

  "competition-p0004": 1,
  "competition-p0007": 1,
  "competition-p0008": 1,
  "competition-p0009": 1,
  "competition-p0010": 1,
  "competition-p0011": 1,
  "competition-p0012": 1,
  "competition-p0015": 1,
  "competition-p0021": 1,
  "competition-p0022": 1,
  "competition-p0023": 1,
  "competition-p0024": 1,
  "competition-p0025": 1,
  "competition-p0031": 1,
  "competition-p0042": 2,
  "competition-p0044": 2,
  "competition-p0045": 2,
  "competition-p0046": 2,
  "competition-p0048": 2,
  "competition-p0050": 2,
  "competition-p0056": 2,
  "competition-p0061": 2,
  "competition-p0063": 2,
  "competition-p0068": 3,
  "competition-p0072": 3,
  "competition-p0073": 3,
  "competition-p0074": 3,
  "competition-p0077": 3,
  "competition-p0078": 3,
  "competition-p0079": 3,
  "competition-p0082": 3,
  "competition-p0092": 3,
  "competition-p0093": 3,
  "competition-p0094": 3,
  "competition-p0095": 3,
  "competition-p0098": 4,
  "competition-p0105": 4,
  "competition-p0106": 4,
  "competition-p0107": 4,
  "competition-p0108": 4,
  "competition-p0110": 4,
  "competition-p0111": 4,
};

export const competitionComprehension: Record<string, Comprehension> = {

  "competition-p0004": "easy",
  "competition-p0007": "easy",
  "competition-p0008": "easy",
  "competition-p0009": "easy",
  "competition-p0010": "easy",
  "competition-p0011": "easy",
  "competition-p0012": "easy",
  "competition-p0015": "easy",
  "competition-p0021": "easy",
  "competition-p0022": "easy",
  "competition-p0023": "easy",
  "competition-p0024": "easy",
  "competition-p0025": "easy",
  "competition-p0031": "easy",
  "competition-p0042": "easy",
  "competition-p0044": "easy",
  "competition-p0045": "easy",
  "competition-p0046": "easy",
  "competition-p0048": "easy",
  "competition-p0050": "easy",
  "competition-p0056": "easy",
  "competition-p0061": "easy",
  "competition-p0063": "easy",
  "competition-p0068": "easy",
  "competition-p0072": "easy",
  "competition-p0073": "easy",
  "competition-p0074": "easy",
  "competition-p0077": "easy",
  "competition-p0078": "easy",
  "competition-p0079": "easy",
  "competition-p0082": "easy",
  "competition-p0092": "easy",
  "competition-p0093": "easy",
  "competition-p0094": "easy",
  "competition-p0095": "easy",
  "competition-p0098": "mid",
  "competition-p0105": "mid",
  "competition-p0106": "mid",
  "competition-p0107": "mid",
  "competition-p0108": "mid",
  "competition-p0110": "mid",
  "competition-p0111": "mid",
  "competition-p0154": "hard",
  "competition-p0155": "hard",
  "competition-p0159": "hard",
  "competition-p0163": "hard",
  "competition-p0164": "hard",
  "competition-p0165": "hard",
  "competition-p0168": "hard",
  "competition-p0171": "hard",
  "competition-p0172": "hard",
  "competition-p0173": "hard",
  "competition-p0180": "hard",
  "competition-p0181": "hard",
  "competition-p0182": "hard",
  "competition-p0183": "hard",
  "competition-p0184": "hard",
  "competition-p0185": "hard",
  "competition-p0186": "hard",
  "competition-p0187": "hard",
  "competition-p0188": "hard",
  "competition-p0189": "hard",
  "competition-p0190": "hard",
  "competition-p0191": "hard",
  "competition-p0193": "hard",
  "competition-p0194": "hard",
  "competition-p0195": "hard",
  "competition-p0196": "hard",
  "competition-p0198": "hard",
  "competition-p0201": "hard",
  "competition-p0202": "hard",
  "competition-p0203": "hard",
  "competition-p0204": "hard",
  "competition-p0205": "hard",
  "competition-p0206": "hard",
  "competition-p0207": "hard",
  "competition-p0208": "hard",
  "competition-p0209": "hard",
  "competition-p0210": "hard",
  "competition-p0211": "hard",
  "competition-p0212": "hard",
  "competition-p0213": "hard",
  "competition-p0214": "hard",
  "competition-p0215": "hard",
  "competition-p0216": "hard",
  "competition-p0218": "hard",
  "competition-p0219": "hard",
  "competition-p0220": "hard",
  "competition-p0221": "hard",
  "competition-p0222": "hard",
  "competition-p0223": "hard",
  "competition-p0224": "hard",
  "competition-p0225": "hard",
  "competition-p0226": "hard",
  "competition-p0227": "hard",
  "competition-p0228": "hard",
  "competition-p0229": "hard",
  "competition-p0230": "hard",
  "competition-p0231": "hard",
  "competition-p0232": "hard",
  "competition-p0233": "hard",
  "competition-p0234": "hard",
  "competition-p0237": "mid",
  "competition-p0238": "mid",
  "competition-p0239": "mid",
  "competition-p0240": "mid",
  "competition-p0241": "mid",
  "competition-p0242": "mid",
  "competition-p0244": "mid",
  "competition-p0246": "mid",
  "competition-p0247": "mid",
  "competition-p0248": "mid",
  "competition-p0249": "mid",
  "competition-p0250": "mid",
  "competition-p0251": "mid",
  "competition-p0252": "mid",
  "competition-p0253": "mid",
  "competition-p0254": "mid",
};
