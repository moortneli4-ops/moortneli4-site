"use strict";

const { getStore } = require("@netlify/blobs");

function storage(event, name = "collect-suggestions") {

  return getStore({ name, consistency: "strong" });
}

async function insert(event, name, record) {
  const result = await storage(event, name).setJSON(record.id, record, { onlyIfNew: true });
  if (!result.modified) throw new Error("Duplicate submission");
}

async function listSuggestions(event) {
  const store = storage(event);
  const { blobs } = await store.list();
  const entries = [];
  for (let i = 0; i < blobs.length; i += 10) {
    const batch = await Promise.all(blobs.slice(i, i + 10).map(({key}) => store.get(key, {type: "json"})));
    entries.push(...batch.filter(Boolean));
  }
  return entries.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
}

function catalog(entries) {
  const sites = new Map();
  for (const item of entries) {
    if (item.status !== "accepted") continue;
    let url;
    try { url = new URL(item.url); } catch { continue; }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
    const text = (value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "";
    if (!sites.has(url.href)) sites.set(url.href, {
      url: url.href, name: text(item.name, 60) || url.hostname,
      description: text(item.description, 300), category: text(item.category, 16)
    });
  }
  return [...sites.values()];
}

async function decideSuggestion(event, id, decision) {
  if (!/^[\w-]+$/.test(id) || !["pending", "accepted", "rejected"].includes(decision)) return null;
  const store = storage(event);
  const current = await store.getWithMetadata(id, { type: "json" });
  if (!current) return null;
  const record = { ...current.data, status: decision };
  if (decision === "pending") delete record.decidedAt;
  else record.decidedAt = new Date().toISOString();
  const result = await store.setJSON(id, record, { onlyIfMatch: current.etag });
  return result.modified ? record : false;
}

module.exports = { insert, listSuggestions, decideSuggestion, catalog };
