"use strict";

const store = require("./private-store");
const { CORS, json, readEventBody, isAdmin } = require("./http");

exports.handler = async (event) => {
  const method = String(event.httpMethod || "GET").toUpperCase();
  if (method === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };
  if (method !== "POST") return json(405, { error: "只接受 POST。" });
  let body;
  try {
    body = readEventBody(event);
  } catch {
    return json(400, { error: "提交内容不是有效的 JSON。" });
  }
  if (!isAdmin(event, body)) return json(401, { error: "需要管理口令。" });
  try {
    const record = await store.decideSuggestion(event, String(body.id || ""), String(body.decision || ""));
    if (record === null) return json(400, { error: "无效的投稿编号或操作。" });
    if (!record) return json(409, { error: "投稿已变化，请刷新后再试。" });
    return json(200, { ok: true, item: record });
  } catch (error) {
    console.error("suggestion decision: storage failed");
    return json(503, { error: "处理结果没有写上，请稍后再试。" });
  }
};
