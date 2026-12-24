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

`GET` 也可以把口令放 `Authorization: Bearer <token>`。返回 `{ok:true, items:[...]}`。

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
  lib/suggestions-core.js           校验 + 编号
  lib/github-store.js               GitHub 分支读写
  lib/http.js                       CORS / 口令 / 限流（每 IP 10 分钟 8 次）
  public/index.html                 说明页
```

## 再部署（改完 collect-api/ 后）

```powershell
cd collect-api
netlify deploy --prod --site d584be28-8b23-42ce-95e2-98b92219d503 --dir public --functions functions
```

（.netlify 状态不会自动写到 collect-api 子目录，所以用 `--site` 指定。）
