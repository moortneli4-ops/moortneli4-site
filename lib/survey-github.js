"use strict";

const { newId } = require("./survey-api");

const DEFAULT_REPO = "moortneli4-ops/moortneli4-site";
const DEFAULT_BRANCH = "survey-responses";
const DEFAULT_DIR = "responses";

function config(env) {
  const token = env && env.GITHUB_TOKEN;
  if (!token) return null;
  return {
    token,
    repo: (env.GITHUB_REPO || DEFAULT_REPO).trim(),
    branch: (env.GITHUB_SURVEY_BRANCH || DEFAULT_BRANCH).trim(),
    dir: (env.GITHUB_SURVEY_DIR || DEFAULT_DIR).trim().replace(/^\/+|\/+$/g, ""),
  };
}

function contentsUrl(cfg, filePath) {
  const encoded = filePath.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${cfg.repo}/contents/${encoded}`;
}

async function createResponse(env, record) {
  const cfg = config(env);
  if (!cfg) {
    const error = new Error("问卷 API 尚未配置 GitHub 密钥。");
    error.status = 503;
    throw error;
  }
  if (!/^[\w.-]+$/.test(record.id)) {
    const error = new Error("答卷编号不正确。");
    error.status = 500;
    throw error;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const filePath = `${cfg.dir}/${record.id}.json`;
    const response = await fetch(contentsUrl(cfg, filePath), {
      method: "PUT",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        message: "Collect a survey response",
        content: Buffer.from(JSON.stringify(record, null, 2), "utf8").toString("base64"),
        branch: cfg.branch,
      }),
    });
    if (response.ok) return record.id;
    const text = await response.text();
    if (response.status === 422 && /sha/i.test(text) && attempt < 2) {
      record.id = newId();
      continue;
    }
    console.error("Survey GitHub write failed:", response.status, text.slice(0, 300));
    const error = new Error(response.status === 401 || response.status === 403
      ? "问卷存档还没有写权限。"
      : "问卷存档还没有准备好，请稍后再交。");
    error.status = 503;
    throw error;
  }
  const error = new Error("答卷没有收下，请再交一次。");
  error.status = 503;
  throw error;
}

module.exports = { createResponse };
