# 技术架构与模块边界

交易与季度模拟核心、四种策略、单回合页面已经实现。当前决定见 [0002](decisions/0002-t1-t3-prototype.md)，初始工程取舍见 [0001](decisions/0001-engineering-baseline.md)。

目前的实际接口为 `createMarket(config)`、`settleTrade(market, firstId, secondId, playerMove)` 和 `advanceQuarter(market)`。每次交易产生包含双方动作、净收益和钱包余额的事件，完整事件保存在模型。界面在提交时收下结果，在揭晓时一起呈现。公示牌后续只显示其规格允许公开的字段。

## 数据流

```text
content 关卡配置、文案 ID
        ↓
app 关卡状态与用户命令 → simulation 统一结算和时间步
                              ↕
                      strategies 可见信息与决策
                              ↕
                      rules 账本、身份、合约、共识
                              ↓
                   新状态 + 事件 + 统计快照
                              ↓
                     ui 画面、曲线、交互反馈
```

`simulation/strategies/rules` 不依赖 DOM、Pixi、声音、动画时长或真实时钟。界面不直接改余额或策略。推进由明确命令触发，暂停动画不能改变已结算结果；批量快进和逐步播放应得到同样的模型结果。

## 目录与职责

| 目录 | 输入与输出 | 边界 |
| --- | --- | --- |
| `src/app/` | 用户命令、关卡配置 → 流程状态、模型调用 | 关卡跳转、重开、加载和资源清理；不计算收益 |
| `src/simulation/` | 模型状态、命令、随机源 → 新状态、事件、统计 | 配对、同步决策、结算、季度与演化；不渲染 |
| `src/strategies/` | 当事人的可见历史、策略记忆 → 动作、新记忆 | 不读取隐藏动作或全体真实身份；私人记忆和公开记录分开 |
| `src/rules/` | 交易上下文、规则配置 → 规则结算/记录/验证结果 | 账本、身份押金、合约状态、共识；逐关加入 |
| `src/ui/` | 只读状态/事件 → 图形、控件、可读反馈 | 参数输入须校验；不偷偷修正模拟曲线 |
| `src/content/` | 场景、角色、文案、参数预设 | 标明示例值和冻结值；不混入算法 |
| `public/assets/` | 已登记的图像、音频、字体 | 按来源登记，未确认素材不进入发布包 |
| `tests/` | 规则样例与不变量 | 模型测试先于完整关卡；具体框架下轮选定 |

## 最小模型草案

下表是未来扩展所需字段的设计草案。当前已实现的字段请以上述接口与源码为准。

| 数据 | 最小内容 | 说明 |
| --- | --- | --- |
| `Agent` | id、strategyId、wallet、lockedFunds、privateMemory | 身份与财富分开；身份重置是否保留财富待规则定案 |
| `Trade` | id、双方 ID、意图动作、实际动作、基础收益、规则调整 | 噪声下意图和结果分开；不可提前泄露同轮动作 |
| `LedgerEntry` | 交易公开字段、前序摘要、自身摘要 | 展示信息不等于全知模型；哈希序列化与校验另定 |
| `SimulationState` | schemaVersion、seed/RNG 状态、quarter、agents、ledger、规则状态 | 重置使用初始快照；不从当前残留状态拼凑 |
| `RunConfig` | ruleVersion、配对、演化、收益配置、初始群体、终止条件 | 保存全部模型参数，避免只保存滑块值 |
| `SimulationEvent` | runId、step、type、payload | 建议事件：tradeResolved、quarterEnded、strategyChanged、ledgerTampered |
| `MetricsSnapshot` | 季度交易净收益、累计净收益、财富、合作率、策略人数 | 分别定义分母；费用/罚没/转移不能重复计算 |

拟定纯接口：`resolveTrade(input, ruleConfig) → result`、`decideMove(visibleHistory, memory) → move`、`step(state, command, rng) → {state, events, metrics}`。策略的记忆更新发生在双方实际动作揭晓后。接口不包含画面对象；任何第三方渲染依赖留在 `ui/`。

运行对比至少保存 `runId、ruleVersion、config、seed、metrics`。同 seed 对比仍需同初始状态与随机调用规则；模型分支改变随机消耗时不能声称已经控制了所有随机差异。先实现确定性重放，后续再决定跨参数配对随机流。

## 运行与扩展方向

先做单机浏览器教学模拟；真实节点、钱包、登录、多人联网不是当前工程准备范围。是否要求断网运行、目标屏幕、部署平台和保存进度仍待团队确认。无论后续选择何种渲染库，都须保留无浏览器环境运行模型的能力。

第一条纵向路径只需交易输入、收益输出、一次重置。下一步再接四种策略、季度统计、公开记录与哈希示范。不要先把五关配置全部堆进一个大类，也不要用继承原作全局对象代替明确状态。
