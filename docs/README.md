# 文档导航

本目录把设计来源、已核查事实、工程方案和待确认机制分开保存。所有文档以 [progress](../progress.md) 的当前状态为入口。

| 文档 | 用途 | 当前性质 |
| --- | --- | --- |
| [仓库核查](research/repository-audit.md) | 修改前基线与设计来源 | 已核查事实 |
| [原作复用分析](research/evolution-of-trust.md) | 源码结构、算法、依赖和复用边界 | 固定提交研究 |
| [上游清单](research/upstream-manifest.json) | 固定提交和源码文件哈希 | 可复核证据 |
| [技术架构](architecture.md) | 模块职责、数据流与接口草案 | 工程方向和接口草案 |
| [工程基础](decisions/0001-engineering-baseline.md) | 第一轮工程组织与复用方向 | 历史决定 |
| [前两关机制与交易原型决定](decisions/0002-t1-t3-prototype.md) | Q1–Q6 工作决定、模拟参数与技术选型 | T1–T3 实现依据 |
| [机制规格](specs/mechanics.md) | 原稿规则和问题索引 | 关联当前决定 |
| [交互规格](specs/interaction.md) | 四拍流程、状态与验收边界 | 待细化 |
| [第 1 关](specs/level-01-market.md) 和 [第 2 关](specs/level-02-noticeboard.md) | 逐场景玩法与验收 | T1 规格 |
| [美术与动画](art-direction.md) | 集市视觉风格、动画反馈和后续画面 | T3 已采用 |
| [关卡模板](templates/level-spec.md) | 逐关填写可开发的规格 | 模板 |
| [开发计划](development-plan.md) | 任务依赖、交付物、验收 | 下一轮执行清单 |
| [第三方来源](../THIRD_PARTY_NOTICES.md) | 代码和素材的不同许可 | 研究清单，尚未导入 |
| [测试范围](../tests/README.md) | 模型和浏览器检查 | T2–T3 可运行 |

设计附件是故事与玩法来源；本轮未把附件全文重新发布，也未修改其内容。若需要调整故事或收益规则，在对应规格列出差异与决定，再同步原稿。
