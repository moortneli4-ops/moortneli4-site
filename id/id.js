const TEXT_KEYS = ["status", "title", "charter", "chart", "convert", "note"];

const q = document.getElementById("q");
const boot = document.getElementById("boot");
const app = document.getElementById("app");
const statsEl = document.getElementById("stats");
const zonesEl = document.getElementById("zones");
const rowsEl = document.getElementById("rows");
const viewLabel = document.getElementById("view-label");
const tableEmpty = document.getElementById("table-empty");
const form = document.getElementById("entry");
const formMsg = document.getElementById("form-msg");
const saveConflict = document.getElementById("save-conflict");
const importMsg = document.getElementById("import-msg");
const importList = document.getElementById("import-list");
const importGo = document.getElementById("import-go");
const conflictsEl = document.getElementById("conflicts");
const folderInput = document.getElementById("folder");

const ZONE_COLORS = ["#f5c518", "#f3a598", "#8fd4a8", "#9eb6ff", "#f0b4c8", "#d7c4ff", "#ffd27a", "#7ec8d4", "#e7b0f0", "#c6e07a", "#f6c6a0", "#a8e0d4", "#f7a8c4", "#c8d4f8", "#e6d48a", "#b7e3c4", "#f6d0e4", "#d4c2a8"];
let registry = null;
let byId = new Map();
let screen = "list";
let zoneLock = null;
let zoneBlocksCache = [];
let mode = "used";
let statusFilter = "";
let showEmpty = false;
let showOfficial = false;
let spans = [];
let spanLabel = "";
let pendingImport = [];
let blockedImport = [];
let folderClashes = [];
let shownClashes = [];
let pendingManual = null;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

const DIFF_ORDER = ["绿", "黄", "红", "紫", "黑"];
const DIFF_TONE = { 绿: "green", 黄: "yellow", 红: "red", 紫: "purple", 黑: "black" };

function statusClass(status) {
  const text = String(status || "").trim();
  if (!text || text === "空置") return "empty";
  if (text === "官谱") return "official";
  if (text === "WE") return "we";
  if (text === "自制WE") return "customWe";
  if (text.startsWith("自制")) return "custom";
  return "other";
}

function isCustomStatus(status) {
  return statusClass(status) === "custom";
}

function customColors(status) {
  const text = String(status || "").trim();
  if (text === "自制WE" || !text.startsWith("自制")) return [];
  return text.slice(2).split("/").map((part) => part.trim()).filter((part) => DIFF_ORDER.includes(part));
}

function tone(status) {
  const text = String(status || "").trim();
  const kind = statusClass(text);
  if (kind === "empty") return "empty";
  if (kind === "official") return "off";
  if (kind === "we" || kind === "customWe") return "we";
  if (kind === "custom") {
    const colors = customColors(text);
    for (const color of ["黑", "紫", "红", "黄", "绿"]) if (colors.includes(color)) return DIFF_TONE[color];
    if (text.includes("WE")) return "we";
    if (text.includes("黑")) return "black";
    if (text.includes("红")) return "red";
    if (text.includes("紫")) return "purple";
    return "custom";
  }
  if (text.includes("WE")) return "we";
  if (text.includes("黑")) return "black";
  if (text.includes("红")) return "red";
  if (text.includes("紫")) return "purple";
  return "custom";
}

function indexEntries() {
  byId = new Map(registry.entries.map((row) => [row.id, row]));
}

function counts() {
  const tally = { used: 0, empty: 0, official: 0, we: 0, custom: 0, customWe: 0 };
  for (const row of registry.entries) {
    const kind = statusClass(row.status);
    if (kind === "empty") tally.empty += 1;
    else tally.used += 1;
    if (kind === "official") tally.official += 1;
    else if (kind === "we") tally.we += 1;
    else if (kind === "custom") tally.custom += 1;
    else if (kind === "customWe") tally.customWe += 1;
  }
  return tally;
}

function ruleLine() {
  const rules = new Map((registry.rules || []).map((rule) => [rule.name, rule.value]));
  const official = rules.get("官谱起点") && rules.get("官谱终点")
    ? `官谱 ${rules.get("官谱起点")}–${rules.get("官谱终点")}`
    : "";
  return official;
}

function renderStats() {
  const tally = counts();
  const chips = [
    ["used", "", "已占用", tally.used],
    ["status", "空置", "空置", tally.empty],
    ["status", "官谱", "官谱", tally.official],
    ["status", "WE", "WE", tally.we],
    ["status", "自制", "自制", tally.custom],
    ["status", "自制WE", "自制WE", tally.customWe],
  ];
  const line = ruleLine();
  statsEl.innerHTML = chips.map(([nextMode, filter, label, count]) => {
    const on = mode === nextMode && statusFilter === filter && !q.value.trim() && mode !== "spans" && mode !== "range";
    return `<button type="button" class="${on ? "is-on" : ""}" data-mode="${nextMode}" data-filter="${filter}">${label}<b>${count}</b></button>`;
  }).join("") + (line ? `<span class="rule">${esc(line)}</span>` : "");
}

function zonePalette(blocks) {
  const palette = new Map();
  for (const block of blocks) {
    if (!palette.has(block.charter)) palette.set(block.charter, ZONE_COLORS[palette.size % ZONE_COLORS.length]);
  }
  return palette;
}

function collectBlocks() {
  const blocks = [];
  for (const item of registry.reserves || []) {
    for (const [start, end] of parseRanges(item.range)) {
      blocks.push({ charter: item.charter, note: item.note || "", start, end });
    }
  }
  blocks.sort((a, b) => a.start - b.start || a.end - b.end || a.charter.localeCompare(b.charter, "zh"));
  return blocks;
}

