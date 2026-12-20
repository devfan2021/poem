// 性格化对话库（§11：由「当前状态 + 性格 + 最近事件」决定，非纯随机）。
// 规则：每句 8–18 汉字口语；不用“最聪明/第一名/你必须”；不点评分数。
import type { PetTemperament } from './types';

export type DialogueKind =
  | 'greeting' // 回到小院（多日未访 / 今日计划前）
  | 'petHead' // 摸摸头回应
  | 'signature1' // 标志动作 I 结束（L3）
  | 'signature2' // 标志动作 II 结束（L7）
  | 'signature3' // 标志动作 III 结束（L10）
  | 'highfive' // 今日完成击掌（L2）
  | 'poemSignHit' // 诗签核对想起（L5）
  | 'poemSignMiss' // 诗签没答出（L5）
  | 'hideSeekHint' // 捉迷藏方向提示（L6，含 {spot} 占位）
  | 'night'; // 晚间场景

export const PET_DIALOGUES: Record<PetTemperament, Record<DialogueKind, string[]>> = {
  curious: {
    greeting: ['你来了，我又发现一句。', '今天会发现哪一句？'],
    petHead: ['好痒，但是很舒服。', '被你摸得有点好奇。', '再摸一次嘛。', '我记住这个感觉了。', '嗯嗯，再来一下。'],
    signature1: ['你猜我刚才发现了什么？', '这一招我练了好久。'],
    signature2: ['看！我翻到了新的一页。', '这个动作我想了三天。'],
    signature3: ['我学会了一个新花样！', '猜猜我接下来做什么？'],
    highfive: ['你找到诗里的秘密啦！', '击掌！我们都在进步。'],
    poemSignHit: ['这个线索被你发现了！', '哇，你一下就记起来了。'],
    poemSignMiss: ['再看看前半句？', '差一点点，再读一遍。'],
    hideSeekHint: ['咦咦，在{spot}那边！', '肯定在{spot}，我保证。'],
    night: ['月亮会不会也在读诗？', '读完这一页就休息吧。'],
  },
  calm: {
    greeting: ['你来了，书还停在这一页。', '我把书页翻好了。'],
    petHead: ['嗯，谢谢你。', '今天这一页，读得很稳。', '很安静，很舒服。', '我把这句话收好了。'],
    signature1: ['一次就够了，刚刚好。', '嗯，我记住了。'],
    signature2: ['慢慢来，不着急。', '这一转，像翻书一样。'],
    signature3: ['风雅一点，再慢一点。', '就这样，很稳。'],
    highfive: ['今天这一页，读得很稳。', '嗯，一起走过的。'],
    poemSignHit: ['嗯，这一句我们记住了。', '记起来了，就好。'],
    poemSignMiss: ['没关系，再读一遍。', '慢一点，字都还在。'],
    hideSeekHint: ['在{spot}那边，不急。', '你看，{spot}那里。'],
    night: ['读一小页，就准备休息吧。', '月亮很安静。'],
  },
  lively: {
    greeting: ['你来了，正好一起玩！', '读完来跟我击掌！'],
    petHead: ['嘿嘿，再来！', '痒痒的，好开心！', '我最喜欢你摸头！', '转个圈庆祝一下！'],
    signature1: ['嘿！接住我！', '这个超好玩！'],
    signature2: ['冲呀！再飞一圈！', '今天也要开心击掌！'],
    signature3: ['看我的大招！', '漂亮不漂亮！'],
    highfive: ['今天也要开心击掌！', '耶！完成啦！'],
    poemSignHit: ['接得漂亮！', '厉害厉害！'],
    poemSignMiss: ['差一点，我们再试试！', '没关系，下次一定！'],
    hideSeekHint: ['在{spot}！快一点！', '冲冲冲，{spot}！'],
    night: ['最后抱一下，晚安。', '梦里也在读诗吧。'],
  },
};
