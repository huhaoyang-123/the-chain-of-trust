import { PLAYER_ID, levelOneMarket } from './prototype.js';
import { createMarket, visibleMoves } from '../simulation/market.js';
import { shuffled } from '../simulation/random.js';
import { SHIP, STONE } from '../simulation/trade.js';

export const arrival = [
  "一夜春雨，牌子上的松脂味淡了，木纹里还带着湿。它被立在集市正中的老柳树旁，柳絮从枝头一团一团落下来，沾在牌面上，又被风吹走。",
  "你走到木牌前。",
  "长老清了清嗓子，对围过来的商人们宣布：",
  "“从今天起，每笔交易都记在这块公示牌上。镇上的记账先生负责书写，交易一结束，他就在双方名下各添一格：绿格，是这次发了货；红格，是这次发了石头。任何人交易之前，都可以先看对方的记录。”",
  "人群里嗡嗡响起来。有人低头看自己的鞋，有人往后退了半步。",
  "牌上已经写了几行字。陶匠老周的名字后面，是整整齐齐的六个绿格。铁匠老赵的后面，红多绿少，像一片被火燎过的田。货郎阿福的后面，绿格里夹着零星几点红。",
  "你的名字下面一片空白。但从今天起，你每一次的选择，以后所有人都看得见。"
];

export const clerk = [
  "记账先生是个瘦高的人，套着一副洗得发白的袖套，袖口一圈洗不掉的墨痕。他提着笔，在牌子前站得笔直，像一根竹竿。有人和他打招呼，他只点一点头；有人问他写得准不准，他把笔往墨盒里一蘸：“我只管写。”",
  "他的茶杯放在木桌上，一天里续三回水，永远冒着一点热气。"
];

