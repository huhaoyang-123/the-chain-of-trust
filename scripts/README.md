# 研究核验脚本

`verify-upstream.mjs` 使用 Git 与 Node 内置模块，读取 [固定上游清单](../docs/research/upstream-manifest.json)。本轮实际执行环境是 Node.js `v26.2.0`；未建立项目依赖或最低 Node 版本兼容矩阵。

从本项目目录运行：

```sh
git clone https://github.com/ncase/trust.git ../trust-reference
git -C ../trust-reference checkout --detach 6ec45d73befdb922bd40654dd1c1c903a953562f
node scripts/verify-upstream.mjs ../trust-reference
```

脚本要求上游 HEAD 等于研究提交，验证清单内所有文件的 Git blob SHA-256，再执行固定提交中的 `js/sims/PD.js`。它读取已提交内容，不读取上游工作区修改，也不安装依赖、联网或写入文件。缺少参数、提交不匹配、哈希不符或断言失败时退出码非零。

核验覆盖四格收益、四种基础策略、同时决策、重复对战、记忆重置、循环赛配对/计分、噪声后的动作记忆。代理对象只提供策略/计分接口，不能据此断言 Pixi 动画、音频、淘汰复制或全部关卡已经通过运行测试。

`node:vm` 在这里用于隔离原作全局变量，不是安全边界。脚本仅执行已校验哈希的固定 PD 源码；不要把清单改成未审查代码。更新研究版本时应重新阅读差异、更新来源记录与校验案例。