function reservesFromBlocks(blocks) {
  const groups = new Map();
  const ordered = [...blocks].sort((a, b) => a.start - b.start || a.end - b.end);
  for (const block of ordered) {
    const key = `${block.charter}\n${block.note || ""}`;
    if (!groups.has(key)) groups.set(key, { charter: block.charter, note: block.note || "", spans: [], start: block.start });
    groups.get(key).spans.push([block.start, block.end]);
  }
  return [...groups.values()]
    .sort((a, b) => a.start - b.start)
    .map((group) => {
      const item = {
        charter: group.charter,
        range: group.spans.map(([start, end]) => (start === end ? String(start) : `${start}~${end}`)).join("；"),
      };
      if (group.note) item.note = group.note;
      return item;
    });
}

function overlapText(blocks, selfIndex) {
  const self = blocks[selfIndex];
  if (!self) return "";
  for (let index = 0; index < blocks.length; index += 1) {
    if (index === selfIndex) continue;
    const other = blocks[index];
    if (self.start <= other.end && other.start <= self.end) {
      return `编辑失败：和 ${other.charter} ${other.start}–${other.end} 撞了`;
    }
  }
  for (const run of officialBlocks("官谱")) {
    if (self.start <= run.end && run.start <= self.end) {
      const label = run.start === run.end ? String(run.start) : `${run.start}–${run.end}`;
      return `编辑失败：和 官谱 ${label} 撞了`;
    }
  }
  return "";
}

function gapHint(prev, next, occupied = []) {
  const coveredBefore = (point) => occupied
    .filter((block) => block.start < point)
    .reduce((max, block) => Math.max(max, block.end), 0);
  if (prev && next) {
    const start = coveredBefore(next.start) + 1;
    const end = next.start - 1;
    return start > end ? "这两段已经贴上了" : `空号 ${start}–${end}`;
  }
  if (!prev && next) {
    const start = coveredBefore(next.start) + 1;
    const end = next.start - 1;
    return start > end ? "前面已经贴到 1" : `空号 ${start}–${end}`;
  }
  if (prev && !next) {
    const end = occupied.reduce((max, block) => Math.max(max, block.end), prev.end);
    return `空号 ${end + 1} 往后`;
  }
  return "还没有分区，从这里加第一段";
}

function zoneFields(root) {
  const charter = root.querySelector("[name=charter]").value.trim();
  const startText = root.querySelector("[name=start]").value.trim();
  const endText = root.querySelector("[name=end]").value.trim();
  const note = root.querySelector("[name=note]").value.trim();
  if (!charter) return { error: "编辑失败：要写谱师" };
  if (!/^\d+$/.test(startText) || !/^\d+$/.test(endText)) return { error: "编辑失败：范围要是数字" };
  let start = Number(startText);
  let end = Number(endText);
  if (start > end) [start, end] = [end, start];
  if (start <= 0) return { error: "编辑失败：范围要是数字" };
  return { charter, start, end, note };
}

function zoneForm(block) {
  return `<form class="zone-form">
    <input name="charter" value="${esc(block.charter)}" aria-label="谱师">
    <input name="start" value="${block.start}" inputmode="numeric" aria-label="起点">
    <input name="end" value="${block.end}" inputmode="numeric" aria-label="终点">
    <input name="note" value="${esc(block.note || "")}" placeholder="备注，可空" aria-label="备注">
    <button type="submit">保存</button>
    <button type="button" data-act="cancel">取消</button>
    <p class="zone-fail"></p>
  </form>`;
}

function addForm(after) {
  return `<form class="gap-form" data-after="${after}">
    <input name="charter" placeholder="谱师" aria-label="谱师">
    <input name="start" inputmode="numeric" placeholder="起点" aria-label="起点">
    <input name="end" inputmode="numeric" placeholder="终点" aria-label="终点">
    <input name="note" placeholder="备注，可空" aria-label="备注">
    <button type="submit">放上</button>
    <button type="button" data-act="cancel">取消</button>
    <p class="zone-fail"></p>
  </form>`;
}

function gapHtml(after, prev, next, occupied) {
  const hint = gapHint(prev, next, occupied);
  const stuck = hint.includes("贴");
  const open = zoneLock === `add:${after}`;
  const visible = open || (!prev && !next);
  let body = `<span>${esc(hint)}</span>`;
  if (!stuck) body += open ? addForm(after) : `<button type="button" data-act="add" data-after="${after}">在这里新增</button>`;
  return `<div class="gap${visible ? " is-open" : ""}">${`<div class="gap-card">${body}</div>`}</div>`;
}

function zoneHtml(block, index, palette) {
  const color = palette.get(block.charter);
  if (zoneLock === `edit:${index}`) {
    return `<article class="zone is-editing" style="--zone:${color}">${zoneForm(block)}</article>`;
  }
  return `<article class="zone" style="--zone:${color}">
    <div class="zone-main">
      <strong>${esc(block.charter)}</strong>
      <span class="zone-range">${block.start}–${block.end}</span>
      <span>${block.end - block.start + 1} 个号</span>
      ${block.note ? `<span class="zone-note">${esc(block.note)}</span>` : ""}
    </div>
    <div class="zone-tools">
      <button type="button" data-act="edit" data-i="${index}">编辑</button>
      <button type="button" data-act="delete" data-i="${index}">删除</button>
    </div>
  </article>`;
}

function officialBlocks(kind) {
  const blocks = [];
  let start = 0;
  let end = 0;
  let count = 0;
  const flush = () => {
    if (!count) return;
    blocks.push({
      charter: kind,
      start,
      end,
      official: true,
      note: `${count} 首`,
    });
    count = 0;
  };
  for (const row of registry.entries) {
    if (blockKind(row) !== kind) {
      flush();
      continue;
    }
    if (count && row.id === end + 1) {
      end = row.id;
      count += 1;
    } else {
      flush();
      start = end = row.id;
      count = 1;
    }
  }
  flush();
  return blocks;
}

