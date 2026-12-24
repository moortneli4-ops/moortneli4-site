"use strict";

const { timingSafeEqual } = require("crypto");

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  Vary: "Origin",
};

function json(statusCode, payload) {
  return {
    statusCode,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  };
}

function header(event, name) {
  const wanted = String(name).toLowerCase();
  const all = (event && event.headers) || {};
  for (const [key, value] of Object.entries(all)) {
    if (String(key).toLowerCase() === wanted) return value;
  }
  return "";
}

function readEventBody(event) {
  if (!event || !event.body) return {};
  const text = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf8")
    : String(event.body);
  return JSON.parse(text);
}

function isAdmin(event, body) {
  const expected = process.env.COLLECT_ADMIN_TOKEN || "";
  if (!expected) return false;
  let got = "";
  if (event && event.queryStringParameters && event.queryStringParameters.token) got = event.queryStringParameters.token;
  if (!got) {
    const auth = String(header(event, "authorization") || "");
    if (auth.startsWith("Bearer ")) got = auth.slice(7).trim();
  }
  if (!got && body && typeof body.token === "string") got = body.token;
  if (!got) return false;
  const a = Buffer.from(String(got));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function clientIp(event) {
  const direct = String(header(event, "x-nf-client-connection-ip") || "").trim();
  if (direct) return direct;
  const forwarded = String(header(event, "x-forwarded-for") || "").split(",")[0].trim();
  return forwarded || "unknown";
}

const buckets = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 8;

function rateLimited(event) {
  const key = clientIp(event);
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.start >= WINDOW_MS) {
    bucket = { start: now, count: 0 };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > 2000) {
    for (const [name, value] of buckets) if (now - value.start >= WINDOW_MS) buckets.delete(name);
  }
  return bucket.count > LIMIT;
}

module.exports = { CORS, json, header, readEventBody, isAdmin, clientIp, rateLimited, WINDOW_MS, LIMIT };
