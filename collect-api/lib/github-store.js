"use strict";

const { newId } = require("./suggestions-core");

const DEFAULT_REPO = "moortneli4-ops/moortneli4-site";
const DEFAULT_BRANCH = "collect-suggestions";
const DEFAULT_DIR = "suggestions";

function config(env) {
  const token = env && env.GITHUB_TOKEN;
  if (!token) return null;
  return {
    token,
    repo: (env.GITHUB_REPO || DEFAULT_REPO).trim(),
    branch: (env.COLLECT_SUGGESTIONS_BRANCH || DEFAULT_BRANCH).trim(),
    dir: (env.COLLECT_SUGGESTIONS_DIR || DEFAULT_DIR).trim().replace(/^\/+|\/+$/g, ""),
  };
}

function encodedPath(value) {
  return String(value).split("/").map(encodeURIComponent).join("/");
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function headers(cfg) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${cfg.token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "moortneli4-collect-api",
    "Content-Type": "application/json",
  };
}

async function github(cfg, path, init) {
  return fetch(`https://api.github.com${path}`, {
    ...(init || {}),
    headers: { ...headers(cfg), ...((init && init.headers) || {}) },
  });
}

async function createSuggestion(env, record) {
  const cfg = config(env);
  if (!cfg) throw httpError(503, "收录意见 API 还没配置 GitHub 密钥。");
  for (let attempt = 0; attempt < 3; attempt++) {
    if (!/^[\w.-]+$/.test(record.id)) throw httpError(500, "收录意见编号不正确。");
    const filePath = `${cfg.dir}/${record.id}.json`;
    const response = await github(cfg, `/repos/${cfg.repo}/contents/${encodedPath(filePath)}`, {
      method: "PUT",
      body: JSON.stringify({
        message: `收录意见：${record.name || record.url}`,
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
    console.error("Collect suggestion GitHub write failed:", response.status, text.slice(0, 300));
    throw httpError(503, response.status === 401 || response.status === 403
      ? "收录意见存档没有写权限。"
      : "收录意见存档还没准备好，请稍后再试。");
  }
  throw httpError(503, "收录意见没有收下，请再交一次。");
}

async function listSuggestions(env) {
  const cfg = config(env);
  if (!cfg) throw httpError(503, "收录意见 API 还没配置 GitHub 密钥。");
  const listingUrl = `/repos/${cfg.repo}/contents/${encodedPath(cfg.dir)}?ref=${encodeURIComponent(cfg.branch)}`;
  const response = await github(cfg, listingUrl);
  if (response.status === 404) return [];
  if (!response.ok) {
    console.error("Collect suggestion GitHub list failed:", response.status);
    throw httpError(503, "现在还读不到收录意见，请稍后再试。");
  }
  const listing = await response.json();
  const files = (Array.isArray(listing) ? listing : [])
    .filter((item) => item && item.type === "file" && String(item.name).endsWith(".json"));
  files.sort((a, b) => String(b.name).localeCompare(String(a.name)));
  const picked = files.slice(0, 200);
  const items = [];
  for (let i = 0; i < picked.length; i += 10) {
    const chunk = picked.slice(i, i + 10);
    const got = await Promise.all(chunk.map(async (file) => {
      try {
        const res = await fetch(file.url, { headers: headers(cfg) });
        if (!res.ok) return null;
        const data = await res.json();
        const text = Buffer.from(String(data.content || ""), "base64").toString("utf8");
        return JSON.parse(text);
      } catch (error) {
        console.error("Collect suggestion read failed:", file.name, error.message || error);
        return null;
      }
    }));
    for (const item of got) if (item && item.id) items.push(item);
  }
  items.sort((a, b) => String(b.receivedAt || "").localeCompare(String(a.receivedAt || "")));
  return items;
}

async function decideSuggestion(env, id, decision) {
  const cfg = config(env);
  if (!cfg) throw httpError(503, "收录意见 API 还没配置 GitHub 密钥。");
  if (!/^[\w.-]+$/.test(String(id || ""))) throw httpError(400, "收录意见编号不正确。");
  if (!["pending", "accepted", "rejected"].includes(decision)) throw httpError(400, "未知的处理结果。");
  const filePath = `${cfg.dir}/${id}.json`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const getResponse = await github(cfg, `/repos/${cfg.repo}/contents/${encodedPath(filePath)}?ref=${encodeURIComponent(cfg.branch)}`);
    if (getResponse.status === 404) throw httpError(404, "没找到这条收录意见。");
    if (!getResponse.ok) throw httpError(503, "读取收录意见失败，请稍后再试。");
    const current = await getResponse.json();
    let record;
    try {
      record = JSON.parse(Buffer.from(String(current.content || ""), "base64").toString("utf8"));
    } catch {
      throw httpError(500, "收录意见存档格式不对。");
    }
    record.status = decision;
    if (decision === "pending") delete record.decidedAt;
    else record.decidedAt = new Date().toISOString();
    const putResponse = await github(cfg, `/repos/${cfg.repo}/contents/${encodedPath(filePath)}`, {
      method: "PUT",
      body: JSON.stringify({
        message: `收录意见：标记 ${decision}`,
        content: Buffer.from(JSON.stringify(record, null, 2), "utf8").toString("base64"),
        branch: cfg.branch,
        sha: current.sha,
      }),
    });
    if (putResponse.ok) return record;
    const text = await putResponse.text();
    if ((putResponse.status === 409 || putResponse.status === 422) && attempt < 2) continue;
    console.error("Collect suggestion GitHub decision failed:", putResponse.status, text.slice(0, 300));
    throw httpError(503, "处理结果没有写上，请稍后再试。");
  }
  throw httpError(503, "处理结果没有写上，请稍后再试。");
}

module.exports = { config, createSuggestion, listSuggestions, decideSuggestion };