function officialZoneHtml(block) {
  const label = block.start === block.end ? String(block.start) : `${block.start}–${block.end}`;
  const color = block.charter === "WE" ? "#d7ecff" : "#efe4cc";
  return `<article class="zone official" style="--zone:${color}">
    <div class="zone-main">
      <strong>${esc(block.charter)}</strong>
      <span class="zone-range">${label}</span>
      <span>${esc(block.note)}</span>
    </div>
  </article>`;
}

function renderZones() {
  zoneBlocksCache = collectBlocks();
  const palette = zonePalette(zoneBlocksCache);
  const display = [
    ...zoneBlocksCache.map((block, index) => ({ ...block, index })),
    ...officialBlocks("WE"),
  ].sort((a, b) => a.start - b.start || a.end - b.end);
  if (!display.length) {
    zonesEl.innerHTML = gapHtml(-1, null, null);
    return;
  }
  const parts = [];
  let lastReserve = -1;
  parts.push(gapHtml(-1, null, display[0], display));
  display.forEach((block, index) => {
    parts.push(block.official ? officialZoneHtml(block) : zoneHtml(block, block.index, palette));
    if (!block.official) lastReserve = block.index;
    parts.push(gapHtml(lastReserve, block, display[index + 1] || null, display));
  });
  zonesEl.innerHTML = parts.join("");
}

const REGISTRY_RAW = "https://raw.githubusercontent.com/moortneli4-ops/moortneli4-site/registry/id-registry.json";

function apiUrl(path) {
  const base = (window.REGISTRY_API_BASE || "").replace(/\/$/, "");
  return base ? `${base}${path}` : path;
}

async function postJson(path, payload) {
  const url = apiUrl(path);
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    error.offline = true;
    throw error;
  }
  const type = response.headers.get("content-type") || "";
  const text = await response.text();
  if (!type.includes("json")) {
    const error = new Error("offline");
    error.offline = true;
    throw error;
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    const error = new Error("offline");
    error.offline = true;
    throw error;
  }
  return { response, body };
}

function adoptRegistryIfPresent(body) {
  if (body && body.registry && Array.isArray(body.registry.entries)) {
    registry = body.registry;
    indexEntries();
    if (registry.updated) syncStamp = registry.updated;
    return true;
  }
  return false;
}

function remoteSaveError(error) {
  if (error && error.offline) {
    return "线上登记 API 暂时连不上。正式站走 Netlify（moortneli4-id-api.netlify.app），本机可跑 server.js。";
  }
  return error && error.message ? error.message : "没保存上。";
}

let syncStamp = "";

async function saveZoneBlocks(blocks, fail) {
  const reserves = reservesFromBlocks(blocks);
  let response;
  let body;
  try {
    const local = await postJson("/api/ids/reserves", { reserves });
    response = local.response;
    body = local.body;
  } catch (error) {
    if (fail) fail.textContent = remoteSaveError(error);
    return;
  }
  if (!response.ok) {
    if (fail) fail.textContent = body.error || "编辑失败";
    return;
  }
  if (!adoptRegistryIfPresent(body)) registry.reserves = body.reserves;
  zoneLock = null;
  renderZones();
}

function applyScreen() {
  document.getElementById("page-list").hidden = screen !== "list";
  document.getElementById("page-import").hidden = screen !== "import";
  document.getElementById("page-zones").hidden = screen !== "zones";
  document.querySelectorAll(".pages button").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.page === screen);
    button.setAttribute("aria-pressed",String(button.dataset.page===screen));
  });
}

function inSpans(id) {
  return spans.some(([start, end]) => id >= start && id <= end);
}

function matchesQuery(row, query) {
  const blob = [row.id, row.tag, row.status, row.title, row.charter, row.chart, row.convert, row.note]
    .join(" ")
    .toLowerCase();
  return blob.includes(query);
}

function isVacant(row) {
  return !row.status || row.status === "空置";
}

function visibleRows() {
  const query = q.value.trim().toLowerCase();
  let rows;
  if (query) rows = registry.entries.filter((row) => matchesQuery(row, query));
  else if (mode === "range") {
    const from = Number(document.getElementById("from").value);
    const to = Number(document.getElementById("to").value);
    rows = registry.entries.filter((row) => row.id >= from && row.id <= to);
  } else if (mode === "spans") rows = registry.entries.filter((row) => inSpans(row.id));
  else if (mode === "status") {
    if (statusFilter === "自制") rows = registry.entries.filter((row) => isCustomStatus(row.status));
    else if (statusFilter === "空置") rows = registry.entries.filter((row) => isVacant(row));
    else rows = registry.entries.filter((row) => row.status === statusFilter);
    return rows;
  } else rows = registry.entries;
  if (!showEmpty) rows = rows.filter((row) => !isVacant(row));
  if (!showOfficial && statusFilter !== "官谱") rows = rows.filter((row) => row.status !== "官谱");
  return rows;
}

function viewText(total) {
  const query = q.value.trim();
  if (query) return `搜「${query}」${total} 条`;
  if (mode === "range") return `${document.getElementById("from").value}–${document.getElementById("to").value}，${total} 条`;
  if (mode === "spans") return `${spanLabel} 这段，${total} 条`;
  if (mode === "status") return `${statusFilter}，${total} 条`;
  if (showEmpty && showOfficial) return `含空置和官谱，${total} 条`;
  if (showEmpty) return `含空置，不含官谱，${total} 条`;
  if (showOfficial) return `已占用，${total} 条`;
  return `已占用，不含官谱，${total} 条`;
}

