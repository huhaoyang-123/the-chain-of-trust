# 第三方来源与复用记录

核查日期：2026-11-21。原作代码和资源作为研究依据。实际开发工具与项目自制素材另有记录。

## 当前开发依赖

Vite 8.3.8（MIT）用于本地开发和构建，Playwright Test 1.65.1（Apache-2.0）用于浏览器测试。这两个工具的版本和传递依赖记录于 [package-lock.json](package-lock.json)。集市背景与角色的制作来源见 [素材台账](public/assets/README.md)。

## 灵感与上游原创内容

项目体验受 Nicky Case 的 [The Evolution of Trust](https://ncase.me/trust/) 启发。源码为 [ncase/trust](https://github.com/ncase/trust)，研究提交 `6ec45d73befdb922bd40654dd1c1c903a953562f`。参考其重复博弈、演化展示和互动叙事结构，不表示作者参与或认可本项目。

上游 [CC0 1.0 许可文本](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/LICENSE) 与 [Creative Commons 官方说明](https://creativecommons.org/publicdomain/zero/1.0/) 支持对其适用内容复制、修改、分发，包括商业使用；CC0 不消除其他人的相关权利。上游 [README 资源清单](https://github.com/ncase/trust/blob/6ec45d73befdb922bd40654dd1c1c903a953562f/README.md) 必须一起核对。

## 库与素材调查清单

| 对象 | 已查到的证据 | 本项目处理 |
| --- | --- | --- |
| PixiJS 4.4.3、Howler 2.0.0、TweenJS 0.6.2 | 固定快照文件头均标注 MIT | 尚未导入；若引入，固定版本并保留完整声明 |
| MinPubSub | 快照头部标注 MIT | 尚未导入；新代码优先显式事件接口 |
| Q | 快照头部有 MIT 与 Apache-2.0 部分声明 | 尚未导入；不要简化为只有 CC0 或只有 MIT，优先原生 Promise |
| Pegasus | [官方项目许可](https://github.com/typicode/pegasus/blob/master/LICENSE) 为 MIT；快照文件无许可/版本头 | 尚未导入；旧文件精确来源映射待补，优先 fetch |
| Balloon.css | [官方项目许可](https://github.com/kazzkiq/balloon.css/blob/master/LICENSE) 为 MIT；快照 CSS 无许可/版本头 | 尚未导入；不能用当前许可页替代旧版来源核对 |
| 原作人物、UI 图集等 | 位于上游 CC0 仓库，但目录内也可能包含外部作品 | 候选；按文件区分原创与第三方，图片/图集需成对登记 |
| 结尾照片等非原创图像 | 本轮未完成逐图来源核验 | 不导入；与课程主题相关性也需重新评估 |
| “Bleu” by Komiku | 上游 README 标注 CC0，并链接音乐来源 | 本轮未独立验证原音乐下载页和本地 MP3 的对应；尚未导入 |
| Coin insert/get、Evil Laugh、Drumroll、Swoosh、Squeaky Toy、Thump、Fart | 上游 README 分别标注 CC0 与作者链接 | 本轮未逐一核对所有原始页和剪辑后的文件映射；尚未导入 |
| “click plink pop boop bonk” by Owdeo | 上游 README 标为 CC BY-NC；[作者上传页](https://freesound.org/people/Owdeo/sounds/116653/) 当前明确 CC BY-NC 4.0 | 需要署名且限非商业使用；本轮不导入，优先替换。上游各 button/bonk 文件的剪辑对应仍待核实 |
| “slot54” by lukaso | README 及 [作者上传页](https://freesound.org/people/lukaso/sounds/69689/) 均为 Sampling+ | 不能当作无限制 CC0；本轮不导入，优先替换。与 machine_start 的精确映射待核实 |
| Futura Handwritten by Billy/Bill Snyder | [作者发布页](https://www.dafont.com/futurahandwritten.font) 标为免费，并附广泛使用说明 | 不是 CC0 证据；如引入需保存原始说明和字体来源。本项目先使用系统中文字体，不分发该 TTF |
| 中文社区译本 | 官方页面链接了社区翻译 | 本轮未使用其译文；不能把译本权利直接等同英文原作 |

[CC BY-NC 4.0 官方条件](https://creativecommons.org/licenses/by-nc/4.0/) 包括署名、许可链接、改动说明和非商业限制。[Sampling+ 官方说明](https://creativecommons.org/licenses/sampling+/1.0/) 区分创作性采样与整件作品分发，并包含署名及推广限制；该许可已退役，不宜作为新素材首选。

## 四季转场音乐

春、夏、秋、冬四段使用 nanliu_music 的 [GUZHENG - instrument- Single Note - Sound](https://freesound.org/people/nanliu_music/sounds/847157/)（Freesound 录音 847157，2026-03-04 发布）。作者页标明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，无需署名。2026-12-03 核对授权与公开 HQ 预览文件 `847157_18537710-hq.mp3`，SHA-256 为 `5e0204e3f110922f9dc19b0f24d029406ec0bc0e0ae2eaa80e27682952eacacf`。

项目取样后移调、编排、淡化并编码为 MP3。导入的四段成品是 `src/assets/season-spring.mp3`、`src/assets/season-summer.mp3`、`src/assets/season-autumn.mp3` 和 `src/assets/season-winter.mp3`。

## 后续导入时必须补齐

每项实际导入记录填写：素材/库名称、作者、原始 URL、固定提交/版本、源路径、目标路径、许可及证据、修改内容、所需署名、核验日期、负责人、状态。文件名相似不能代替来源证明。

实际文件台账放在 [public/assets/README.md](public/assets/README.md)；源码移植在对应模块说明中登记，并同步本文件。发现许可不清楚时先用原创占位或已核验替代项，继续推进其他模块。

本项目原创代码、文档、角色和文案的许可尚待维护者选择；本轮未新增根目录 LICENSE，也未假设新内容继承原作许可。
