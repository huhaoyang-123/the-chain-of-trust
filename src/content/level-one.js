import { STRATEGIES } from '../strategies/decide.js';
import { SHIP } from '../simulation/trade.js';
import { PLAYER_ID } from './prototype.js';

export const PROLOGUE = '晨雾还没散，你背着一只木箱走进了镇口的集市。这里没有银行，没有衙门，也没有人认识谁。摊位之间只有一块块石台，交易全凭一句“我信你”。你的木箱里有 10 枚铜币作本钱。';
export const CODA = '傍晚，长老叹了口气，招呼几个人在集市中央立起一块木牌。牌子上什么都没写，只钉着一排空白的格子。';
export const SEASONS = 6;

export const encounters = [
  {
    id: 'stranger', name: '戴斗笠的陌生人', strategy: STRATEGIES.STONE, greeting: '',
    story: '一位戴斗笠的陌生人走到石台对面，朝你点了点头，没有说话。你从没见过他，他也不认识你。他的包裹已经放上石台，盖着布，看不出里面是什么。',
    outcomes: [
      '两个包裹同时被掀开。你的包裹里，是你精心挑选的货物；对方的包裹里，是一块灰扑扑的石头。斗笠人把货物收进怀里，压了压帽檐，转身走进人群，再没回头。你低头看了看钱包，数了两遍。',
      '两块灰扑扑的石头并排搁在石台上。斗笠人压了压帽檐，把自己那块石头捡回去，转身走了。你也把手收了回来。',
    ],
  },
  {
    id: 'basket', name: '挎竹篮的女人', strategy: STRATEGIES.SHIP, cargo: '干果',
    story: '这次是个挎着竹篮的女人，篮子里装着些你叫不出名字的干果。她冲你笑了笑，笑容很平常。没有谁能告诉你，她上一次交易时做了什么。',
    greeting: '「借个地方摆篮子。」',
    outcomes: [
      '她把一小袋干果拢到你面前，把你交来的货搁进竹篮。你听见竹篾轻轻响了一声。',
      '她愣了一下，低头看了看石台上的石头，又抬头看了看你。笑容慢慢从她脸上褪去，但她什么也没说。她把石头轻轻推回你面前，抱起空了的竹篮，转身融进了人群。你把干果收进木箱，沉甸甸的。石台边的风有点凉，但你的钱包是热的。',
    ],
  },
  {
    id: 'cart', name: '推独轮车的年轻人', strategy: STRATEGIES.RECIPROCATE, cargo: '粗布',
    story: '他满头是汗，一边擦脸一边在石台前站定，车上堆着几卷粗布。你从没见过他，他也不认识你。过了今天，大概也不会再见。',
    greeting: '「等我把车靠稳。」',
    outcomes: [
      '他解开布结，一卷粗布露了出来。等你也把货递过去，他才把擦汗的布塞回腰间，扶起车把。',
      '他解开布结，一卷粗布露了出来。看清你那边的石头，他把擦汗的布攥在手里，站了一会儿才把车推走。',
    ],
  },
  {
    id: 'fisher', name: '提鱼篓的老汉', strategy: STRATEGIES.SHIP, cargo: '麻绳',
    story: '老汉站在石台对面，慢悠悠地捋着胡子，等你出手。',
    greeting: '「不急。」',
    outcomes: [
      '老汉把包裹往前一推，示意你先看。布掀开，里面是一小捆干净的麻绳，他给了真货。',
      '布掀开，里面是一小捆干净的麻绳。老汉看了看你那块石头，把原先搭在石台上的手收了回来，提起鱼篓。',
    ],
  },
  {
    id: 'healer', name: '背药箱的游方郎中', strategy: STRATEGIES.STONE,
    story: '一位背着药箱的游方郎中停在石台前。他把药箱带子往肩头拢了拢，腾出手，把包裹放到石台上。',
    greeting: '「我还要赶路。」',
    outcomes: [
      '他把你的货塞进药箱，一边道谢一边走远了，石台上只留下一块石头。',
      '两边都是石头。郎中掂了掂自己那块，塞回包布里，重新背好药箱。他没再开口，沿街走了。',
    ],
  },
];

export const storyMarket = { merchants: [{ id: PLAYER_ID }, ...encounters] };

export const strategyNames = {
  [STRATEGIES.SHIP]: { label: '始终发货', mark: '发', description: '每次都交出真货，不管以前收到过什么。' },
  [STRATEGIES.STONE]: { label: '始终发石头', mark: '石', description: '每次都交出石头，不管对方以前怎么选。' },
  [STRATEGIES.RECIPROCATE]: {
    label: '以牙还牙', mark: '还', description: '初次见面先发货。再遇到同一个人，就照着对方上次的做法发货或发石头。对方改了，下次也跟着改。',
  },
  [STRATEGIES.GRUDGE]: {
    label: '记仇者', mark: '记', description: '初次见面也先发货。一旦从某人手里收到过石头，往后遇见这个人就一直发石头。',
  },
};

export function tradeStory(encounter, move) {
  return encounter.outcomes[move === SHIP ? 0 : 1];
}
