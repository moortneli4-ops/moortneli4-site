"use strict";

const { randomBytes } = require("crypto");

const MAX_BODY_BYTES = 16 * 1024;
const WINDOW_MS = 60 * 1000;
const WRITE_LIMIT = 20;
const buckets = new Map();

const ONE = {
  q1: ["经常独立创作", "2–3 人", "4–6 人", "7 人以上", "人数变化较大"],
  q3: ["攻略 / 资讯", "谱面 / 关卡", "二创视频", "独立游戏", "其他"],
  q4: ["自己", "团队账号", "公司或官方团队", "混合"],
  q6: ["当天就能推进", "1–2 天", "一周左右", "经常拖到错过热点"],
  q7: ["按个人喜好", "按工序", "按各自擅长", "一人主导、其他人配合", "做到哪算哪", "基本不合作"],
  q10: ["看数据", "内部评价", "观众反馈", "说不清"],
  q11: ["没人", "个别人", "全员", "有统一工具 / 流程"],
  q13: ["自己把关", "团队负责人", "全员一起", "没人把关", "不用 AI"],
  q14: ["经常", "偶尔", "没有", "说不清"],
  q15: ["播放", "完播", "互动", "涨粉", "收益"],
  q17: ["标题 / 封面", "选题", "剪辑", "发布时间", "没有改过", "记不清"],
};

const MANY = {
  q2: ["策划 / 构思", "准备 / 测试", "制作 / 执行", "美术 / 视觉", "剪辑 / 后期", "运营 / 发布", "技术 / 工具", "其他"],
  q5: ["等思路确定", "等前置条件或素材", "等录制或制作", "等剪辑后期", "等审稿确认", "等发布排期", "基本不用等"],
  q8: ["选题", "分工", "风格统一", "排期", "发布", "复盘"],
  q9: ["砍掉一部分内容", "加班赶", "分头同时做", "延期发", "放弃这个热点"],
  q12: ["选题", "脚本", "生图", "配音", "剪辑", "字幕", "封面"],
  q16: ["改标题封面", "换选题", "加更", "坚持原方向", "复盘"],
};

const QUESTION_NO = {
  q1: "1", q2: "2", q3: "3", q4: "4", q5: "5", q6: "6", q7: "7", q8: "8",
  q9: "9", q10: "10", q11: "11", q12: "12", q13: "13", q14: "14", q15: "15",
  q16: "16", q17: "17", q18: "18", q19: "19",
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  Vary: "Origin",
};

function newId() {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  return `${stamp}-${randomBytes(4).toString("hex")}`;
}

function fail(message) {
  return { ok: false, error: message };
}

function one(raw, key) {
  const value = raw[key];
  if (typeof value !== "string" || !ONE[key].includes(value)) {
    return fail(`第 ${QUESTION_NO[key]} 题还没选对。`);
  }
  return value;
}

function many(raw, key) {
  const value = raw[key];
  const options = MANY[key];
  if (!Array.isArray(value) || value.length === 0 || value.length > options.length) {
    return fail(`第 ${QUESTION_NO[key]} 题还没选对。`);
  }
  const picked = [];
  for (const item of value) {
    if (typeof item !== "string" || !options.includes(item) || picked.includes(item)) {
      return fail(`第 ${QUESTION_NO[key]} 题还没选对。`);
    }
    picked.push(item);
  }
  if (key === "q5" && picked.includes("基本不用等") && picked.length > 1) {
    return fail("第 5 题里「基本不用等」不能和其他选项一起选。");
  }
  return picked;
}

function note(raw, picked, number) {
  if (raw != null && typeof raw !== "string") return fail(`第 ${number} 题的补充格式不正确。`);
  const text = String(raw || "").trim();
  if (text.length > 40) return fail(`第 ${number} 题的补充太长了。`);
  if (text && !picked.includes("其他")) return fail(`第 ${number} 题的补充和选项对不上。`);
  return text;
}

