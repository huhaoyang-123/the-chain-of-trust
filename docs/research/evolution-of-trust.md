# The Evolution of Trust 源码与复用分析

核查日期：2026-11-21。结论：优先提取博弈结算与基础策略，参考逐步互动和演化展示，重构模拟与表现边界；区块链专属机制需要新建。本结论依据源码阅读及 [核验脚本](../../scripts/verify-upstream.mjs)，不代表已经移植或完成浏览器兼容性验证。

## 1 官方来源与可复现版本

- 作者官方作品：[ncase.me/trust](https://ncase.me/trust/)。其翻译入口链接到作者仓库；仓库 README 也链接回作品。
- 官方仓库：[ncase/trust](https://github.com/ncase/trust)，核查时默认分支 `gh-pages`。
- 固定研究提交：[`6ec45d73befdb922bd40654dd1c1c903a953562f`](https://github.com/ncase/trust/tree/6ec45d73befdb922bd40654dd1c1c903a953562f)，191 个受跟踪文件。
- 下文源文件链接均固定到该提交。重要文件的 Git blob 内容 SHA-256 见 [upstream-manifest.json](upstream-manifest.json)，避免 Windows 换行转换干扰；命令见 [scripts README](../../scripts/README.md)。

## 2 技术栈与启动链路

原作是静态网页：HTML/CSS、传统全局 JavaScript、DOM 控件与 PixiJS 图形并用。该快照无 `package.json`、模块打包配置或自动化测试目录；本地需通过 HTTP 提供文件，因为文案、图集等通过请求加载。不存在服务端、数据库或区块链连接。

[`index.html`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/index.html) 按顺序加载 `lib → core → sims → slides → main`，以全局 `PD`、`SLIDES`、`Loader`、`slideshow`、`publish/subscribe` 协作，非 ES modules。

[`main.js`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/main.js) 在 `window.onload` 后并行预载资源与转换 `words.html`，创建 Slideshow 和关卡选择器，再加载主资源清单并推进第一幕。`Words.convert` 将带 ID 的段落转换为文本字典；`Loader` 把图像/图集交给 Pixi、MP3 交给 Howler。

| 依赖 | 快照中可确认的版本/许可线索 | 用途与迁移含义 |
| --- | --- | --- |
| PixiJS | `js/lib/pixi.min.js` 文件头 `4.4.3` / MIT | 精灵、容器、图形应用；不是当前新版本 API 的证明 |
| Howler | `js/lib/howler.js` 文件头 `2.0.0` / MIT | 音频加载、播放、音量和声像 |
| CreateJS TweenJS | 文件名和代码 `0.6.2` / MIT | 动画与 Ticker；README 的 Tween.js 链接指向 CreateJS，不能误认为 tween.js 的另一项目 |
| Q | 文件头 MIT，包含 Apache-2.0 部分声明；精确版本未确认 | Promise；新代码可用原生 Promise，不必整体带入 |
| MinPubSub | 文件头 MIT；精确版本未确认 | 全局发布/订阅；可换显式事件通道与清理机制 |
| Pegasus | 本地文件无明确版本/许可头 | 小型 XHR 封装；其项目当前许可可查，快照映射仍待核实；新代码可用 fetch |
| Balloon.css | 本地 CSS 无版本/许可头 | 提示气泡；其项目当前 MIT 不能替代旧文件来源记录 |

这些是上游快照的实际依赖，不是本项目安装清单。本轮没有对旧库作漏洞扫描，也未声称它们兼容未来选定的版本。

## 3 上游目录

```text
trust/
├── index.html                  # 入口、DOM 容器、脚本顺序
├── words.html                  # 段落 ID 文案
├── README.md / LICENSE         # 资源清单 / CC0
├── js/
│   ├── main.js
│   ├── lib/                    # 渲染、音频、动画、异步、事件、helpers
│   ├── core/                   # Slideshow、Loader、Words、按钮、滑块等
│   ├── sims/                   # PD、Iterated、Tournament、SandboxUI、Splash
│   └── slides/                 # Intro、OneOff、Iterated、Tournament、Evolution 等
├── assets/                     # PNG/JSON 精灵图集、界面图、MP3、结尾图片
├── css/                        # 布局、提示样式、FuturaHandwritten.ttf
├── notes/                      # 理论脚注页面
├── peeps/                      # 致谢页面
├── social/                     # 分享素材
└── favicon.png
```

## 4 模拟与策略的实际行为

核心依据：[`js/sims/PD.js`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/sims/PD.js)。

`getPayoffs` 使用 `R=2, S=-1, T=3, P=0`，与《信任链》基础矩阵一致。`playOneGame` 先让双方各自出招，再按 `PD.NOISE` 独立翻转动作，随后结算并把实际动作写入双方记忆。必须保持这一顺序，不能让后出招者偷看同轮动作。

`playRepeatedGame` 在每对选手开始比赛时调用双方 `resetLogic()`，随后连续进行指定轮数。`playOneTournament` 每届先清空所有选手的 `coins`，遍历所有无序选手对（不自战），每对进行重复对局。因此：

- 原作一届比赛的计算规模约为 `N × (N - 1) / 2 × turns`，并非每季度随机配对一次。
- `coins` 是当届比较分数，不是可持续累计的商人钱包；不能用它直接实现押金、退款、手续费。
- 记忆每对比赛重置，既不是跨商人的公开声誉，也没有保存同一对手跨季度的永久关系。
- 随机噪声、随机策略、洗牌都用 `Math.random()`，未提供种子复现接口。提取时要注入随机源，并将动画随机与模型随机分离。

| 策略 | 源码类名 | 行为 | 本项目对应 |
| --- | --- | --- | --- |
| 永远合作 | `Logic_all_c` | 始终合作 | 老好人，优先提取 |
| 永远背叛 | `Logic_all_d` | 始终背叛 | 骗子，优先提取 |
| 以牙还牙 | `Logic_tft` | 首次合作，之后复制对手上一动作 | 行为可提取，信息可见范围待定 |
| 记仇者 | `Logic_grudge` | 合作直到观察到背叛，之后一直背叛 | 行为可提取，跨对手/季度记忆待定 |
| 宽容者 | `Logic_tf2t` | 对手连续两次背叛才反击 | 非当前四类基础策略，可留扩展 |
| Pavlov | `Logic_pavlov` | 初始合作；对手合作则保留自己上次动作，否则翻转 | 非首轮范围 |
| 试探者 | `Logic_prober` | 先合作、背叛、合作、合作，再按是否遭报复切换 | 非首轮范围 |
| 随机者 | `Logic_random` | 随机选择动作 | 仅作扩展与测试，不等同换马甲者 |

## 5 演化、可视化与叙事

[`Tournament.js`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/sims/Tournament.js) 同时管理选手和 Pixi 画面。`playOneTournament()` 先运行 PD 循环赛，再洗牌、按分数排序；`eliminateBottom(X)` 淘汰最低分，`reproduceTop(X)` 为最高分选手复制策略。全局初始值是 25 人、每对 10 轮、淘汰/复制 5 人，但不同 slides 可以重设。洗牌使同分边界带随机性。

它不是复制子方程，也不是随机两人间的概率模仿。动画回调参与对象移除和流程推进；直接复制类会同时带入资源、事件、UI 和时序依赖。应提取为一个可选演化算法，再用事件展示结果。最终选用淘汰复制还是模仿更新，仍需机制决定。

[`Iterated.js`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/sims/Iterated.js) 展示玩家对 NPC 的重复交易、收益矩阵、计分板和精灵动画。其 `playOneRound` 自己调用策略与 `getPayoffs`，不是直接复用 `playOneGame`，所以人机和自动模拟不能未经核对就假设拥有相同噪声路径。迁移时统一从同一个结算入口产出结果，动画只消费事件。

[`SandboxUI.js`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/sims/SandboxUI.js) 有播放、暂停、步进、重置和人口/收益/规则页签；适合借鉴参数反馈方式。原作的环形人物、对战连线与分数可视化不等于现成的财富时间序列图，本项目的跨次运行曲线、资金流与链状态图仍要开发。

[`Slideshow.js`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/core/Slideshow.js) 维护 slides 数组、对象注册、`onstart/onend/onjump`、切换与清理。关卡脚本把场景、按钮和模拟拼接起来。[Evolution slides](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/js/slides/4_Slides_Evolution.js) 用“预测 → 运行 → 淘汰 → 繁殖 → 解释”组织体验，可转为本项目四拍流程。`Words` 的文案 ID 思路可保留，DOM 注入和信任边界要重新设计。

原作 CSS 大量使用 960×540 等固定尺寸和绝对坐标。中文、键盘操作、小屏幕、减少动画、重复进出关卡后的订阅清理，均须重新验收；本轮未验证这些表现。

## 6 模块复用矩阵

| 来源 | 建议方式 | 本项目目标 | 先决工作与验收 |
| --- | --- | --- | --- |
| `PD.getPayoffs` | 提取后改为显式参数的纯函数 | `src/simulation/` | 四格收益、双方对称性、非法动作处理；不读全局状态 |
| 四种 `Logic_*` | 保留行为，改造接口与记忆 | `src/strategies/` | 空历史、对手更换、公开/私人信息、身份重置规则定案 |
| `playOneGame/playRepeatedGame` | 改造 | `src/simulation/` | 同时决策、注入随机源、统一人机与自动模拟结算 |
| Tournament 演化段 | 参考并抽离算法 | `src/simulation/` | 配对/同分/选择强度先定案；总体数量与统计可验证 |
| Tournament/Iterated 的 Pixi 绘制 | 适配或重写表现层 | `src/ui/` | 先做交易反馈原型，验证旧 API 迁移、素材、布局和资源释放 |
| Slideshow 与 slides | 沿用场景生命周期思路 | `src/app/`、`src/content/` | 内容与流程分离；关卡跳转、重置不遗留监听器 |
| Words 与配置 | 借鉴 ID 与文案分离 | `src/content/` | 中文段落、所有结果分支、缺失 ID、文本安全 |
| SandboxUI / Slider / PayoffsUI | 借鉴交互，优先原生控件实现 | `src/ui/` | 参数边界、键盘操作、运行中修改政策、对照运行 |
| PNG/JSON 角色图集 | 候选，逐项核验后决定 | `public/assets/` | 查来源和裁剪关系，记录修改；角色美术是否延续待确认 |
| 字体、音乐、音效、旧库 | 逐项登记，替换不明或受限项 | `public/assets/` 或未来依赖清单 | 许可、版本与用途有证据，不能整目录直接复制 |
| 公开账本、哈希校验、身份/押金、合约、共识 | 新建 | `src/rules/` | 原作不存在这些模型；先完成机制规格与教学边界 |

## 7 许可证结论

原作 [`LICENSE`](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/LICENSE) 是 CC0 1.0。其 README 同时列出第三方来源，许可证第 4 节也不替第三方清理权利。CC0 范围内的原创内容可改编；本项目仍按设计稿保留致谢和来源记录。

第三方库保留各自声明；音效有 CC BY-NC 与 Sampling+，字体有作者自己的使用说明。详见 [第三方清单](../../THIRD_PARTY_NOTICES.md)。**本轮只是研究与定位，实际复制进本项目的上游游戏代码、依赖和素材数量均为 0。**

## 8 本轮核验与限制

`verify-upstream.mjs` 从指定上游仓库读取固定提交的 Git blobs，校验清单哈希，只执行该提交的 `PD.js`，用轻量代理代替画面对象。覆盖四格收益、基础策略动作序列、同时决策、重复对战记忆重置、循环赛配对与分数清零、噪声翻转后的记忆。

演化淘汰复制、图形/音频和场景切换本轮通过源码阅读分析，没有用该脚本验证其浏览器运行。尚未验证全部八种策略、群体长期走势、移动端或导入改造后的行为。准确执行结果记录在 [progress](../../progress.md)。
