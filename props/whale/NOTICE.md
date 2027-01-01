# NOTICE — 素材来源、作者与修改声明

**网页移植版 · 2026-12-31** 从 moortneli4-ops/dsh-superalloy-whale-girl 的 pet.js 提取模型驱动 engine.js，以 stage.js 重写第五幕舞台内的拖动、反弹、钢盆分离与合体。移除桌面宿主、设置和检测功能。沿用下列原作署名与许可，修改部分同样适用随附 LICENSE，仅限非商业使用。运行时复用主站 Cubism Core。

本仓库是 **非商业的粉丝向衍生作品**。下面列出用到的上游作品、各自许可，以及我们对它们的修改。

## 1. 原生桌宠插件

| | |
| --- | --- |
| 名称 | DeepSeek Balance Whale Widget（`dsh-whale-widget`，报余额小鲸鱼） |
| 作者 | MeteorNOX |
| 仓库 | https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget |
| 许可 | MIT |

**改了什么**：没有复制或修改它的源码。本插件以独立 bundle 的形式挂载在它上面，
通过它公开的 DOM 结构（`.dshwv-root` / `.dshwv-body` / `.dshwv-img` / `.dshwv-menu` …）
和 `localStorage` 键协作：切换形态、复用它的菜单行样式、截图拿它的气泡和余额、
复用它的 `dshw-snap` / `dshw-pos` 数据；合体音效通过它自己的 `/dsh-whale/audio-fragment?id=ya1` 播放。
修改日期：2026-11-27 起陆续接入（v1.0.0 起）。

## 2. Live2D 模型

| | |
| --- | --- |
| 名称 | 俱往矣铁盆鲸鱼（钢盆小鲸鱼） |
| 作者 | 模型制作：@瓜Po（作者原话照录：「模型制作全部经手甲级战犯 @瓜Po 与主包没有任何关系」「不过我们小达真是可爱呢」） |
| 发布 | L2D_library — https://github.com/Xnmk029/L2D_library |
| 许可 | GPLv3-NC Custom License（GPL-3.0-NC-CUSTOM-1.0）— 见 `LICENSE` |

**修改**（2026-11-27 ~ 2026-12-05）：

- 文件名改为 ASCII（`whale.moc3`、`whale.1024/texture_00.png` …），避免 URL 编码问题；
- 改写 `whale.model3.json`：补充 `Expressions`（head / basin / mark）与 `Groups.EyeBlink`、`Groups.LipSync`；
- 用「铁盆出现」参数（`Param4`）控制钢盆显隐，并由本插件每帧写入；
- 从模型的渲染帧中抠出钢盆贴图 `assets/basin.png`（分离时飞出去的独立刚体）；
- 姿态由 `assets/pet.js` 驱动（看鼠标、眨眼、被点晃头等），原模型的物理与动作文件保留。

## 3. 第三方运行库（`assets/vendor/`）

| 组件 | 许可 | 说明 |
| --- | --- | --- |
| [pixi.js](https://github.com/pixijs/pixi.js) 6.5 | MIT | WebGL 2D 渲染 |
| [pixi-live2d-display](https://github.com/guansss/pixi-live2d-display) 0.4 (cubism4) | MIT | 在 PIXI 上跑 Cubism 4 模型 |
| Live2D Cubism Core | Live2D Proprietary Software License | 作为「Redistributable Code」随模型运行库分发 |

## 4. 音效

- 5 个钢盆撞击音（`assets/sfx/basin-1..5.wav`）、轻声闷响（`soft-hit.wav`）：由本插件用 numpy 合成；
- 钢管落地音（`pipe-hit.wav`）：用户提供素材，剪掉前 2.84s 静音、0.75s、尾部淡出、-15dBFS 对齐。

## 5. 本仓库的许可

本仓库整体（含上面被修改的模型部分）按上游 **GPLv3-NC Custom License** 发布，见 `LICENSE`。
非商业使用自由；**商业使用需另行取得原作者书面授权**。
另请遵守各第三方组件自己的许可（见上）。