export const merchants = [
  {
    "id": "zhou",
    "name": "陶匠老周",
    "strategy": "always-ship",
    "cargo": "陶碗",
    "cargoImage": "bowl",
    "opening": "石台对面站着一位系着围裙的中年人，手上沾着陶土，指缝里嵌着一层洗不净的灰白。你抬头看了一眼牌子：他连着六个绿格。他的包裹盖着布，放在石台上。",
    "branches": [
      "他上一次被你的石头推回来，似乎一点也没记仇。再见到你，他竟朝你笑了笑，手里还沾着新和的泥：“又来了？”",
      "老周掀开布，里面是一只烧得温润的陶碗，釉色像雾里露出的一小片天。你把货放进他手里，他用拇指摩挲了一下，点点头，把碗往你这边推了推：“好好用。”",
      "老周掀开布，里面是一只烧得温润的陶碗。他低头看了看你的石头，没有说话，把它轻轻推回你面前，转身走开了。"
    ]
  },
  {
    "id": "afu",
    "name": "货郎阿福",
    "strategy": "reciprocate",
    "cargo": "针线",
    "cargoImage": "notions",
    "opening": "货郎阿福挑着担子走来。他没急着摆包裹，先仰头把牌子看了一遍，目光在你名字那一行停了好一会儿。",
    "branches": [
      "他的肩膀松了松，担子往下沉了半分。“是个靠谱的。”他嘟囔了一句。",
      "他盯着你名字后面的红格，沉默了一会儿。他把担子放下，掂了掂手里盖着布的包裹，没有表情。",
      "阿福掀开布，里面是几样针头线脑，规规矩矩码在一起。他把你的货收进担子，扁担往肩上一搭：“下回还找你。”",
      "阿福掀开布，里面是几样针头线脑，规规矩矩码在一起。他怔了怔，随即摇摇头，没有发火，只把针线收回担子。他的目光又落回牌子，看着你名字后面新添的那一格，没再说话。",
      "阿福掀开布，里面是一块石头。他看你一眼，眼里没有愧色，只有一种近乎公平的平静：“上回你怎么对我，这回我怎么对你。”他把你的货收进了担子。",
      "阿福掀开布，里面是一块石头。两块石头并排躺在石台上，谁也没占到便宜。他摇摇头，嘟囔了一句“人家先对我不仗义”，挑起担子走了。"
    ]
  },
  {
    "id": "zhao",
    "name": "铁匠老赵",
    "strategy": "always-stone",
    "cargo": null,
    "cargoImage": null,
    "opening": "铁匠老赵胳膊粗得像两根梁，围裙上烧出几个焦黑的洞。他没看牌子，倒是上下打量了你一眼，把盖着布的包裹往石台上一放，纹丝不动。",
    "branches": [
      "他掀开布，是一块石头，铁一样沉。你的货被他一把拢走，像拢一捆柴。“怪我？”他看你一眼，“牌子上写得明明白白。”",
      "他掀开布，也是一块石头。老赵咧开嘴，笑得一点不脸红：“还行，没白活。”他把石头在手里抛了抛，随手丢进了石台边的水沟。"
    ]
  },
  {
    "id": "herbalist",
    "name": "采药姑娘",
    "strategy": "grudge",
    "cargo": "薄荷",
    "cargoImage": "mint",
    "opening": "采药姑娘背着药篓，裤脚沾着山里的露水和苍耳。她在牌子前站了很久，指尖顺着你名字后面的格子，一格一格数过去。",
    "branches": [
      "数完，她把药篓往地上一放，包裹放上石台。“我被人骗过一次，”她说，“就一次。”",
      "数到最后一格，她嘴角松了松，把药篓换到另一边肩上。",
      "她掀开布，是一块石头。你的货被她放进药篓最底下，压在一捆当归下面。她没有抬头。",
      "两块石头并排躺着。她看看你，又看看石头：“我就知道。”",
      "她的包裹里是一小包晒干的薄荷。她把你的货小心放在药篓里的干草上，像放一件不愿弄醒的东西。",
      "她的包裹里是一小包晒干的薄荷。她看着石头，把薄荷轻轻放回篓里，什么也没给你，什么也没说。转身时，药篓里的草叶沙沙响。"
    ]
  },
  {
    "id": "ferryman",
    "name": "渡口船夫",
    "strategy": "always-ship",
    "cargo": "麻线",
    "cargoImage": "rope",
    "opening": "渡口的船夫肩上搭着湿漉漉的缆绳，手心里全是茧。牌子上他的名字后面，一连八个绿格，绿得有些旧了。他的包裹放在石台上，布角还在滴水。",
    "branches": [
      "他掀开布，里面是一小卷新搓的麻线，带着河水的腥气。你的货到了他手里，他连看也没看，就收进了怀里：“信得过。”",
      "他掀开布，里面是一小卷新搓的麻线。他看了看你的石头，又看了看牌子，像在核对什么。然后他把麻线推到你面前，一句话也没有，拎起缆绳，走了。"
    ]
  }
];

export const crowd = [
  "你名下添了第一格，是红色的。人群里有几个人朝牌子这边看了一眼，低声交头接耳。",
  "你走过的地方，石台后的人忽然都忙起别的事来。有人低头擦手，有人转身去扶身后的竹篮。",
  "你的名字后面已经连着好几个红格。没有人走近你的石台。石台上摞着别人推回来的石头，一块压着一块，整整齐齐，像一堵矮墙。",
  "有人朝你点了点头。一位挎篮的妇人特意绕过半个集市，走到你的石台前：“我听说你是个靠谱的。”",
  "你的名字后面，红格还在，只是后面续上了绿格。有人看了很久，终于走过来，什么也没说，把包裹放上了石台。"
];

const cleanShipmentReactions = [
  "记账先生落了笔。你名下的第一格还泛着湿光。一个拎篮子的人走过，脚步慢了一下。",
  crowd[3],
  "摆摊的人隔着石台问你：“下回赶集，你还来吗？”问完又低头理起包绳，像是随口说的。",
  "有人在你常站的石台旁挪开了半空的竹篮。原先只够放一只包裹的地方，空出了另一半。",
  "你从柳树那边过来，还没走到牌前，就听见有人叫你的名字。这一回，他没低头认牌。",
  "六个绿格挨得很近。记账先生抬手挡了一下风，等最后一格墨干透。",
];

