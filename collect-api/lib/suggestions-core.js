"use strict";

const { randomBytes } = require("crypto");

const MAX_BODY_BYTES = 8 * 1024;
const CATEGORIES = ["自制工具", "资源类", "查分服务类", "私服类", "Wiki", "剧情站", "不确定"];

function newId() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  return `${stamp}-${randomBytes(3).toString("hex")}`;
}

function fail(message) {
  return { ok: false, error: message };
}

function normalize(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("提交格式不正确。");
  // 蜜罐字段：正常看不到，机器人会填。直接当成功但不入库。
  if (typeof body.website === "string" && body.website.trim()) return { ok: true, spam: true };

  const rawUrl = String(body.url ?? "").trim();
  if (!rawUrl) return fail("网址还没填。");
  if (rawUrl.length > 300) return fail("网址太长了。");
  let parsed;
  try {
    parsed = new URL(/^[a-z][a-z0-9+.-]*:/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
  } catch {
    return fail("网址格式不太对，试试 https:// 开头。");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fail("网址只能是 http 或 https。");
  if (parsed.username || parsed.password) return fail("网址里不要带账号密码。");
  if (!parsed.hostname || !parsed.hostname.includes(".")) return fail("网址格式不太对。");

  const name = String(body.name ?? "").trim();
  if (name.length > 60) return fail("网站名称最多 60 个字。");
  const description = String(body.description ?? "").trim();
  if (!description) return fail("描述还没写。");
  if (description.length > 300) return fail("描述最多 300 个字。");
  const category = String(body.category ?? "").trim();
  if (category && !CATEGORIES.includes(category)) return fail("分类不在列表里。");
  const contact = String(body.contact ?? "").trim();
  if (contact.length > 60) return fail("联系方式最多 60 个字。");

  return { ok: true, suggestion: { name, url: parsed.href, description, category, contact } };
}

module.exports = { MAX_BODY_BYTES, CATEGORIES, newId, normalize };
