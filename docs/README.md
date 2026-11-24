# 文档导航

本目录把设计来源、已核查事实、工程方案和待确认机制分开保存。所有文档以 [progress](../progress.md) 的当前状态为入口。

| 文档 | 用途 | 当前性质 |
| --- | --- | --- |
| [《信任链》新版项目设计文档](design/game-design.md) | 世界观、角色、场景正稿和玩法设计全文 | 当前开发及验收依据，用户提供的 Markdown |
| [美术、文字与叙事规范](design/presentation-guidelines.md) | 后续画面、文字、叙事与分镜评审 | 草案，具体画风待样稿确认 |
| [仓库核查](research/repository-audit.md) | 修改前基线与设计来源 | 已核查事实 |
| [原作复用分析](research/evolution-of-trust.md) | 源码结构、算法、依赖和复用边界 | 固定提交研究 |
| [上游清单](research/upstream-manifest.json) | 固定提交和源码文件哈希 | 可复核证据 |
| [技术架构](architecture.md) | 模块职责、数据流与接口草案 | 工程方向和接口草案 |
| [工程基础](decisions/0001-engineering-baseline.md) | 第一轮工程组织与复用方向 | 历史决定 |
| [前两关机制与交易原型决定](decisions/0002-t1-t3-prototype.md) | Q1–Q6 工作决定、模拟参数与技术选型 | T1–T3 实现依据 |
| [1.0 机制决定](decisions/0003-v1-consensus-and-sandbox.md) | 记账、分叉、沙盒与运行包的边界 | 1.0 实现依据 |
| [机制规格](specs/mechanics.md) | 原稿规则和问题索引 | 关联当前决定 |
| [交互规格](specs/interaction.md) | 四拍流程、状态与验收边界 | 待细化 |
| [第 1 关](specs/level-01-market.md)、[第 2 关](specs/level-02-noticeboard.md)、[第 3 关](specs/level-03-identities.md)、[第 4 关](specs/level-04-cabinet.md)、[第 5 关](specs/level-05-ledger.md)与[终章](specs/finale-sandbox.md) | 逐场景玩法与验收 | 1.0 已实现 |
| [美术与动画](art-direction.md) | 当前试局的视觉与动画实现 | T3 历史记录 |
| [关卡模板](templates/level-spec.md) | 逐关填写可开发的规格 | 模板 |
| [开发计划](development-plan.md) | 任务依赖、交付物、验收 | 下一轮执行清单 |
| [第三方来源](../THIRD_PARTY_NOTICES.md) | 代码和素材的不同许可 | 研究清单，尚未导入 |
| [测试范围](../tests/README.md) | 模型和浏览器检查 | T2–T3 可运行 |

来源为用户提供的新版《信任链》项目设计文档.md，源文件 SHA-256 为 `cd33ba928e39747b4e06ddfa4f9fab488762fc4922c6da303f44dc28973aebe7`。上一版 Word 转存稿已作废，旧内容在 Git 历史中可查。

开发与验收对照新版的角色、道具、场景正稿和规则。具体分屏、补写及参数记录见各关规格。历史试局可查呈现规范末尾，第二关及后续实现前按新版校对旧规格。