const mixedShipmentReactions = [
  crowd[4],
  "记账先生把新绿写在末尾。有人顺着木纹把几格重新数了一遍，才从牌前让开。",
  "有个商人抬起包裹，走了两步，又回头看了一眼。牌子上的红与绿，他都瞧见了。",
  "先前那几格还在。有人把手里的包绳松开一点，站在石台边等你。",
  "最后一格落了绿墨。记账先生搁下笔，旧的红墨和新添的绿，都留在原处。",
];

export const seasonStory = [
  "长老让四类商人带着公示牌，再做几个季度的生意：老好人，永远把货放上石台；骗子，永远放石头；以牙还牙的，头一回放货，往后对方怎样对他，他就怎样对对方；记仇者，一直放货，直到被骗一次，从此再不放货。",
  "**第 1 季**：骗子靠欺负老好人赚了几笔，欢天喜地。",
  "**第 2 季**：可看过牌子的人不再上当。以牙还牙的摊位前，骗子的石头只换回另一块石头。",
  "**第 3 季**：没有猎物之后，骗子一个接一个收了摊。老好人被骗得少了，也有人开始盯着牌子看了。",
  "**第 4 季**：集市重新有了声音。货换货，一笔又一笔，不快，却稳。留下来的，是善意但不糊涂的人。",
  "长老把算盘一推：“比头一回多了好些。”"
];

export const inkStory = [
  "夜幕降下来，集市散了。柳絮落尽，月亮挂在老柳树的枝杈间，像一枚没人要的铜币。",
  "记账先生在树荫下打起了盹，茶杯还冒着一点热气。那本记账簿就摊在木桌上，笔也没收。",
  "你悄悄走近，翻到自己那一页。你名下的红格，一格一格，排得整整齐齐。",
  "簿子用的是普通墨水，墨迹早就干了。只要拿一把小刀刮掉，再蘸绿墨补上，没人看得出来。",
  "你的手悬在簿子上方。",
  "刀刃贴着纸面划过，发出一种细细的、像咬破蚕茧似的声响。红格一格一格消失，绿墨补上，湿的，在月光下闪了一下。你吹了吹，等它干透。",
  "你把簿子轻轻合上，推回原处，连茶杯也没碰一下。走出很远，你才发现手心里全是汗。",
  "天刚亮，集市口就起了喧哗。货郎阿福涨红了脸，一手指着牌子：“我的红格呢？我上个月的红格呢？”牌子上，他名字后面干干净净。有人挤到牌前，一个接一个念着自己的名字，有的多了绿格，有的没了红格。没人知道是谁动的手，也没人能证明。簿子还是昨夜那一本，墨迹还是昨夜那样，只是谁也不再信了。",
  "长老站在牌子前，沉默了很久。“墨水写的账，”他说，“谁都能改，改了，没人知道。”"
];

export const sealStory = [
  "长老在集市口摆了一张桌子，请来镇上最好的火漆匠。",
  "“从今天起，记账的法子要换一换。”他说，“每一格写完，匠人就用热蜡封上，封蜡上压一枚印。这枚印不是随便压的：印里刻着这一条的内容，也刻着上一条封蜡的印纹。后一条压着前一条，前一条压着更前一条，一直压到第一条。”",
  "他伸出一根手指，在空中画了一条线。",
  "“记着，每一页的封印里，都压着上一页的印。”",
  "第一条的封印，是 a3f9。第二条的封印里压着 a3f9，自己又成了 7c21。第三条里压着 7c21，成了 e08d。就这样，一条咬着一条，像一串扣得严丝合缝的锁环。"
];

export const sealEffect = [
  "你拿起刻刀，对准第二条记录，想把一个绿格改成红色。",
  "刀尖刚刚落下，蜡面就裂开一道细纹。",
  "第二条的封印变了。第三条里压着的，还是旧的那一枚，印纹对不上了。第三条的封蜡一声轻响，裂开；第四条跟着裂开；第五条……一格接一格，一页接一页，红色的断链标记从你手边一路亮到牌子尽头，像火舌顺着引线烧过去。",
  "人群围拢过来，没人说话，只是看。",
  "长老走到你身边，低声说：“改一个字，后头的人都知道。”"
];

