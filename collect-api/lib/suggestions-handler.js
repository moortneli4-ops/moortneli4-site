"use strict";

const core = require("./suggestions-core");
const store = require("./private-store");
const { CORS, json, header, readEventBody, isAdmin, rateLimited } = require("./http");

exports.handler = async (event) => {
  const method = String(event.httpMethod || "GET").toUpperCase();
  if (method === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };
  if (method === "POST") return create(event);
  if (method === "GET") return list(event);
  return json(405, { error: "只接受 GET 或 POST。" });
};

async function create(event) {
  const declared = Number(header(event, "content-length") || 0);
  if (declared > core.MAX_BODY_BYTES) return json(413, { error: "内容太大了。" });
  let body;
  try {
    body = readEventBody(event);
  } catch {
    return json(400, { error: "提交内容不是有效的 JSON。" });
  }
  const normalized = core.normalize(body);
  if (!normalized.ok) return json(400, { error: normalized.error });
  // 蜜罐被填：假装成功，不入库。
  if (normalized.spam) return json(200, { ok: true, id: null });
  if (rateLimited(event)) return json(429, { error: "提得太频繁了，过十分钟再试。" });
  const record = {
    id: core.newId(),
    receivedAt: new Date().toISOString(),
    status: "pending",
    source: "collect",
    ...normalized.suggestion,
  };
  try {
    await store.insert(event, "collect-suggestions", record);
  } catch (error) {
    console.error("suggestions create: storage failed");
    return json(503, { error: "收录意见没有收下，请稍后再试。" });
  }
  return json(200, { ok: true, id: record.id });
}

async function list(event) {
  if (event.queryStringParameters?.view === "catalog") {
    try { return json(200, store.catalog(await store.listSuggestions(event))); }
    catch { return json(503, { error: "收录目录暂不可用" }); }
  }
  if (!isAdmin(event)) return json(401, { error: "需要管理口令。" });
  try {
    const items = await store.listSuggestions(event);
    return json(200, { ok: true, items });
  } catch (error) {
    console.error("suggestions list: storage failed");
    return json(503, { error: "现在还读不到收录意见，请稍后再试。" });
  }
}