function blockKind(row) {
  if (row.status === "官谱") return "官谱";
  if (row.status === "WE" && !row.title && !row.charter) return "WE";
  if (isVacant(row)) return "空置";
  return "";
}

function collapseBlocks(rows) {
  const out = [];
  let run = null;
  const flush = () => {
    if (!run) return;
    out.push(run);
    run = null;
  };
  for (const row of rows) {
    const kind = blockKind(row);
    if (kind && run && run.kind === kind && row.id === run.end + 1) {
      run.end = row.id;
      run.count += 1;
      continue;
    }
    flush();
    if (kind) run = { block: true, kind, start: row.id, end: row.id, count: 1 };
    else out.push(row);
  }
  flush();
  return out;
}

function renderTable() {
  const songs = visibleRows();
  const list = collapseBlocks(songs);
  rowsEl.innerHTML = list.map((row) => {
    if (row.block) {
      const label = row.start === row.end ? String(row.start) : `${row.start}–${row.end}`;
      const pill = row.kind === "空置" ? "empty" : row.kind === "WE" ? "we" : "off";
      const extra = row.kind === "空置" ? " vacant" : row.kind === "WE" ? " we" : "";
      return `<tr class="block${extra}">
        <td class="num">${label}</td>
        <td><span class="pill ${pill}">${row.kind}</span></td>
        <td></td><td></td><td></td><td></td>
        <td>${row.count} ${row.kind === "空置" ? "个" : "首"}</td>
      </tr>`;
    }
    return `<tr tabindex="0" data-id="${row.id}">
      <td class="num">${row.id}</td>
      <td><span class="pill ${tone(row.status)}">${esc(row.status || "空置")}</span></td>
      <td>${esc(row.title || "")}</td>
      <td>${esc(row.charter || "")}</td>
      <td>${esc(row.chart || "")}</td>
      <td>${esc(row.convert || "")}</td>
      <td>${esc(row.note || "")}</td>
    </tr>`;
  }).join("");
  tableEmpty.hidden = list.length > 0;
  viewLabel.textContent = viewText(songs.length);
  const tally = counts();
  document.getElementById("show-empty-label").textContent = `显示空置 ${tally.empty}`;
  document.getElementById("show-official-label").textContent = `显示官谱 ${tally.official}`;
}

function render() {
  renderStats();
  applyScreen();
  if (screen === "list") renderTable();
  if (screen === "zones" && zoneLock == null) renderZones();
}

function setField(id, value) {
  document.getElementById(id).value = value || "";
}

function ensureOption(select, value) {
  if (!value) return;
  if ([...select.options].some((option) => option.value === value)) return;
  select.add(new Option(value, value));
}

function splitCustomStatus(status) {
  const text = String(status || "").trim();
  if (text.startsWith("自制") && text !== "自制WE") {
    const colors = text.slice(2).split("/").map((part) => part.trim()).filter((part) => DIFF_ORDER.includes(part));
    return { base: "自制", colors };
  }
  return { base: text, colors: [] };
}

function diffPickEls() {
  return [...document.querySelectorAll('#diff-pick input[name="fdiff"]')];
}

function syncDiffPick() {
  const pick = document.getElementById("diff-pick");
  const isCustom = document.getElementById("f-status").value === "自制";
  pick.hidden = !isCustom;
  const picked = diffPickEls().filter((box) => box.checked).map((box) => box.value);
  const colors = DIFF_ORDER.filter((color) => picked.includes(color));
  document.getElementById("diff-preview").textContent = !isCustom ? "" : colors.length ? `→ 自制${colors.join("/")}` : "至少选一个难度";
  return colors;
}

function fillForm(row) {
  const parsed = splitCustomStatus(row && row.status);
  setField("f-id", row ? row.id : "");
  ensureOption(document.getElementById("f-status"), parsed.base);
  ensureOption(document.getElementById("f-chart"), row && row.chart);
  ensureOption(document.getElementById("f-convert"), row && row.convert);
  setField("f-status", parsed.base);
  for (const box of diffPickEls()) box.checked = parsed.colors.includes(box.value);
  syncDiffPick();
  setField("f-title", row ? row.title : "");
  setField("f-charter", row ? row.charter : "");
  setField("f-chart", row ? row.chart : "");
  setField("f-convert", row ? row.convert : "");
  setField("f-note", row ? row.note : "");
  formMsg.textContent = row ? `正在改 ${row.id}` : "";
  saveConflict.hidden = true;
  pendingManual = null;
}

function readForm() {
  const base = document.getElementById("f-status").value.trim();
  const colors = syncDiffPick();
  return {
    id: Number(document.getElementById("f-id").value),
    status: base === "自制" ? "自制" + colors.join("/") : base,
    title: document.getElementById("f-title").value.trim(),
    charter: document.getElementById("f-charter").value.trim(),
    chart: document.getElementById("f-chart").value.trim(),
    convert: document.getElementById("f-convert").value.trim(),
    note: document.getElementById("f-note").value.trim(),
  };
}

function detail(row) {
  return [
    ["曲名", row.title],
    ["谱师", row.charter],
    ["占用", row.status],
    ["作谱", row.chart],
    ["转谱", row.convert],
    ["说明", row.note],
  ].filter(([, value]) => value).map(([label, value]) => `${label} ${esc(value)}`).join("<br>");
}

