import { STRATEGIES } from '../strategies/decide.js';
import { SHIP } from '../simulation/trade.js';
import { shuffled } from '../simulation/random.js';

export const SEASONS = 6;

export const reality = '在一次性、匿名的交易里，不发货总比发货划算，所以市场萎缩。现实中靠银行、支付平台这类“可信第三方”托底。比特币白皮书要回答的正是：没有第三方时，陌生人之间还能不能完成可信的交易？';

export const prologue = [
  "晨雾还没散，你背着一只木箱走进了镇口的集市。",
  "早春的风带着一点薄寒，贴着地皮游走，把雾一缕一缕扯开，又一缕一缕合上。雾里隐约是一排排青石台，石面被无数只手磨得发亮，像一张张摊开的、没有字的纸。",
  "这里没有银行，没有衙门，也没有人认识谁。摊位与摊位之间没有招牌，只有石台，交易全凭一句“我信你”。",
  "你把木箱放在脚边，掀开盖子。箱里是你要卖的货，和 10 枚铜币，那是你全部的本钱。铜币在箱底轻轻碰了一下，声音很小，你却听得清清楚楚。"
];

export const tradeRules = [
  "石台的边沿刻着几行字，不知是哪一年的手笔，刀痕已被磨得发钝。你蹲下来，一个字一个字地读。",
  "每一笔交易，你和对方各把一只包裹放上石台。包裹里要么是货，要么只是一块石头。双方一齐交出，一齐掀开，谁也看不见对方的选择，直到布揭开的那一刻。",
  "石沿上的账，是这样刻的：",
  "*两边是货，各得二枚。*",
  "*我给货，他给石：我失一枚，他得三枚。*",
  "*我给石，他给货：我得三枚，他失一枚。*",
  "*两边是石，各得零枚。*",
  "刻字的人大概只想把话说得短些。可你读着读着，心里却咯噔一下：不管对方给什么，你给的若是石头，总比给货多得一枚。",
  "你没有出声，把这个念头按了下去，像按住一只想从箱子里跳出来的蟋蟀。"
];

