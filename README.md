# 信任链 The Chain of Trust

《信任链》是区块链课程的叙事互动游戏项目。玩家从集市中的交易者逐步成为规则制定者，体验交易、公开记录、身份成本、合约和共识之间的关系。体验结构受 Nicky Case 的 [The Evolution of Trust](https://ncase.me/trust/) 启发。

**当前阶段：第一轮工程准备，尚无可玩的游戏。** 本轮建立源码目录、开发文档与上游核验工具；目录占位不代表功能已经实现。最新完成项、问题和接续任务见 [progress.md](progress.md)。

## 从这里开始

1. 阅读 [进度与下一步](progress.md)，确认当前分支和待解决问题。
2. 阅读 [仓库与设计来源核查](docs/research/repository-audit.md)、[原作源码与复用分析](docs/research/evolution-of-trust.md)。
3. 开发前对齐 [机制规格](docs/specs/mechanics.md)、[交互规格](docs/specs/interaction.md) 与 [技术架构](docs/architecture.md)。其中明确标为“待确认”的内容尚未定案。
4. 按 [开发任务与验收](docs/development-plan.md) 推进；提交约定见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 本轮结论

- 原作官方仓库为 [ncase/trust](https://github.com/ncase/trust)，本轮固定研究提交 `6ec45d73befdb922bd40654dd1c1c903a953562f`，默认分支为 `gh-pages`。
- 收益结算和基础策略可优先提取、改造；原作的逐步互动、演化展示和参数对照方式值得沿用。
- 原作是原生 JavaScript、HTML/CSS 与旧版 PixiJS 等库组成的静态应用。模拟与动画仍有耦合，不能整包改名后直接作为本项目引擎。
- 本轮采用“按模块提取、模拟与界面分离”的工程方向；先准备纯前端目录，不预装框架、不连接真实区块链。渲染库与构建工具在下一轮最小原型中验证后确定，见 [决策记录](docs/decisions/0001-engineering-baseline.md)。
- 上游主许可为 CC0，但第三方库、音效、字体分别核验。本轮没有把上游代码或素材复制进游戏目录，详见 [第三方来源记录](THIRD_PARTY_NOTICES.md)。本项目原创部分的许可证尚待维护者确定。

## 文件结构

```text
the-chain-of-trust/
├── .gitattributes                 # 初始文件，原样保留
├── .editorconfig
├── .gitignore
├── README.md
├── progress.md
├── CONTRIBUTING.md
├── THIRD_PARTY_NOTICES.md
├── docs/
│   ├── README.md
│   ├── architecture.md
│   ├── development-plan.md
│   ├── research/
│   │   ├── repository-audit.md
│   │   ├── evolution-of-trust.md
│   │   └── upstream-manifest.json
│   ├── decisions/0001-engineering-baseline.md
│   ├── specs/
│   │   ├── mechanics.md
│   │   └── interaction.md
│   └── templates/level-spec.md
├── src/
│   ├── README.md
│   ├── app/                        # 流程和关卡状态
│   ├── simulation/                 # 交易、配对、演化、统计
│   ├── strategies/                 # 商人决策与记忆
│   ├── rules/                      # 账本、身份、合约、共识
│   ├── ui/                         # 控件与可视化
│   └── content/                    # 文案与关卡配置
├── public/assets/README.md         # 素材登记规范，当前无导入素材
├── scripts/
│   ├── README.md
│   └── verify-upstream.mjs
└── tests/README.md                 # 后续业务测试范围，尚无游戏测试
```

`src/` 六个子目录用 `.gitkeep` 跟踪，职责和拟定接口见其 README。

## 当前可以运行什么

现在可以核验研究所用的上游代码，不存在游戏启动命令，也不需要 `npm install`。本轮核验环境为 Git + Node.js `v26.2.0`；脚本只使用 Node 内置模块。

在本项目目录执行（上游副本放在仓库外）：

```sh
git clone https://github.com/ncase/trust.git ../trust-reference
git -C ../trust-reference checkout --detach 6ec45d73befdb922bd40654dd1c1c903a953562f
node scripts/verify-upstream.mjs ../trust-reference
git diff --check
```

脚本校验固定提交中的文件哈希，并检查原作的收益、策略、重复对战和循环赛行为；它不会下载资源、修改上游、启动游戏或验证原作浏览器动画。详细边界见 [脚本说明](scripts/README.md)。后续加入游戏入口和工具链时，必须同步补充真实可执行的安装、启动、构建与测试命令。

## 下一轮的最小交付

先完成第 1、2 关机制决策与场景规格，再交付一个可以“选择交易 → 查看结算 → 重置复现”的纵向原型。优先解决公开声誉与私人记忆、配对方式、演化算法和资金口径，不能把设计稿预期曲线写成固定结果。任务依赖、产物与验收要求见 [开发计划](docs/development-plan.md)。