async function saveEntry(entry, overwrite) {
  let response;
  let body;
  try {
    const local = await postJson("/api/ids", { entry, overwrite });
    response = local.response;
    body = local.body;
  } catch (error) {
    formMsg.textContent = remoteSaveError(error);
    return;
  }
  if (response.status === 409) {
    pendingManual = entry;
    saveConflict.hidden = false;
    saveConflict.innerHTML = `<header>这个 ID 已经有人写过</header>
      <div class="vs"><div><b>原来</b><p>${detail(body.conflict.existing)}</p></div><div><b>你刚填的</b><p>${detail(body.conflict.incoming)}</p></div></div>
      <div class="row-actions"><button type="button" id="overwrite-save">仍然写入</button></div>`;
    document.getElementById("overwrite-save").addEventListener("click", () => saveEntry(pendingManual, true));
    formMsg.textContent = "先看一眼两边，再决定要不要盖掉。";
    return;
  }
  if (!response.ok) {
    formMsg.textContent = body.error || "没写上";
    return;
  }
  if (!adoptRegistryIfPresent(body)) {
    const index = registry.entries.findIndex((row) => row.id === body.entry.id);
    if (index >= 0) registry.entries[index] = body.entry;
    else {
      registry.entries.push(body.entry);
      registry.entries.sort((a, b) => a.id - b.id);
    }
    indexEntries();
  }
  saveConflict.hidden = true;
  pendingManual = null;
  formMsg.textContent = `已写入 ${body.entry.id}`;
  render();
}

function formatLevel(level, decimal) {
  const whole = Number(level);
  const fraction = Number(decimal);
  if (!Number.isFinite(whole)) return "";
  if (!Number.isFinite(fraction) || fraction <= 0) return String(whole);
  const tenth = fraction >= 10 ? Math.round(fraction / 10) : fraction;
  return `${whole}.${tenth}`;
}

function childText(parent, selector) {
  return parent.querySelector(selector)?.textContent?.trim() || "";
}

function parseMusicXml(xml, file) {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  if (doc.querySelector("parsererror")) return null;
  const id = Number(childText(doc, "MusicData > name > id"));
  if (!Number.isInteger(id) || id <= 0) return null;
  const title = childText(doc, "MusicData > name > str");
  const artist = childText(doc, "MusicData > artistName > str");
  const charts = [...doc.querySelectorAll("fumens > MusicFumenData")]
    .map((node) => ({
      typeId: Number(childText(node, "type > id")),
      diff: childText(node, "type > str"),
      enabled: childText(node, "enable") === "true",
      level: formatLevel(childText(node, "level"), childText(node, "levelDecimal")),
      designer: childText(node, "notesDesigner"),
      file: childText(node, "file > path"),
    }))
    .filter((chart) => chart.enabled);
  charts.sort((a, b) => b.typeId - a.typeId);
  const designer = [...new Set([...charts].sort((a, b) => a.typeId - b.typeId).map((item) => item.designer).filter(Boolean))].join(" / ");
  // 五个常规难度（0 绿 / 1 黄 / 2 红 / 3 紫 / 4 黑）共用一个 ID；5 是独立 ID 的 WE。
  // 不再只取最高难度，而是把所有 enable=true 的常规难度并成「自制紫/黑」这样的组合标。
  const status = ChuniDiff.statusFromTypes(charts.map((item) => item.typeId));
  const levelBits = [...charts]
    .sort((a, b) => a.typeId - b.typeId)
    .map((item) => item.level && Number(item.level) > 0 ? `${item.level} ${item.diff || ""}`.trim() : item.diff)
    .filter(Boolean);
  return {
    id,
    title,
    charter: designer,
    status,
    chart: "已完成",
    convert: "已完成",
    note: [...levelBits, artist].filter(Boolean).join(" / "),
    levelBits,
    artist,
    file,
    origin: "xml",
    chartFiles: charts.map((item) => item.file).filter(Boolean),
  };
}

function parseCueXml(xml, file) {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  if (doc.querySelector("parsererror")) return null;
  const id = Number(childText(doc, "name > id") || childText(doc, "id"));
  if (!Number.isInteger(id) || id <= 0) return null;
  return { id, note: "仅有 CueFile", file, cueOnly: true };
}

function fieldsDiffer(left, right) {
  return ["status", "title", "charter", "note"].some((key) => left[key] && right[key] && left[key] !== right[key]);
}

function composeNote(levelBits, artist) {
  return [...new Set((levelBits || []).filter(Boolean)), artist].filter(Boolean).join(" / ");
}

function sameCustomSong(left, right) {
  return isCustomStatus(left.status) && isCustomStatus(right.status) &&
    (!left.title || !right.title || left.title === right.title);
}

function mergeCustomRecords(left, right) {
  const row = {
    ...left,
    status: ChuniDiff.mergeStatus(left.status, right.status),
    title: left.title || right.title,
    charter: [...new Set([left.charter, right.charter].filter(Boolean))].join(" / "),
    chart: left.chart || right.chart,
    convert: left.convert === "已完成" || right.convert === "已完成" ? "已完成" : (left.convert || right.convert),
    levelBits: [...new Set([...(left.levelBits || []), ...(right.levelBits || [])])],
    artist: left.artist || right.artist || "",
    file: [...new Set([left.file, right.file].filter(Boolean))].join(" + "),
  };
  row.note = composeNote(row.levelBits, row.artist) || left.note || right.note;
  return row;
}

function combineWithXml(xml, other) {
  const row = {
    ...xml,
    chart: "已完成",
    convert: "已完成",
    file: [other.file, xml.file].filter(Boolean).join(" + "),
  };
  if (!row.charter && other.charter) row.charter = other.charter;
  if (!row.title && other.title) row.title = other.title;
  if (!row.status && other.status) row.status = other.status;
  else if (isCustomStatus(row.status) && isCustomStatus(other.status)) row.status = ChuniDiff.mergeStatus(row.status, other.status);
  if (!row.note && other.note) row.note = other.note;
  if (Array.isArray(xml.levelBits) || Array.isArray(other.levelBits)) {
    row.levelBits = [...new Set([...(xml.levelBits || []), ...(other.levelBits || [])])];
    row.artist = xml.artist || other.artist || "";
    row.note = composeNote(row.levelBits, row.artist);
  }
  delete row.origin;
  delete row.chartFiles;
  return row;
}

