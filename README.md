<div align="center">

# 莫特奈利斯 · Moortneli4

**中二节奏（CHUNITHM）玩家的个人站 —— 一座小剧场，加一圈顺手做的小站**

[🌐 主站](https://moortneli4.top) ・ [🧰 工具收集站](https://moortneli4.top/collect/) ・ [🏷️ 自制谱 ID 登记](https://moortneli4.top/id/) ・ [📺 B 站主页](https://space.bilibili.com/500049877) ・ [📖 开发手册](./运营与开发手册.md)

</div>

---

## 这是什么

**莫特奈利斯小剧场** 是主站：一个用 Three.js 搭的 3D 小舞台，六幕场景可以换，手牌、道具和音效都能点。

舞台周围还摆着一圈中二节奏相关的小站 —— 「中二相关工具收集站」、自制谱 ID 登记、官谱查询、B30 识图查分……

## 站点一览

| 入口 | 是什么 |
|---|---|
| 🎭 [`/`](https://moortneli4.top/) | **莫特奈利斯小剧场** —— 六幕 3D 舞台、手牌换幕、开幕幕布、交互音效 |
| 🧰 [`/collect/`](https://moortneli4.top/collect/) | **中二相关工具收集站** —— 25 个站、7 个分类；颜色标记、排序、推荐网站 |
| 🎼 [`/render/`](https://moortneli4.top/render/) | **中二谱面渲染器** —— C2S / UGC 谱面预览、开场演出与网页端 1080p60 MP4 渲染 |
| 🏷️ [`/id/`](https://moortneli4.top/id/) | **自制谱 ID 登记** —— 占用查询、登记、批量导入、预选分区 |
| 🎵 [`/songs/`](https://moortneli4.top/songs/) | **官谱便捷查询** —— 曲名、等级、BPM |
| 🔍 [`/b30/`](https://moortneli4.top/b30/) | **B30 识图查分** —— 上传成绩截图 |
| ✂️ [`/chara/`](https://moortneli4.top/chara/) | **UMIGURI 角色裁切** |
| 🎭 [`/l2d/`](https://moortneli4.top/l2d/) | **若叶睦 Live2D 剧场** |
| 📄 [`/chart/`](https://moortneli4.top/chart/) | **个人自制谱** 下载 |
| 🏙️ [`/CreationCity/`](https://moortneli4.top/CreationCity/) | **创作之城** —— 墓地与城市记忆 |
| 🕹️ [`/v2/`](https://moortneli4.top/v2/) | 旧版主站 |

## 小剧场与几个子站

- **小剧场**：六幕 —— 欢迎光临 / 中二自制相关 / 实用工具收藏 / 与睦头尬聊 / 关于我 / 创作之城。手牌换幕、开场幕布、3D 场景、交互音效；第一次进入手牌会从下方弹出，连续切换六次解锁「创作之城」。
- **收集站**：25 个站 / 7 个分类（自制工具、资源类、查分服务类、私服类、Wiki、剧情站）。卡片按来源上色（黄 = 站主旗下、红 = 中文站、绿 = 外文 / 繁體站），支持按标签 / 颜色 / 体量排序和换位动画；还有一个「推荐网站」弹窗，投稿会进入站主收件箱。
- **谱面渲染器**：本地 C2S 与 UMIGURI UGC 谱面预览、官机风开场、角色与 HUD 自定义，网页端直接导出 MP4；页脚的「问题反馈」支持文字与截图。
- **ID 登记**：自制谱编号的占用登记。能从 `Music.xml` / `.mgxc` / `CueFile.xml` 整夹读取，自动算难度（`自制紫/黑` 这类多难度组合）；遇到官谱占用的 ID 会拒绝覆盖。
- **官谱查询**：`songs/songs.json` 驱动的曲名 / 等级 / BPM 查询。

## 技术栈

- **前端**：原生 HTML / CSS / JavaScript，无构建步骤；Three.js（`three.min.js`）负责 3D 舞台；Web Animations API + CSS container queries
- **托管**：GitHub Pages（`moortneli4.top`）
- **后端**：两个独立的 Netlify Functions 站点
  - `moortneli4-id-api.netlify.app` — 自制谱 ID 登记（数据写在 `registry` 分支）
  - `moortneli4-collect-api.netlify.app` — 收集站收录意见（Netlify Blobs 私有存储）
- **本地**：`node server.js`，零 npm 依赖

## 本地运行

```powershell
git clone https://github.com/moortneli4-ops/moortneli4-site.git
cd moortneli4-site
node server.js
```

打开 <http://127.0.0.1:8788>。

可选：想试本地聊天，把 `.env.example` 复制成 `.env` 并填 `DEEPSEEK_API_KEY`（GitHub Pages 上没有聊天后端）。

## 目录结构

```
render/           中二谱面渲染器静态构建（由 chunithm-renderer-demo 以 --base=/render/ 构建）
collect/          收集站（page.js 数据 / theatre.css 样式 / review.html 收件箱 / suggest.js 弹窗 / render-review.html 渲染器反馈收件箱）
collect-api/      收录意见 API 源码（独立 Netlify 站）
id/               自制谱 ID 登记前端（readers.js 读谱面 / id.js 界面）
songs/            官谱查询（songs.json）
b30/ chara/ l2d/ chart/ CreationCity/ v2/   各子站
lib/ netlify/     登记 API 源码（Netlify Functions）
server.js         本机静态服务 + /api/ids + /api/chat
data/             登记表只读镜像（权威数据在 registry 分支）
```

## 分支与数据

| 分支 | 内容 |
|---|---|
| `main` | 站点代码与文档 |
| `registry` | ID 登记数据 `id-registry.json`（登记 API 写） |

问卷和投稿分别存入 ID API 的 `survey-responses` 和收集站 API 的 `collect-suggestions` 私有 Blobs。部署任一 API 前必须先在 collect-api 目录运行 `npm install` 和 `node build.cjs`，生成两个项目的函数。不要把原始记录、备份或管理口令提交到 Git。

`main` 里的 `data/id-registry.json` 只是只读镜像，**权威数据在 `registry` 分支**。

## 文档

- [运营与开发手册](./运营与开发手册.md) — 架构、日常维护、部署、2026-12-24～25 改进记录
- [运维日志](./运维日志.md) — 改动流水
- [优化说明（2026-12-24～25）](./优化说明-2026-12-24-25.md) — 对外版更新介绍
- [收录意见 API 说明](./collect-api/README.md)

## 关于作者

莫特奈利斯，来自上海交通大学设计学院。平时打中二节奏（CHUNITHM），偶尔写点自制谱。

- 🌐 个人站：<https://moortneli4.top>
- 📺 B 站主页：<https://space.bilibili.com/500049877>

## 致谢

- [Three.js](https://threejs.org/) — MIT（[THREE-LICENSE.txt](./THREE-LICENSE.txt)）
- 字体：[ZCOOL KuaiLe](https://fonts.google.com/specimen/ZCOOL+KuaiLe)、Noto Serif SC（Google Fonts，OFL）
- 其他素材来源见 [CREDITS.md](./CREDITS.md)

---

<sub>莫特奈利斯 · 中二节奏 / CHUNITHM · 用爱发电</sub>