export const encounters = [
  {
    "id": "stranger",
    "name": "斗笠人",
    "strategy": "always-stone",
    "story": "一位戴斗笠的陌生人走到石台对面，朝你点了点头，没有说话。斗笠压得很低，只露出下巴上一圈青色的胡茬。你从没见过他，他也不认识你。他的包裹已经放上石台，盖着布，看不出里面是什么。",
    "outcomes": [
      "两个包裹同时被掀开。你的包裹里，是你精心挑选的货物；他的包裹里，是一块灰扑扑的石头。斗笠人不慌不忙，把货物收进怀里，压了压帽檐，转身走进人群，再没回头。你低头看了看钱包，数了两遍。",
      "两块石头并排躺在石台上，灰扑扑的，一模一样。斗笠人看看石头，又看看你，嘴角动了动，不知是笑还是别的什么。他收起包裹，消失在雾里。"
    ]
  },
  {
    "id": "basket",
    "name": "挎竹篮的女人",
    "strategy": "always-ship",
    "story": "这次是个挎着竹篮的女人，篮子里装着些你叫不出名字的干果。她冲你笑了笑，笑容很平常。你不认识她，也没人认识她。没有谁能告诉你，她上一次交易时做了什么。",
    "outcomes": [
      "她的包裹里，是一把晒得金黄的干果，码得整整齐齐。你的货也到了她手里，她小心地放进竹篮，用布盖好，朝你点点头：“谢谢你呀。”篮子在她臂弯里轻轻晃着，走远了。",
      "她的包裹里，是一把晒得金黄的干果，码得整整齐齐。她愣了一下，低头看了看石台上的石头，又抬头看了看你。笑容慢慢从她脸上褪去，但她什么也没说。她把石头轻轻推回你面前，抱起空了的竹篮，转身融进了人群。你把干果收进木箱，沉甸甸的。"
    ],
    "cargo": "干果",
    "cargoImage": "fruit"
  },
  {
    "id": "cart",
    "name": "推独轮车的年轻人",
    "strategy": "always-stone",
    "story": "走来的是个推着独轮车的年轻人，车上堆着几卷粗布。他满头是汗，一边擦脸一边在石台前站定。你从没见过他，他也不认识你。过了今天，大概也不会再见。",
    "outcomes": [
      "他把你的货接过去，看都没看就塞进车里，推起独轮车走了。车轮碾过石板，吱呀吱呀，很快被集市的嘈杂吞没。石台上留下他那块石头。",
      "他掀开布，里面也是一块石头。他“嗐”了一声，抹了把汗，像是早就料到，随手把石头往车上一扔，推着车走了。石头在粗布卷里滚了两下，不见了。"
    ]
  },
  {
    "id": "fisher",
    "name": "提鱼篓的老汉",
    "strategy": "always-ship",
    "story": "又是一张陌生的脸，一位提着鱼篓的老汉。他站在石台对面，慢悠悠地捋着胡子，等你出手。包裹盖着布，纹丝不动，布角上还沾着一点鱼鳞，在雾里闪了一下。",
    "outcomes": [
      "老汉把包裹往前一推，示意你先看。布掀开，里面是一小捆干净的麻绳，他给了真货。你的货到了他手里，他掂了掂，满意地点点头：“好东西，好东西。”",
      "布掀开，里面是一小捆干净的麻绳，他给了真货。老汉低头看着石台上的石头，捋胡子的手停在半空，许久，才说了一句：“我这把年纪了，原本以为……”他没有说完，卷起麻绳，慢吞吞地走了。"
    ],
    "cargo": "麻绳",
    "cargoImage": "rope"
  },
  {
    "id": "healer",
    "name": "背药箱的游方郎中",
    "strategy": "always-stone",
    "story": "一位背药箱的游方郎中，胡子花白，袖口沾着药渍，说话客气极了：“小友，请，请。”他的包裹放在石台上，布叠得方方正正，像他的人一样周到。",
    "outcomes": [
      "他把你的货塞进药箱，一边道谢一边走远了。“多谢，多谢”的声音一路飘过去，石台上只留下一块石头。",
      "他掀开布，里面也是一块石头。郎中的笑容纹丝不动，仍是那副客客气气的模样：“彼此彼此，彼此彼此。”他背起药箱走了，药箱里叮叮当当。"
    ]
  },
  {
    "id": "flower",
    "name": "卖花的老妇",
    "strategy": "always-ship",
    "story": "一位卖花的老妇，臂弯里挎着一只扁篮，篮里是几枝早开的杏花，花瓣上还挂着雾水。她看你的眼神很专注，像在认一个多年前见过的人，其实她并不认识你。",
    "outcomes": [
      "她的包裹里，是一枝开得最好的杏花，根用湿布裹着。她把花递到你手里，没说话，只是笑。你的货放进了她篮底，花香一直追着你走出好几步。",
      "她的包裹里，是一枝开得最好的杏花，根用湿布裹着。她把花放在你手边，才低头看到石台上的石头。她愣了很久，把石头拿起来，在手心里掂了掂，轻声说：“这块倒是挺光滑的。”然后把它放回石台，走了。"
    ],
    "cargo": "杏花",
    "cargoImage": "blossom"
  },
  {
    "id": "grinder",
    "name": "磨刀匠",
    "strategy": "always-stone",
    "story": "磨刀匠肩上扛着一条长凳，凳腿上绑着磨石和水罐，腰间一串刀剪叮当作响。他在石台前站定，上下打量你，目光像在掂一把刀的分量。",
    "outcomes": [
      "他收下货物，丢下一块石头，扛起长凳就走，水罐里的水洒了一路，在青石板上画出一道细细的、没人在意的线。",
      "他掀开布，也是一块石头。磨刀匠低低地笑了一声，把石头往磨石上蹭了蹭，连火星也没蹭出一个。“行，”他说，“是个懂行的。”"
    ]
  },
  {
    "id": "water",
    "name": "挑水的汉子",
    "strategy": "always-ship",
    "story": "一个挑水的汉子，两只木桶在肩上一颠一颠，水面晃着晨光。他把扁担放下，用袖子擦了擦手，才去碰那只包裹，像是怕弄脏了它。",
    "outcomes": [
      "他的包裹里是一小袋粗盐。你的货到了他手里，他郑重地放进桶边的布袋，说了声“多谢”，这才重新把扁担搭上肩。水声一路晃远。",
      "他的包裹里是一小袋粗盐。他看到石头，没有恼，只是沉默了一会儿，把石头捡起来，丢进水桶，“咚”的一声。他挑着水走了，桶里的水荡了很久。"
    ],
    "cargo": "粗盐",
    "cargoImage": "salt"
  }
];

export const walletNotes = [
  [
    "两只包裹对着打开，货换了货，木箱里多了两枚铜币，叮当两声，很轻，很稳。",
    "没有人多说一句话。交易就这样完成了，像水流过石缝。",
    "铜币落进手心，还带着对方的体温。"
  ],
  [
    "铜币少了一枚，木箱里的响声空了一块。",
    "你对着那块石头看了很久。它很普通，哪儿也不像货。",
    "风从石台边吹过，凉意从袖口钻了进来。"
  ],
  [
    "三枚铜币落进木箱，响得又脆又亮。你没有去看对方离去的背影。",
    "你的钱包是热的，别处却有点凉。",
    "赚来的铜币沉甸甸的，不知为什么，却不太好拿。"
  ],
  [
    "两块石头并排躺着，谁也没占到便宜，谁也没吃亏。",
    "一场交易，什么也没留下，只有风。",
    "你们对视了一眼，各自把石头收了回去。"
  ]
];

