# 信任链 The Chain of Trust

《信任链》是区块链课程的叙事互动游戏项目。玩家从集市中的交易者逐步成为规则制定者，体验交易、公开记录、身份成本、合约和共识之间的关系。体验结构受 Nicky Case 的 [The Evolution of Trust](https://ncase.me/trust/) 启发。

**前四章可以连续游玩。** 第一章在石台完成五笔交易，推演陌生人的市场。第二章用公示牌对照两种市场，亲手验证封印。第三章跟空白名字的新人做生意，试着调押金和查获率。第四章给铁柜试刻规则、封柜部署，逐季防住拖延和大单欺骗。底栏只开放已到达的章和页，回看保留当时的选择。见 [progress.md](progress.md)。

## 运行前四关

使用 Node.js 22.12+（22 系列）或 24+。本轮实测 Node.js 26.2.0 和 Microsoft Edge。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址，通常是 `http://127.0.0.1:5173/`。依赖安装后，页面使用本地素材，可在断网时预览。用 `npm run build` 生成 `dist/`，再用 `npm run preview` 查看构建结果。浏览器的 SHA-256 封印计算可在本地地址或 HTTPS 下运行。

```sh
npm test
npx playwright install chromium
npm run test:browser
```

系统已安装 Microsoft Edge 时，可在 PowerShell 设置 `$env:TRADE_BROWSER_CHANNEL = 'msedge'` 后运行 `npm run test:browser`，使用现有浏览器。详见 [验证说明](tests/README.md)。

## 从这里开始

1. 阅读 [进度与下一步](progress.md)，确认当前分支和待解决问题。
   [新版项目设计文档](docs/design/game-design.md) 是开发和验收的核心依据。采用新版的角色、场景正文与玩法规则，上一版设计稿已作废。画面、配文和分镜建议见 [呈现规范草案](docs/design/presentation-guidelines.md)。
2. 阅读 [仓库与设计来源核查](docs/research/repository-audit.md)、[原作源码与复用分析](docs/research/evolution-of-trust.md)。
3. 开发直接依据 [机制决定](docs/decisions/0002-t1-t3-prototype.md)、[第 1 关规格](docs/specs/level-01-market.md)、[第 2 关规格](docs/specs/level-02-noticeboard.md)、[第 3 关规格](docs/specs/level-03-identities.md)、[第 4 关规格](docs/specs/level-04-cabinet.md) 与 [技术架构](docs/architecture.md)。场景和动作见 [美术与动画](docs/art-direction.md)。
4. 按 [开发任务与验收](docs/development-plan.md) 推进；提交约定见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 原作研究与实现取舍

- 原作官方仓库为 [ncase/trust](https://github.com/ncase/trust)，本轮固定研究提交 `6ec45d73befdb922bd40654dd1c1c903a953562f`，默认分支为 `gh-pages`。
- 收益结算和基础策略可优先提取、改造；原作的逐步互动、演化展示和参数对照方式值得沿用。
- 原作是原生 JavaScript、HTML/CSS 与旧版 PixiJS 等库组成的静态应用。模拟与动画仍有耦合，不能整包改名后直接作为本项目引擎。
- 模型用原生 JavaScript，界面用 DOM/CSS 和 Web Animations API，Vite 负责开发预览与构建。第 1 关使用新绘制的晨雾石台、人物、货物和傍晚木牌。见 [素材台账](public/assets/README.md)。
- 上游主许可为 CC0，第三方资源各有条款。本项目素材及开发工具来源见 [第三方来源记录](THIRD_PARTY_NOTICES.md)。

## 文件结构

```text
the-chain-of-trust/
├── .gitattributes                 # 初始文件，原样保留
├── .editorconfig
├── .gitignore
├── README.md
├── progress.md
├── index.html
├── package.json / package-lock.json
├── vite.config.js / playwright.config.js
├── CONTRIBUTING.md
├── THIRD_PARTY_NOTICES.md
├── docs/
│   ├── README.md
│   ├── architecture.md
│   ├── development-plan.md
│   ├── art-direction.md
│   ├── research/
│   │   ├── repository-audit.md
│   │   ├── evolution-of-trust.md
│   │   └── upstream-manifest.json
│   ├── decisions/                    # 工程基础与 T1–T3 决定
│   ├── specs/
│   │   ├── mechanics.md
│   │   ├── interaction.md
│   │   └── level-*.md
│   └── templates/level-spec.md
├── src/
│   ├── README.md
│   ├── app/                        # 流程和关卡状态
│   ├── simulation/                 # 交易、配对、演化、统计
│   ├── strategies/                 # 商人决策与记忆
│   ├── rules/                      # 账本、身份、合约、共识
│   ├── ui/                         # 控件与可视化
│   └── content/                    # 文案与关卡配置
├── public/assets/                  # 河畔集市、老周与素材登记
├── scripts/
│   ├── README.md
│   └── verify-upstream.mjs
└── tests/                         # 模型与浏览器测试
```

各模块职责见 [源码目录说明](src/README.md)。

## 复核原作研究

原作核验脚本使用 Git 和 Node 内置模块。

在本项目目录执行（上游副本放在仓库外）：

```sh
git clone https://github.com/ncase/trust.git ../trust-reference
git -C ../trust-reference checkout --detach 6ec45d73befdb922bd40654dd1c1c903a953562f
node scripts/verify-upstream.mjs ../trust-reference
git diff --check
```

脚本校验固定提交中的文件哈希，并检查原作的收益、策略、重复对战和循环赛行为。详细范围见 [脚本说明](scripts/README.md)。

## 下一步

第五章从记账先生杯边的钱袋接续，先落实记账权、奖励、验证与分叉的场景和验收例。见 [开发计划](docs/development-plan.md)。