function mergeLocal(left, right) {
  const row = { ...left };
  if (right.cueOnly) {
    delete row.cueOnly;
    return row;
  }
  for (const key of ["status", "title", "charter", "chart", "convert", "note", "file"]) {
    if (right[key]) row[key] = right[key];
  }
  delete row.cueOnly;
  return row;
}

function foldRecords(records) {
  const map = new Map();
  const local = [];
  const blocked = new Set();
  for (const record of records) {
    if (!record || !record.id || blocked.has(record.id)) continue;
    const prev = map.get(record.id);
    if (!prev) {
      map.set(record.id, record);
      continue;
    }
    const musicSide = prev.cueOnly && !record.cueOnly ? record : prev;
    const otherSide = musicSide === record ? prev : record;
    if (!musicSide.cueOnly && !otherSide.cueOnly) {
      const xml = musicSide.origin === "xml" ? musicSide : otherSide.origin === "xml" ? otherSide : null;
      if (xml) {
        const other = xml === musicSide ? otherSide : musicSide;
        map.set(record.id, combineWithXml(xml, other));
        continue;
      }
      if (sameCustomSong(musicSide, otherSide)) {
        map.set(record.id, mergeCustomRecords(musicSide, otherSide));
        continue;
      }
      if (fieldsDiffer(musicSide, otherSide)) {
        local.push({
          id: record.id,
          local: true,
          file: `${prev.file} 和 ${record.file}`,
          existing: prev,
          incoming: record,
        });
        map.delete(record.id);
        blocked.add(record.id);
        continue;
      }
    }
    map.set(record.id, mergeLocal(musicSide, otherSide));
  }
  for (const entry of map.values()) {
    delete entry.origin;
    delete entry.chartFiles;
    delete entry.cueOnly;
    delete entry.levelBits;
    delete entry.artist;
  }
  return { entries: [...map.values()], local };
}

function siblingChart(xmlRel, chartFile) {
  const rel = String(xmlRel || "").replace(/\\/g, "/");
  const dir = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/") + 1) : "";
  return (dir + String(chartFile || "").replace(/\\/g, "/")).toLowerCase();
}

function findChartFile(charts, xmlRel, chartFile) {
  const wanted = siblingChart(xmlRel, chartFile);
  if (charts.has(wanted)) return charts.get(wanted);
  const base = String(chartFile || "").replace(/\\/g, "/").split("/").pop().toLowerCase();
  const dir = wanted.slice(0, wanted.length - base.length);
  for (const [path, file] of charts) {
    if (path.startsWith(dir) && path.endsWith(base)) return file;
  }
  return null;
}

async function readCreator(file) {
  const head = await file.slice(0, 4096).text();
  const match = head.match(/CREATOR\t([^\r\n\t]*)/);
  const name = match ? match[1].trim() : "";
  if (!name || name.includes("\uFFFD")) return "";
  return name;
}

async function fillCharters(records, charts) {
  for (const record of records) {
    if (!record || record.origin !== "xml" || record.charter || !record.chartFiles) continue;
    for (const chartFile of record.chartFiles) {
      const file = findChartFile(charts, record.file, chartFile);
      if (!file) continue;
      const name = await readCreator(file);
      if (!name) continue;
      record.charter = name;
      break;
    }
  }
}

async function readFolder(files) {
  const list = [...files];
  const charts = new Map();
  for (const file of list) {
    const rel = (file.webkitRelativePath || file.name).replace(/\\/g, "/");
    if (rel.toLowerCase().endsWith(".c2s")) charts.set(rel.toLowerCase(), file);
  }
  const picked = list.filter((file) => {
    const name = (file.webkitRelativePath || file.name).toLowerCase();
    return name.endsWith(".mgxc") || name.endsWith("music.xml") || name.endsWith("cuefile.xml");
  }).slice(0, 2000);
  importMsg.textContent = picked.length
    ? `找到 ${picked.length} 个能读的文件，正在读...`
    : "这个文件夹里没有 mgxc、Music.xml 或 CueFile。";
  const records = [];
  for (const file of picked) {
    const rel = file.webkitRelativePath || file.name;
    const lower = rel.toLowerCase();
    try {
      if (lower.endsWith(".mgxc")) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        records.push(parseMgxcBytes(bytes, rel));
      } else if (lower.endsWith("music.xml")) {
        records.push(parseMusicXml(await file.text(), rel));
      } else {
        records.push(parseCueXml(await file.text(), rel));
      }
    } catch (error) {
      records.push(null);
    }
  }
  await fillCharters(records, charts);
  const folded = foldRecords(records.filter(Boolean));
  blockedImport = [];
  pendingImport = [];
  for (const row of folded.entries.sort((a, b) => a.id - b.id)) {
    const existing = byId.get(row.id);
    const official = (item) => item && (item.status === "官谱" || item.status === "WE");
    if (official(existing) && !official(row) && !row.cueOnly) blockedImport.push({ id: row.id, file: row.file, existing, incoming: row });
    else pendingImport.push(row);
  }
  folderClashes = folded.local;
  const blockedNote = blockedImport.length
    ? `已拒绝 ${blockedImport.length} 条与官谱占用冲突的 ID：${blockedImport.map((item) => item.id).join("、")}。`
    : "";
  importMsg.textContent = pendingImport.length
    ? `读到 ${pendingImport.length} 条。${blockedNote}先看列表，不需要的删掉，再确认导入。`
    : blockedImport.length
      ? `没有能导入的条目。${blockedNote}`
      : "没有能写入的条目。";
  shownClashes = folderClashes.slice();
  renderPreview();
  renderClashes();
}