export const dispersal = "集市散了。雾早已散尽，阳光落在那些空了的石台上，亮得有些刺眼。";

export const dispersalBranches = [
  "你数了数钱包，比来时少了。你想起那个压了压帽檐就走掉的人，想起他连头都没有回。",
  "你数了数钱包，比来时多了。这不奇怪，石沿上那几行字，你早已读懂。可你并不觉得轻松，你想起杏花、竹篮，和水桶里沉下去的那块石头。",
  "你数了数钱包，几乎和来时一样。回想这几轮交易，赚得最多的几笔，偏偏都是你发石头的时候。"
];

export const elderOpening = [
  "长老不知什么时候来到了石台边。他是镇上最老的人，没人记得他从哪一年开始看管这座集市。他从袖子里摸出一把旧算盘，木珠被摩挲得发黑，拨起来像下雨。",
  "他把这一个季度所有商人的账都算了出来，又往下推了几个季度。"
];

export const seasonNotes = [
  "集市里还有一多半的人愿意发货。可发石头的人，总比发货的多赚一枚。",
  "赚得少的人看着赚得多的人，开始学他们。",
  "学的人多了，被骗的人也多了。有人在傍晚把没卖出去的货原样挑回家，什么话也没说。",
  "集市渐渐稀了。砍价声没有了，吆喝声没有了，只剩石头落在石台上的闷响。",
  "集市里没有一个人愿意发货了。石台上摆满了石头，谁都赚不到钱。风一吹，雾又起来，把石头都盖住了。"
];

export const elderClosing = "“石头换石头，”长老把算盘一推，“谁也没亏，可谁也没赚。”";

export const coda = [
  "傍晚，长老叹了口气，招呼几个人在集市中央立起一块木牌。牌子是新木的颜色，闻得到松脂味，上面什么都没写，只钉着一排空白的格子。锤声在空旷的集市里回得很远。",
  "你走近了一步。"
];

export const strategyNames = {
  [STRATEGIES.SHIP]: { label: '老好人', mark: '发', description: '每次都交出真货，即使以前吃过亏。' },
  [STRATEGIES.STONE]: { label: '骗子', mark: '石', description: '包裹里永远只有石头。碰上肯发货的人，他照样收下真货。' },
  [STRATEGIES.RECIPROCATE]: {
    label: '以牙还牙', mark: '还', description: '初次见面先发货。再遇到同一个人，就照着对方上次的做法发货或发石头。对方改了，下次也跟着改。',
  },
  [STRATEGIES.GRUDGE]: {
    label: '记仇者', mark: '记', description: '初次见面也先发货。一旦从某人手里收到过石头，往后遇见这个人就一直发石头。',
  },
};

export function selectEncounters(random) {
  const [stranger, basket, ...remaining] = encounters;
  return [stranger, basket, ...shuffled(remaining, random).slice(0, 3)];
}

export function tradeStory(encounter, move) {
  return encounter.outcomes[move === SHIP ? 0 : 1];
}

export function walletNote(event, random) {
  const [player, other] = event.traders;
  const row = (player.move === SHIP ? 0 : 2) + (other.move === SHIP ? 0 : 1);
  return walletNotes[row][random.nextInt(walletNotes[row].length)];
}

export function dispersalNote(transactions, balance, startingBalance) {
  const ships = transactions.filter(({ event }) => event.traders[0].move === SHIP).length;
  const firstSentGoods = transactions[0].event.traders[0].move === SHIP;
  if (ships > transactions.length / 2 && balance < startingBalance && firstSentGoods) {
    return dispersalBranches[0];
  }
  if (ships < transactions.length / 2 && balance > startingBalance) {
    const droppedStoneInBucket = transactions.some(({ encounter, event }) =>
      encounter.id === 'water' && event.traders[0].move !== SHIP);
    const sawBlossom = transactions.some(({ encounter }) => encounter.id === 'flower');
    if (sawBlossom && droppedStoneInBucket) return dispersalBranches[1];
    return '你数了数钱包，比来时多了。这不奇怪，石沿上那几行字，你早已读懂。你想起那个抱起竹篮走远的人。';
  }
  const change = balance === startingBalance ? '和来时一样' : balance > startingBalance ? '比来时多了' : '比来时少了';
  return `你数了数钱包，${change}。你把包布叠好，放回木箱。石台上只剩两道被布角擦过的灰痕。`;
}