export const summer = [
  "封印牌立起来的头几天，集市出奇地安静。没人再敢动牌子，也没人再说“我的红格呢”。夏天的第一阵热风吹过来时，石台前重新排起了长长的队，一笔一笔交易，一格一格绿色，整整齐齐，像地里新插的秧。",
  "你想，这回大概能安稳一阵了。",
  "只是你没有留意，牌子前新来的面孔，一天比一天多。"
];

export const reality = "公开、可查的历史让陌生人之间也能积累声誉，这就是链上公开账本的作用。封印牌对应区块链的哈希链结构：篡改任何一个历史区块，后面所有区块都会失效。";

const openHistory = {
  zhou: [SHIP, SHIP, SHIP, SHIP, SHIP, SHIP],
  afu: [SHIP, SHIP, STONE, SHIP, SHIP, STONE, SHIP],
  zhao: [STONE, STONE, SHIP, STONE, STONE, SHIP, STONE],
  herbalist: [SHIP, SHIP, STONE, SHIP, SHIP],
  ferryman: [SHIP, SHIP, SHIP, SHIP, SHIP, SHIP, SHIP, SHIP],
};

export const comparisonConfig = { ...levelOneMarket, seed: 20261148 };

export function beginNoticeMarket(random) {
  const [zhou, afu, ...others] = merchants;
  const returning = [zhou, afu][random.nextInt(2)];
  const lineup = [zhou, afu, ...shuffled([...others, returning], random)];
  const fresh = createMarket({ merchants: [{ id: PLAYER_ID }, ...merchants], publicHistory: true });
  const trades = Object.entries(openHistory).flatMap(([id, moves]) =>
    moves.map(move => ({ type: 'tradeResolved', traders: [{ id, move }] })));
  trades.forEach((event, index) => { event.id = index + 1; });
  return { lineup, market: { ...fresh, trades } };
}

export function noticeMarks(market, id) {
  return visibleMoves(market, PLAYER_ID, id);
}

export function crowdReaction(moves) {
  const reds = moves.filter(move => move === STONE).length;
  if (moves.at(-1) === STONE) {
    if (reds === 5) return crowd[2];
    if (reds === 3) return crowd[1];
    if (reds === 1) return moves.length === 1
      ? crowd[0]
      : crowd[0].replace('添了第一格，是红色的', '添了第一枚红格');
  }
  if (moves.at(-1) !== SHIP) return '';
  return (reds ? mixedShipmentReactions[moves.length - 2] : cleanShipmentReactions[moves.length - 1]) ?? '';
}

export function meetingLines(merchant, market) {
  const { opening, branches, id } = merchant;
  const moves = noticeMarks(market, PLAYER_ID);
  if (id === 'zhou') {
    const metWithStone = market.trades.some(event =>
      event.traders.some(trader => trader.id === 'zhou') &&
      event.traders.some(trader => trader.id === PLAYER_ID && trader.move === STONE));
    const story = noticeMarks(market, id).length === 6 ? opening : opening.replace('他连着六个绿格', '他的名字后尽是绿格');
    return metWithStone ? [story, branches[0]] : [story];
  }
  if (id === 'afu' && moves.length) return [opening, branches[moves.at(-1) === STONE ? 1 : 0]];
  if (id === 'herbalist' && moves.length) return [opening, branches[moves.includes(STONE) ? 0 : 1]];
  return [opening];
}

export function resultLine(merchant, event) {
  const { id, branches } = merchant;
  const [player, other] = event.traders;
  const option = player.move === SHIP ? 0 : 1;
  if (id === 'zhou') return branches[1 + option];
  if (id === 'afu') {
    const line = branches[(other.move === SHIP ? 2 : 4) + option];
    return other.move === SHIP && option
      ? line.replace('只把针线收回担子', '只把针线往你手边推了推') : line;
  }
  if (id === 'herbalist') {
    const line = branches[(other.move === STONE ? 2 : 4) + option];
    return other.move === SHIP && option
      ? line.replace('把薄荷轻轻放回篓里，什么也没给你', '把薄荷轻轻放在你手边') : line;
  }
  return branches[option];
}