function fileLabel(path) {
  const text = String(path || "");
  const parts = text.split(/[\\/]/);
  return parts[parts.length - 1] || text;
}

function renderPreview() {
  importGo.disabled = pendingImport.length === 0;
  importGo.textContent = pendingImport.length ? `确认导入这 ${pendingImport.length} 条` : "确认导入";
  if (!pendingImport.length) {
    importList.innerHTML = "";
    return;
  }
  importList.innerHTML = `<table>
    <thead><tr><th>ID</th><th>曲名</th><th>谱师</th><th>占用</th><th>作谱</th><th>转谱</th><th>说明</th><th>文件</th><th></th></tr></thead>
    <tbody>${pendingImport.map((row, index) => `<tr>
      <td class="num">${row.id}</td>
      <td>${esc(row.title || "")}</td>
      <td>${esc(row.charter || "")}</td>
      <td>${esc(row.status || "")}</td>
      <td>${esc(row.chart || "")}</td>
      <td>${esc(row.convert || "")}</td>
      <td>${esc(row.note || "")}</td>
      <td>${esc(fileLabel(row.file))}</td>
      <td><button type="button" class="drop" data-drop="${index}">删掉</button></td>
    </tr>`).join("")}</tbody>
  </table>`;
}

function blockedClashHtml() {
  return blockedImport.map((clash) => `<article class="clash blocked">
    <header>${clash.id} · ${esc(clash.file || "")} · <em>官谱占用冲突，已拒绝这个 ID 的导入</em></header>
    <div class="vs">
      <div><b>已登记（官方占用）</b><p>${detail(clash.existing)}</p></div>
      <div><b>这次的谱面（不会导入）</b><p>${detail(clash.incoming)}</p></div>
    </div>
  </article>`).join("");
}

function renderClashes() {
  conflictsEl.innerHTML = blockedClashHtml() + shownClashes.map((clash, index) => `<article class="clash">
    <header>${clash.id} · ${esc(clash.file || "")}</header>
    <div class="vs">
      <div><b>${clash.local ? "前一份" : "已经登记"}</b><p>${detail(clash.existing)}</p></div>
      <div><b>${clash.local ? "后一份" : "这份文件"}</b><p>${detail(clash.incoming)}</p></div>
    </div>
    <div class="row-actions">
      ${clash.local ? `<button type="button" data-take="existing" data-i="${index}">用前一份</button>` : ""}
      <button type="button" data-take="incoming" data-i="${index}">${clash.local ? "用后一份" : "用这份覆盖"}</button>
      <button type="button" data-take="drop" data-i="${index}">先留着</button>
    </div>
  </article>`).join("");
}

async function postImport(entries, overwriteIds) {
  try {
    const local = await postJson("/api/ids/import", { entries, overwriteIds });
    if (!local.response.ok) throw new Error(local.body.error || "导入失败");
    adoptRegistryIfPresent(local.body);
    return local.body;
  } catch (error) {
    if (!error.offline && !(error instanceof TypeError)) throw error;
    throw new Error(remoteSaveError(error));
  }
}

async function reload(options) {
  const soft = options && options.soft;
  // 本地预览验收：首次载入（含每次刷新）带 ?pull=1，让本地 server 重拉线上 API 最新状态。
  // 线上域名不带这个参数，照旧直接读真实登记 API。
  const localPreview = location.hostname === "127.0.0.1" || location.hostname === "localhost";
  const pull = !!(options && options.pull) && localPreview;
  let payload = null;
  try {
    const response = await fetch(apiUrl("/api/ids") + (pull ? "?pull=1" : ""), { cache: "no-store" });
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("json")) payload = await response.json();
  } catch {}
  if (!payload) {
    try {
      const response = await fetch(`${REGISTRY_RAW}?t=${Date.now()}`, { cache: "no-store" });
      if (response.ok) payload = await response.json();
    } catch {}
  }
  if (!payload) {
    const response = await fetch("/data/id-registry.json", { cache: "no-store" });
    if (!response.ok) throw new Error("没打开。");
    payload = await response.json();
  }
  registry = payload;
  syncStamp = registry.updated || syncStamp;
  indexEntries();
  if (!soft) render();
  else render();
}

async function runImport() {
  importGo.disabled = true;
  importMsg.textContent = "正在写入...";
  try {
    const overwriteIds = pendingImport.map((row) => row.id);
    const result = await postImport(pendingImport, overwriteIds);
    if (!result.conflicts || !result.conflicts.length) await reload({ soft: true });
    for (const item of result.blocked || []) {
      if (!blockedImport.some((blocked) => blocked.id === item.id)) blockedImport.push(item);
    }
    shownClashes = folderClashes.concat(result.conflicts || []);
    folderClashes = [];
    pendingImport = [];
    importMsg.textContent = `新写入 ${result.applied} 条，本来就一样的 ${result.same} 条，对不上 ${shownClashes.length} 条。${blockedImport.length ? `已拒绝 ${blockedImport.length} 条与官谱占用冲突。` : ""}`;
    renderPreview();
    renderClashes();
  } catch (error) {
    importMsg.textContent = error.message;
    importGo.disabled = pendingImport.length === 0;
  }
}

async function takeClash(index, side) {
  const clash = shownClashes[index];
  if (!clash) return;
  if (side === "drop") {
    shownClashes.splice(index, 1);
    renderClashes();
    return;
  }
  const chosen = side === "existing" ? clash.existing : clash.incoming;
  const result = await postImport([{ ...chosen, file: clash.file }], [clash.id]);
  if (!result.conflicts || !result.conflicts.length) await reload({ soft: true });
  const leftover = result.conflicts || [];
  shownClashes.splice(index, 1, ...leftover);
  importMsg.textContent = leftover.length ? "这份还是没盖上。" : `已按你的选择写入 ${clash.id}`;
  renderClashes();
}

