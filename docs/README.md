# 文档导航

本目录把设计来源、已核查事实、工程方案和待确认机制分开保存。所有文档以 [progress](../progress.md) 的当前状态为入口。

| 文档 | 用途 | 当前性质 |
| --- | --- | --- |
| [《信任链》项目设计原稿](design/game-design.md) | 世界观、角色、场景文字和玩法设计全文 | 用户提供的 Word 原稿，Markdown 转存 |
| [美术、文字与叙事规范](design/presentation-guidelines.md) | 后续画面、文字、叙事与分镜评审 | 草案，具体画风待样稿确认 |
| [仓库核查](research/repository-audit.md) | 修改前基线与设计来源 | 已核查事实 |
| [原作复用分析](research/evolution-of-trust.md) | 源码结构、算法、依赖和复用边界 | 固定提交研究 |
| [上游清单](research/upstream-manifest.json) | 固定提交和源码文件哈希 | 可复核证据 |
| [技术架构](architecture.md) | 模块职责、数据流与接口草案 | 工程方向和接口草案 |
| [工程基础](decisions/0001-engineering-baseline.md) | 第一轮工程组织与复用方向 | 历史决定 |
| [前两关机制与交易原型决定](decisions/0002-t1-t3-prototype.md) | Q1–Q6 工作决定、模拟参数与技术选型 | T1–T3 实现依据 |
| [机制规格](specs/mechanics.md) | 原稿规则和问题索引 | 关联当前决定 |
| [交互规格](specs/interaction.md) | 四拍流程、状态与验收边界 | 待细化 |
| [第 1 关](specs/level-01-market.md) 和 [第 2 关](specs/level-02-noticeboard.md) | 逐场景玩法与验收 | T1 试局阶段规格，人物顺序和场景文字待按原稿对齐 |
| [美术与动画](art-direction.md) | 当前试局的视觉与动画实现 | T3 历史记录 |
| [关卡模板](templates/level-spec.md) | 逐关填写可开发的规格 | 模板 |
| [开发计划](development-plan.md) | 任务依赖、交付物、验收 | 下一轮执行清单 |
| [第三方来源](../THIRD_PARTY_NOTICES.md) | 代码和素材的不同许可 | 研究清单，尚未导入 |
| [测试范围](../tests/README.md) | 模型和浏览器检查 | T2–T3 可运行 |

Markdown 转存来源为 2026 年 11 月的《信任链》项目设计文档.docx，原件 SHA-256 为 `cbe4a2bcb575460948c155b70acfcbae4c168ab67a3521cfafdc80d14bf5c3da`。标题、列表、表格、强调及引用保留，Word 页面版式转为 Markdown 结构。

原稿中的角色、道具和场景文字是后续开发参照。试局文案及其差异可在呈现规范末尾查到。机制的验收和现实教学表述另见机制规格。拟改动原稿的内容应在相应关卡规格中列出原句或场景位置、改动和理由。
