# 信任链 The Chain of Trust

《信任链》是区块链课程的叙事互动游戏项目。玩家从集市中的交易者逐步成为规则制定者，体验交易、公开记录、身份成本、合约和共识之间的关系。体验结构受 Nicky Case 的 [The Evolution of Trust](https://ncase.me/trust/) 启发。

全程约 45 分钟。胡浩阳、李健仪、黄一橙制作，南京大学《区块链与创新思维》课程提供学术指导。封面上的原作链接在新标签页打开，需要联网。

**1.0 可以从封面连续玩到五章、终章沙盒与尾声。** 交易、公示牌、换名和铁柜依次引出记账权。第五章可以亲手磨石、验石，再用五季测试记账激励和确认规则。终章可以组合规则，挑战三个困难集市，或者自设人群和赛程。底栏用一行章名和两侧箭头浏览已解锁目录，展开圆点可回看已到达的页。主要图表和实验都可点「查看解析」。第四章封柜前显示通关目标，第五章调整规则时更新达标情况，终章结算说明触发了哪种结局。见 [progress.md](progress.md)。

点击「开始游戏」后，原创配乐《集市晨雾》会循环播放，进入终章时平滑过渡到更舒缓的《归途》。第二至五章开场分别奏起春、夏、秋、冬的古筝短句。短句响起时，背景曲暂时压低，结束后恢复原音量。四段转场随「音乐」开关控制。可在页眉分别切换「音乐」和「音效」，两项默认开启，浏览器会分别记住选择。配乐与音效均可离线播放。

## 运行 1.0

在手机上点击「开始游戏」时，游戏会尝试全屏横向显示。可在页眉点「退出全屏」恢复系统方向。浏览器不允许自动旋转时，仍可竖屏游玩，或将手机横过来。横屏下剧情图文并排，图表和规则面板保留整行宽度。

使用 Node.js 22.12+（22 系列）或 24+。

在 Finder 打开本地项目文件夹，双击 [Play.command](Play.command)（macOS）。Windows 双击 [dev.cmd](dev.cmd)。启动后会自动打开游戏封面。第一次缺少依赖或依赖版本变化时会自动安装，其余启动沿用本地依赖。

也可以在项目终端运行：

```sh
npm start
```

VS Code 打开项目文件夹后，按 **Ctrl+Shift+B** 或从 **终端 → 运行任务**选择「启动《信任链》」。这些入口都会打开 `http://127.0.0.1:5190/`，并在终端打印项目目录、当前分支和提交号。端口被占用时，去原来的启动终端按 **Ctrl+C**，再启动一次。

### 合并 PR 后更新本地

1. 在 GitHub Desktop 选中项目和 `main`，点 **Fetch origin** 检查远端更新。出现 **Pull origin** 时，点它把新提交应用到本地文件。
2. 从 GitHub Desktop 的 **Repository → Open in Visual Studio Code** 打开同一份项目。启动时用终端显示的目录和提交号对照 GitHub Desktop 的 **History**。
3. 已打开的开发页可以刷新。若拉取修改了依赖或启动配置，在项目终端按 **Ctrl+C** 后执行 `npm start`，打开该次启动的地址。旧的离线包和 `npm run preview` 里的 `dist/` 都是构建快照。想预览更新后的构建，先运行 `npm run build`。

浏览器的 SHA-256 封印计算可在本地地址或 HTTPS 下运行。解压版 ZIP 可用 Node.js 执行 `node scripts/serve-release.mjs`。Windows 也可双击离线包里的「启动游戏.cmd」。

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
3. 开发直接依据 [机制决定](docs/decisions/0002-t1-t3-prototype.md)、[第 1 关规格](docs/specs/level-01-market.md)、[第 2 关规格](docs/specs/level-02-noticeboard.md)、[第 3 关规格](docs/specs/level-03-identities.md)、[第 4 关规格](docs/specs/level-04-cabinet.md)、[第 5 关规格](docs/specs/level-05-ledger.md)、[终章沙盒规格](docs/specs/finale-sandbox.md) 与 [技术架构](docs/architecture.md)。场景和动作见 [美术与动画](docs/art-direction.md)。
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

## 1.0 验收

从同一起点重玩规矩，对照章节分支、五季守账、大单与小单等待、三类沙盒结局以及困难集市。模型、浏览器和发行包的检查范围见 [测试说明](tests/README.md)与[进度](progress.md)。