document.querySelector(".find").addEventListener("submit", (event) => event.preventDefault());
q.addEventListener("input", () => {
  window.scrollTo(0,0);
  screen = "list";
  zoneLock = null;
  render();
});
statsEl.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  screen = "list";
  zoneLock = null;
  mode = button.dataset.mode;
  statusFilter = button.dataset.filter || "";
  spans = [];
  spanLabel = "";
  q.value = "";
  render();
});
document.querySelector(".pages").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  screen = button.dataset.page;
  zoneLock = null;
  render();
});
document.getElementById("range-go").addEventListener("click", () => {
  const fromText = document.getElementById("from").value.trim();
  const toText = document.getElementById("to").value.trim();
  if (!/^\d+$/.test(fromText) || !/^\d+$/.test(toText)) {
    viewLabel.textContent = "起点和终点都要是数字。";
    return;
  }
  const from = Number(fromText);
  const to = Number(toText);
  if (from > to) {
    document.getElementById("from").value = String(to);
    document.getElementById("to").value = String(from);
  }
  mode = "range";
  statusFilter = "";
  spans = [];
  q.value = "";
  render();
});
document.getElementById("show-empty").addEventListener("change", (event) => {
  showEmpty = event.target.checked;
  renderTable();
});
document.getElementById("show-official").addEventListener("change", (event) => {
  showOfficial = event.target.checked;
  renderTable();
});
rowsEl.addEventListener("click", (event) => {
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  screen = "import";
  zoneLock = null;
  fillForm(byId.get(Number(row.dataset.id)));
  render();
  window.scrollTo(0,0);
});
document.getElementById("f-id").addEventListener("invalid", (event) => {
  event.preventDefault();
  formMsg.textContent = "ID 不能空着。";
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const entry = readForm();
  if (!Number.isInteger(entry.id) || entry.id <= 0) {
    formMsg.textContent = "ID 不能空着。";
    return;
  }
  if (entry.status === "自制") {
    formMsg.textContent = "自制要选至少一个难度（绿 / 黄 / 红 / 紫 / 黑）。";
    return;
  }
  saveEntry(entry, false);
});
document.getElementById("f-status").addEventListener("change", syncDiffPick);
document.getElementById("diff-pick").addEventListener("change", syncDiffPick);
document.getElementById("form-clear").addEventListener("click", () => fillForm(null));
folderInput.addEventListener("change", () => {
  if (folderInput.files.length) readFolder(folderInput.files);
});
importGo.addEventListener("click", runImport);
importList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-drop]");
  if (!button) return;
  pendingImport.splice(Number(button.dataset.drop), 1);
  importMsg.textContent = pendingImport.length
    ? `还剩 ${pendingImport.length} 条。确认后才写入。`
    : "列表空了，没有要写入的。";
  renderPreview();
});
conflictsEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-take]");
  if (!button) return;
  takeClash(Number(button.dataset.i), button.dataset.take);
});
zonesEl.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || !button.dataset.act || button.dataset.act === "cancel") {
    if (button && button.dataset.act === "cancel") {
      zoneLock = null;
      renderZones();
    }
    return;
  }
  if (button.dataset.act === "edit") {
    zoneLock = `edit:${button.dataset.i}`;
    renderZones();
  } else if (button.dataset.act === "add") {
    zoneLock = `add:${button.dataset.after}`;
    renderZones();
  } else if (button.dataset.act === "delete") {
    const index = Number(button.dataset.i);
    saveZoneBlocks(zoneBlocksCache.filter((_, item) => item !== index), null);
  }
});
zonesEl.addEventListener("submit", (event) => {
  const zoneFormEl = event.target;
  if (!(zoneFormEl instanceof HTMLFormElement)) return;
  event.preventDefault();
  const read = zoneFields(zoneFormEl);
  const fail = zoneFormEl.querySelector(".zone-fail");
  if (read.error) {
    fail.textContent = read.error;
    return;
  }
  const next = zoneBlocksCache.map((block) => ({ ...block }));
  const block = { charter: read.charter, start: read.start, end: read.end, note: read.note };
  let selfIndex;
  if (zoneFormEl.classList.contains("gap-form")) {
    next.push(block);
    selfIndex = next.length - 1;
  } else {
    selfIndex = Number(String(zoneLock).slice("edit:".length));
    if (!Number.isInteger(selfIndex) || selfIndex < 0 || selfIndex >= next.length) return;
    next[selfIndex] = block;
  }
  const message = overlapText(next, selfIndex);
  if (message) {
    fail.textContent = message;
    return;
  }
  saveZoneBlocks(next, fail);
});

function startRegistrySync() {
  syncStamp = registry && registry.updated ? registry.updated : "";
  window.setInterval(async () => {
    if (document.visibilityState === "hidden") return;
    if (zoneLock || pendingImport.length || pendingManual) return;
    try {
      const response = await fetch(apiUrl("/api/ids"), { cache: "no-store" });
      const type = response.headers.get("content-type") || "";
      if (!response.ok || !type.includes("json")) return;
      const next = await response.json();
      if (!next.updated || next.updated === syncStamp) return;
      syncStamp = next.updated;
      registry = next;
      indexEntries();
      render();
    } catch {}
  }, 20000);
}

reload({ pull: true }).then(() => {
  boot.hidden = true;
  app.hidden = false;
  startRegistrySync();
}).catch(() => {
  boot.textContent = "没打开。";
});