function normalize(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("答卷格式不正确。");
  if (body.questionnaire !== "team-creation-flow" || body.version !== 1) return fail("这不是这一版问卷。");
  const raw = body.answers;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail("答卷格式不正确。");

  const answers = {};
  for (const key of Object.keys(ONE)) {
    const value = one(raw, key);
    if (value && value.ok === false) return value;
    answers[key] = value;
  }
  for (const key of Object.keys(MANY)) {
    const value = many(raw, key);
    if (value && value.ok === false) return value;
    answers[key] = value;
  }

  const q2Note = note(raw.q2Note, answers.q2, "2");
  if (q2Note && q2Note.ok === false) return q2Note;
  const q3Note = note(raw.q3Note, [answers.q3], "3");
  if (q3Note && q3Note.ok === false) return q3Note;
  answers.q2Note = q2Note;
  answers.q3Note = q3Note;

  const scale = raw.q18;
  if (!scale || typeof scale !== "object" || Array.isArray(scale)) return fail("第 18 题还有空着的。");
  answers.q18 = {};
  for (const name of ["q18a", "q18b", "q18c", "q18d", "q18e"]) {
    const score = Number(scale[name]);
    if (!Number.isInteger(score) || score < 1 || score > 5) return fail("第 18 题还有空着的。");
    answers.q18[name] = score;
  }

  if (raw.q19 != null && typeof raw.q19 !== "string") return fail("第 19 题格式不正确。");
  const q19 = String(raw.q19 || "").trim();
  if ([...q19].length > 800) return fail("第 19 题太长了。");
  answers.q19 = q19;

  return {
    ok: true,
    response: { questionnaire: "team-creation-flow", version: 1, answers },
  };
}

function send(res, status, payload) {
  for (const [key, value] of Object.entries(CORS_HEADERS)) res.setHeader(key, value);
  res.setHeader("Allow", "POST, OPTIONS");
  return res.status(status).json(payload);
}

function checkRateLimit(req) {
  const now = Date.now();
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const key = forwarded || String(req.headers["x-real-ip"] || "local");
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.start >= WINDOW_MS) {
    bucket = { start: now, count: 0 };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (buckets.size > 2000) {
    for (const [name, value] of buckets) if (now - value.start >= WINDOW_MS) buckets.delete(name);
  }
  return bucket.count <= WRITE_LIMIT;
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body !== "string") return {};
  if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
    const error = new Error("请求内容过大。");
    error.status = 413;
    throw error;
  }
  return req.body ? JSON.parse(req.body) : {};
}

async function handle(req, res, store) {
  if (req.method === "OPTIONS") {
    for (const [key, value] of Object.entries(CORS_HEADERS)) res.setHeader(key, value);
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "POST") return send(res, 405, { error: "问卷只接受交卷。" });

  if (!checkRateLimit(req)) {
    res.setHeader("Retry-After", "60");
    return send(res, 429, { error: "交得太勤了，请一分钟后再试。" });
  }

  let body;
  try {
    const declaredLength = Number(req.headers["content-length"] || 0);
    if (declaredLength > MAX_BODY_BYTES) return send(res, 413, { error: "请求内容过大。" });
    body = readBody(req);
  } catch (error) {
    return send(res, error.status || 400, { error: error.status === 413 ? error.message : "请求内容不是有效 JSON。" });
  }

  const normalized = normalize(body);
  if (!normalized.ok) return send(res, 400, { error: normalized.error });

  const record = {
    id: newId(),
    receivedAt: new Date().toISOString(),
    ...normalized.response,
  };
  try {
    await store(record);
  } catch (error) {
    console.error("Survey store failed:", error);
    return send(res, error.status || 503, {
      error: error.status && error.message ? error.message : "答卷没有收下，请再交一次。",
    });
  }
  return send(res, 200, { ok: true, id: record.id });
}

module.exports = { ONE, MANY, normalize, newId, handle, MAX_BODY_BYTES };
