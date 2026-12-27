# 收集站 · 收录意见 API

给「中二相关工具收集站」收网友推荐网站用的独立 Netlify Functions API。

- 站点：https://moortneli4-collect-api.netlify.app
- Netlify 项目：`moortneli4-collect-api`（与 id 站的 `moortneli4-id-api` 分开）
- 收件箱（站主用）：https://moortneli4.top/collect/review.html
- 数据：GitHub 仓库 `moortneli4-ops/moortneli4-site` 的 `collect-suggestions` 分支，`suggestions/<id>.json` 一条一个文件

## 端点

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/suggestions` | 提交收录意见：`{url, name?, description, category?, contact?}`；`website` 是蜜罐字段（正常留空） |
| GET | `/api/suggestions?token=管理口令` | 收件箱列表（需要 `COLLECT_ADMIN_TOKEN`） |
| POST | `/api/suggestions/decision` | 标记：`{id, decision: "accepted"\|"rejected"\|"pending", token}` |
| POST | `/api/render-feedback` | 渲染器问题反馈：`{text, image?}`。`text` 为 1–2000 字；`image` 可选，为前端压缩后的 JPEG data URL（上限 1.5 MB 请求体） |
| GET | `/api/render-feedback` | 用管理口令读取反馈编号列表（`Authorization: Bearer <口令>`） |
| GET | `/api/render-feedback?id=...` | 读取单条反馈及截图 |
| DELETE | `/api/render-feedback?id=...` | 删除单条反馈及截图 |

`GET` 也可以把口令放 `Authorization: Bearer <token>`。返回 `{ok:true, items:[...]}`。

渲染器问题反馈只接受来自 `https://moortneli4.top`、`https://www.moortneli4.top`
和本地预览的来源；数据写入 Netlify Blobs 的 `render-feedback` 存储，不走 GitHub
数据分支。收件箱在 `/collect/render-review.html`，管理口令沿用 `COLLECT_ADMIN_TOKEN`。
前端入口在 `/render/` 页脚：「问题反馈」可填文字并附 JPEG/PNG/WebP 截图，浏览器会先
缩成 JPEG；`collect-api/lib/render-feedback.mjs` 负责校验与存储。

## 环境变量（Netlify 站点设置）

| Key | 说明 |
|---|---|
| `GITHUB_TOKEN` | 仓库 Contents 读写（同 id API 用的那个） |
| `GITHUB_REPO` | `moortneli4-ops/moortneli4-site` |
| `COLLECT_SUGGESTIONS_BRANCH` | `collect-suggestions` |
| `COLLECT_SUGGESTIONS_DIR` | `suggestions` |
| `COLLECT_ADMIN_TOKEN` | 收件箱 / 标记用的管理口令 |

## 本地文件

```
collect-api/
  netlify.toml              重写 /api/suggestions → functions
  functions/suggestions.js          GET 管理列表 / POST 提交
  functions/suggestion-decision.js  标记 收录 / 不收录 / 待定
  lib/render-feedback.mjs           /api/render-feedback（Netlify Functions v2）
  lib/suggestions-core.js           校验 + 编号
  lib/github-store.js               GitHub 分支读写
  lib/http.js                       CORS / 口令 / 限流（每 IP 10 分钟 8 次）
  public/index.html                 说明页
```

## 再部署（改完 collect-api/ 后）

```powershell
cd collect-api
npm install
node build.cjs
netlify deploy --prod --site d584be28-8b23-42ce-95e2-98b92219d503 --dir public --functions functions
```

（.netlify 状态不会自动写到 collect-api 子目录，所以用 `--site` 指定。）
`build.cjs` 用 esbuild 把 `lib/render-feedback.mjs`（含 `@netlify/blobs`）打包成
`functions/render-feedback.mjs`，后者是生成文件，不入库。

## 渲染器资源代理 `/api/render-asset?url=...`

QQ 的 Android WebView（Chrome 114）无法解码落雪 `assets2.lxns.net` 的
`Content-Encoding: br` immutable 引擎资产（2026-12-28 实机诊断：未压缩的 manifest、
谱面、jacket 正常，带 br 的 judge-timing.bin / chunithm.bin / resources.json 全部
TypeError: Failed to fetch）。`lib/render-asset.mjs`（构建到
`functions/render-asset.mjs`）只代理 `https://assets2.lxns.net/` 的 GET/HEAD 资源：
Node fetch 解码上游 br/gzip 后重新流式返回，**不复制 Content-Encoding 与压缩
Content-Length**；允许跨域、可长期缓存。前端 `render` 的 `fetchRetry.ts` 只在
直连 CDN 出现网络错误后切到此路径，并记住本会话剩余请求。
