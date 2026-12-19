const DIFFS = ["BASIC", "ADVANCED", "EXPERT", "MASTER", "ULTIMA"];
const TRUST = { high: 100, mid: 50, low: 25 };
const STORE = "chunithm-score-sheets-v1";
const PIC_DB = "chunithm-score-pictures-v1";
const BLANK_NAME = "新建分数列表";
const SCAN_PREFIX = "识图分数列表";
const HAND_PREFIX = "手打分数列表";
const MERGE_PREFIX = "合并分数列表";
const JACKET_SOURCES = [
  (id) => "https://assets2.lxns.net/chunithm/jacket/" + id + ".png?imageMogr2/thumbnail/64x64/format/webp/quality/30",
  (id) => "https://chunithm.beerpsi.cc/assets/jackets/" + id + ".png",
  (id) => [11451,11452,11453,9588,9589,9600,9603,9604,9605,9606,9617,9636,9641,9642,9876,9966,9971,9978].includes(Number(id)) ? "../chart/jackets/" + id + ".jpg" : "",
];

const drop = document.getElementById("drop");
const fileInput = document.getElementById("file");
const boot = document.getElementById("boot");
const errorBox = document.getElementById("error");
const result = document.getElementById("result");
const kindEl = document.getElementById("kind");
const computedEl = document.getElementById("computed");
const imageRatingEl = document.getElementById("image-rating");
const listEl = document.getElementById("list");
const emptyListEl = document.getElementById("empty-list");
const sheetsEl = document.getElementById("sheets");
const view = document.getElementById("view");
const stage = document.getElementById("stage");
const stageZoomBtn = document.getElementById("stage-zoom");
const ocrStatEl = document.getElementById("ocr-stat");
const zoomEl = document.getElementById("zoom");
const zoomView = document.getElementById("zoom-view");
const zoomClose = document.getElementById("zoom-close");
const boxesBtn = document.getElementById("boxes");
const exportBtn = document.getElementById("export");
const exportCsvBtn = document.getElementById("export-csv");
const exportSheetBtn = document.getElementById("export-sheet");
const addScoreBtn = document.getElementById("add-score");
const sortNowBtn = document.getElementById("sort-now");
const mergeBtn = document.getElementById("merge-sheets");
const undoBtn = document.getElementById("undo");
const filtersEl = document.getElementById("filters");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modal-title");
const modalNote = document.getElementById("modal-note");
const modalBody = document.getElementById("modal-body");
const modalActions = document.getElementById("modal-actions");

let catalog = [];
let prepared = [];
let digits = null;
let goldDigits = null;
let deepDigits = null;
let sheets = [];
let currentId = "";
let selected = 0;
let showBoxes = true;
let past = [];
let pictures = new Map();
let rememberedField = "";
let renamingId = "";
let renameFocus = false;
let fillFilter = "all";
let trustFilter = "all";
let mergeConflicts = [];
let mergeKept = [];
let mergeConflictAt = 0;

function uid() {
  return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function current() {
  return sheets.find((sheet) => sheet.id === currentId) || sheets[0];
}

function rows() {
  return current().rows;
}

function picture() {
  return pictures.get(currentId) || null;
}

function emptySheet(name) {
  const title = name || BLANK_NAME;
  return {
    id: uid(),
    name: title,
    autoName: title === BLANK_NAME,
    kind: "",
    layout: "",
    imageRating: "",
    ocr: null,
    rows: [],
  };
}

function cloneRows(list) {
  return list.map((row) => ({
    ...row,
    box: row.box ? { ...row.box } : { x: 0, y: 0, w: 64, h: 64 },
    titleBox: row.titleBox ? { ...row.titleBox } : null,
    scoreBox: row.scoreBox ? { ...row.scoreBox } : null,
    picks: (row.picks || []).slice(),
  }));
}

function snapshot() {
  return {
    currentId,
    selected,
    imageRating: imageRatingEl.value,
    sheets: sheets.map((sheet) => ({
      id: sheet.id,
      name: sheet.name,
      autoName: sheet.autoName,
      kind: sheet.kind,
      layout: sheet.layout,
      imageRating: sheet.imageRating,
      ocr: sheet.ocr ? { ...sheet.ocr } : null,
      rows: cloneRows(sheet.rows),
    })),
    pictures: new Map(pictures),
  };
}

function restore(pack) {
  sheets = pack.sheets.map((sheet) => ({
    ...sheet,
    rows: cloneRows(sheet.rows),
  }));
  currentId = pack.currentId;
  selected = pack.selected;
  pictures = new Map(pack.pictures);
  imageRatingEl.value = pack.imageRating || current().imageRating || "";
  pictures.forEach((image, id) => savePicture(id, image));
}

function remember() {
  past.push(snapshot());
  if (past.length > 80) past.shift();
  undoBtn.disabled = false;
}

function persist() {
  const sheet = current();
  if (sheet) sheet.imageRating = imageRatingEl.value;
  try {
    localStorage.setItem(STORE, JSON.stringify({
      currentId,
      sheets: sheets.map((item) => ({
        id: item.id,
        name: item.name,
        autoName: item.autoName,
        kind: item.kind,
        layout: item.layout,
        imageRating: item.imageRating,
        ocr: item.ocr || null,
        rows: item.rows,
      })),
    }));
  } catch (err) {
    /* quota */
  }
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.sheets) || !data.sheets.length) return false;
    sheets = data.sheets.map((item) => ({
      id: item.id || uid(),
      name: item.name || BLANK_NAME,
      autoName: !!item.autoName,
      kind: item.kind || "",
      layout: item.layout || "",
      imageRating: item.imageRating || "",
      ocr: item.ocr || null,
      rows: Array.isArray(item.rows) ? item.rows : [],
    }));
    currentId = sheets.some((sheet) => sheet.id === data.currentId) ? data.currentId : sheets[0].id;
    imageRatingEl.value = current().imageRating || "";
    return true;
  } catch (err) {
    return false;
  }
}

function nextNamed(prefix) {
  const re = new RegExp("^" + prefix + "(\\d+)$");
  let max = 0;
  sheets.forEach((sheet) => {
    const hit = sheet.name.match(re);
    if (hit) max = Math.max(max, Number(hit[1]));
  });
  return prefix + (max + 1);
}

function isBlank(sheet) {
  return !sheet.rows.length;
}

function isFreshBlank(sheet) {
  return isBlank(sheet) && sheet.autoName && sheet.name === BLANK_NAME;
}

function markHandIfBlank() {
  const sheet = current();
  if (!sheet.autoName || sheet.name !== BLANK_NAME) return;
  sheet.name = nextNamed(HAND_PREFIX);
  sheet.autoName = false;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function plainSong(song) {
  if (!song) return null;
  return {
    id: song.id,
    t: song.t,
    a: song.a,
    w: song.w,
    c: song.c || [null, null, null, null, null],
    l: song.l || ["", "", "", "", ""],
  };
}

function songById(id) {
  return catalog.find((song) => song.id === id) || null;
}

function jacketUrl(song, stage) {
  if (!song || song.id == null) return "";
  const make = JACKET_SOURCES[stage || 0];
  return make ? make(song.id) : "";
}

function formatNum(value, digits) {
  if (value == null || Number.isNaN(value)) return "";
  return String(Math.round(value * 10 ** digits) / 10 ** digits);
}

function formatRating(value) {
  if (value == null || Number.isNaN(Number(value))) return "";
  return Number(value).toFixed(2);
}

const extraConstants = new Map();

function knownConstant(song, chart) {
  if (!song || chart < 0) return null;
  const listed = song.c[chart];
  if (listed > 0) return listed;
  const extra = extraConstants.get(String(song.id) + ":" + chart);
  return extra > 0 ? extra : null;
}

function rowConstant(row) {
  if (row.constant != null && row.constant !== "") return Number(row.constant);
  const song = songById(row.songId);
  if (!song || row.chart < 0) return null;
  return knownConstant(song, row.chart);
}

function rowRating(row) {
  return B30Read.chartRating(row.score, rowConstant(row));
}

function shownRating(row) {
  return B30Read.gameRating(rowRating(row));
}

function rowComplete(row) {
  return !!songById(row.songId) && row.score != null && row.chart >= 0 && shownRating(row) != null;
}

function rowHand(row) {
  return !!(row.manual || row.edited);
}

function rowTrust(row) {
  if (rowHand(row)) return 100;
  return TRUST[row.confidence] || 25;
}

function rowChip(row) {
  if (rowHand(row)) return { className: "hand", label: "手打" };
  const trust = rowTrust(row);
  return { className: "t" + trust, label: "可信度 " + trust + "%" };
}

function ocrSnapshot(cells) {
  const n = cells.length;
  if (!n) return null;
  let jackets = 0;
  let scores = 0;
  let rated = 0;
  let trust = 0;
  cells.forEach((cell) => {
    if (cell.song) jackets += 1;
    if (cell.score != null) scores += 1;
    if (B30Read.chartRating(cell.score, cell.usedConstant) != null) rated += 1;
    trust += TRUST[cell.confidence] || 25;
  });
  return { n, jackets, scores, rated, trust: Math.round(trust / n) };
}

function renderOcrStat() {
  if (!ocrStatEl) return;
  const sheet = current();
  const image = picture();
  const ocr = sheet && sheet.ocr;
  if (!image || !ocr || !ocr.n) {
    ocrStatEl.hidden = true;
    ocrStatEl.textContent = "";
    return;
  }
  ocrStatEl.hidden = false;
  ocrStatEl.textContent = `读取 ${ocr.scores}/${ocr.n} · 计算 ${ocr.rated}/${ocr.n} · 综合可信度 ${ocr.trust}%`;
}

function rowVisible(row) {
  if (fillFilter === "full" && !rowComplete(row)) return false;
  if (fillFilter === "gap" && rowComplete(row)) return false;
  if (trustFilter === "all") return true;
  if (trustFilter === "hand") return rowHand(row);
  if (rowHand(row)) return false;
  return String(rowTrust(row)) === trustFilter;
}

function reindex() {
  rows().forEach((row, index) => {
    row.index = index + 1;
  });
}

function ratingCompare(a, b) {
  const ra = shownRating(a);
  const rb = shownRating(b);
  if (ra == null && rb == null) return a.index - b.index;
  if (ra == null) return 1;
  if (rb == null) return -1;
  if (rb !== ra) return rb - ra;
  return a.index - b.index;
}

function sortByRating(list) {
  const blocks = [];
  list.forEach((row) => {
    const key = row.section || "";
    const last = blocks[blocks.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else blocks.push({ key, rows: [row] });
  });
  const next = [];
  blocks.forEach((block) => {
    block.rows.sort(ratingCompare);
    next.push(...block.rows);
  });
  list.splice(0, list.length, ...next);
}

function insertByRating(list, row) {
  const rating = shownRating(row);
  const section = row.section || "";
  let start = -1;
  let end = list.length;
  for (let i = 0; i < list.length; i += 1) {
    if ((list[i].section || "") === section) {
      if (start < 0) start = i;
      end = i + 1;
    } else if (start >= 0) break;
  }
  if (start < 0) {
    list.push(row);
    return list.length - 1;
  }
  if (rating == null) {
    list.splice(end, 0, row);
    return end;
  }
  let at = start;
  while (at < end) {
    const other = shownRating(list[at]);
    if (other == null || rating > other) break;
    at += 1;
  }
  list.splice(at, 0, row);
  return at;
}

function reseatIfFresh(row) {
  if (!row.fresh) return;
  if (shownRating(row) == null) return;
  const list = rows();
  const from = list.indexOf(row);
  if (from < 0) return;
  list.splice(from, 1);
  selected = insertByRating(list, row);
  row.fresh = false;
  reindex();
}

function ensureSections(sheet) {
  if (!sheet || sheet.kind !== "b50") return;
  if (sheet.rows.some((row) => row.section === "b30" || row.section === "n20")) return;
  const scanned = sheet.rows.filter((row) => !row.manual);
  if (scanned.length < 45 || scanned.length > 55) return;
  scanned.forEach((row, index) => {
    row.section = index < 30 ? "b30" : "n20";
  });
}

function orderNote(index) {
  const list = rows();
  const row = list[index];
  if (!row) return "";
  const mine = rowRating(row);
  if (mine == null) return "rating 还算不出";
  const section = row.section || "";
  let prev = null;
  for (let i = index - 1; i >= 0; i -= 1) {
    if ((list[i].section || "") !== section) break;
    const value = rowRating(list[i]);
    if (value != null) {
      prev = value;
      break;
    }
  }
  if (prev == null) return section === "n20" ? "N20 起" : "最上面";
  const diff = mine - prev;
  if (diff > 0.02) return "比前面高 " + formatNum(diff, 2);
  return "顺着 " + formatRating(B30Read.gameRating(mine));
}

function refreshOrderNotes() {
  listEl.querySelectorAll(".order").forEach((note) => {
    const rowEl = note.closest(".row");
    if (!rowEl) return;
    const text = orderNote(Number(rowEl.dataset.index));
    note.textContent = text;
    note.classList.toggle("is-bad", text.startsWith("比前面"));
  });
}

function ambiguous(song, chart) {
  if (!song) return false;
  const top = song.c.filter((value) => value >= 14.5).sort((a, b) => b - a);
  return top.length >= 2 && top[0] - top[1] < 0.5 && song.c[chart] === top[0];
}

function openPicDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(PIC_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains("pics")) req.result.createObjectStore("pics");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function savePicture(id, image) {
  if (!id || !image) return;
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  canvas.getContext("2d").drawImage(image, 0, 0);
  canvas.toBlob((blob) => {
    if (!blob) return;
    openPicDb().then((db) => {
      const tx = db.transaction("pics", "readwrite");
      tx.objectStore("pics").put(blob, id);
    }).catch(() => {});
  }, "image/jpeg", 0.82);
}

function dropPicture(id) {
  pictures.delete(id);
  openPicDb().then((db) => {
    const tx = db.transaction("pics", "readwrite");
    tx.objectStore("pics").delete(id);
  }).catch(() => {});
}

function blobToImage(blob) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(blob);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject();
    };
    image.src = url;
  });
}

async function loadPictures() {
  try {
    const db = await openPicDb();
    await Promise.all(sheets.map((sheet) => new Promise((resolve) => {
      const req = db.transaction("pics", "readonly").objectStore("pics").get(sheet.id);
      req.onsuccess = () => {
        if (!req.result) {
          resolve();
          return;
        }
        blobToImage(req.result).then((image) => {
          pictures.set(sheet.id, image);
          resolve();
        }).catch(resolve);
      };
      req.onerror = () => resolve();
    })));
  } catch (err) {
    /* ignore */
  }
}

function paintCanvas(canvas, image) {
  if (!canvas || !image) return;
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  if (!showBoxes) return;
  rows().forEach((row, index) => {
    if (!row.box || row.manual) return;
    const on = index === selected;
    ctx.lineWidth = on ? 4 : 2;
    ctx.strokeStyle = "#e23d2a";
    ctx.strokeRect(row.box.x, row.box.y, row.box.w, row.box.h);
    if (row.titleBox) {
      ctx.strokeStyle = "#2b2bff";
      ctx.strokeRect(row.titleBox.x, row.titleBox.y, row.titleBox.w, row.titleBox.h);
    }
    if (row.scoreBox) {
      ctx.lineWidth = on ? 2 : 1;
      ctx.strokeStyle = "#46b86a";
      ctx.strokeRect(row.scoreBox.x, row.scoreBox.y, row.scoreBox.w, row.scoreBox.h);
    }
  });
}

function paint() {
  const image = picture();
  stage.hidden = !image;
  if (!image) {
    if (zoomEl) zoomEl.hidden = true;
    return;
  }
  paintCanvas(view, image);
  if (zoomEl && !zoomEl.hidden) paintCanvas(zoomView, image);
}

function canvasHit(canvas, event) {
  const image = picture();
  if (!image || !canvas) return -1;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return -1;
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  return rows().findIndex((row) => row.box && x >= row.box.x && x <= row.box.x + row.box.w && y >= row.box.y && y <= row.box.y + row.box.h);
}

function openZoom() {
  const image = picture();
  if (!image) return;
  zoomEl.hidden = false;
  paintCanvas(zoomView, image);
}

function closeZoom() {
  if (zoomEl) zoomEl.hidden = true;
}

function selectHit(hit) {
  if (hit < 0) return;
  selected = hit;
  render();
  const article = listEl.querySelector(`[data-index="${hit}"]`);
  if (article) article.scrollIntoView({ block: "nearest" });
}

function summary() {
  const list = rows();
  const ratings = list.map(shownRating).filter((value) => value != null);
  const mean = ratings.length ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length : null;
  const player = B30Read.gameRating(mean);
  const full = ratings.length === list.length && list.length > 0;
  const imageRating = imageRatingEl.value === "" ? null : Number(imageRatingEl.value);
  const shown = list.filter(rowVisible).length;
  let text = player != null
    ? `算出 ${ratings.length}/${list.length} 首，均值 ${formatRating(player)}`
    : "还没有能算 rating 的行";
  if ((fillFilter !== "all" || trustFilter !== "all") && list.length) {
    text += `。筛选显示 ${shown}/${list.length} 首`;
  }
  if (full && imageRating != null && !Number.isNaN(imageRating)) {
    const delta = player - imageRating;
    text += `，和表上差 ${delta > 0 ? "+" : ""}${formatRating(delta)}`;
  } else if (list.length && !full) {
    text += "。还有空定数或空分数，补上才能和总 rating 对齐";
  }
  computedEl.textContent = text;
}

function renderSheets() {
  sheetsEl.innerHTML = sheets.map((sheet) => {
    const on = sheet.id === currentId;
    const editing = renamingId === sheet.id;
    return `
    <div class="sheet-tab${on ? " is-on" : ""}" data-sheet="${sheet.id}" role="tab" aria-label="${esc(sheet.name)}" aria-selected="${on}">
      ${editing
        ? `<input data-rename="${sheet.id}" value="${esc(sheet.name)}" aria-label="列表名字">`
        : `<span class="sheet-name">${esc(sheet.name)}</span>`}
      ${sheets.length > 1 ? `<button type="button" class="kill" data-close="${sheet.id}" aria-label="关掉这个列表">×</button>` : ""}
    </div>`;
  }).join("") + `<button type="button" class="sheet-add" id="sheet-add">＋ 新建</button>`;
  if (renameFocus) {
    renameFocus = false;
    const input = sheetsEl.querySelector("[data-rename]");
    if (input) {
      input.focus();
      input.select();
    }
  }
}

function repairKnownChart(row) {
  if (row.manual || row.edited || row.colorChart >= 0) return false;
  const song = songById(row.songId);
  if (!song) return false;
  if (knownConstant(song, row.chart) > 0) return false;
  const next = bestKnownChart(song);
  if (next === row.chart || !(knownConstant(song, next) > 0)) return false;
  row.chart = next;
  row.constant = null;
  return true;
}

function salvageScore(row) {
  if (row.score != null || row.manual) return false;
  const text = String(row.scoreText || "");
  let next = null;
  if (/^\d{7}$/.test(text) && text[0] !== "1") next = Number("1" + text.slice(1));
  else if (/^0\d{5}$/.test(text)) next = Number("1" + text);
  if (next == null || next < 1000000 || next > 1010000) return false;
  row.score = next;
  row.scoreText = String(next);
  return true;
}

function render() {
  const sheet = current();
  ensureSections(sheet);
  let chartFixed = false;
  sheet.rows.forEach((row) => {
    if (repairKnownChart(row)) chartFixed = true;
  });
  if (chartFixed) persist();
  if (sheet.rows.some(salvageScore) && sheet.ocr) {
    const scanned = sheet.rows.filter((row) => !row.manual);
    sheet.ocr.scores = scanned.filter((row) => row.score != null).length;
    sheet.ocr.rated = scanned.filter((row) => shownRating(row) != null).length;
  }
  const list = sheet.rows;
  const kindName = { b30: "B30", b50: "B50", b20: "B20", unknown: "格子数对不上 B30 / B50" }[sheet.kind] || (list.length ? "手打 / 未分清" : "空白列表");
  kindEl.textContent = `${kindName}${sheet.layout ? " · " + sheet.layout : ""}`.trim();
  const visible = list.map((row, index) => ({ row, index })).filter((item) => rowVisible(item.row));
  emptyListEl.hidden = visible.length > 0;
  emptyListEl.textContent = list.length
    ? "没有符合筛选的分数。"
    : "还没有分数。识图，或点「新增分数」手打。";
  listEl.innerHTML = visible.map(({ row, index }) => {
    const song = songById(row.songId);
    const rating = rowRating(row);
    const chip = rowChip(row);
    const conf = chip.className;
    const label = chip.label;
    const diffs = song
      ? song.l.map((level, chart) => ({ level, chart, constant: knownConstant(song, chart) })).filter((item) => item.level || item.constant > 0)
      : [];
    if (row.colorChart >= 0 && !diffs.some((item) => item.chart === row.colorChart)) {
      diffs.push({
        level: "",
        chart: row.colorChart,
        constant: knownConstant(song, row.colorChart),
      });
      diffs.sort((a, b) => a.chart - b.chart);
    }
    const bar = ["绿", "黄", "红", "紫", "深"][row.colorChart];
    return `
      <article class="row${index === selected ? " is-on" : ""}" data-index="${index}">
        <div class="idx">${row.index}</div>
        <img class="thumb" width="64" height="64" data-thumb="${index}" alt="${esc(song ? song.t : "")}" loading="lazy" decoding="async"${song ? ` src="${esc(jacketUrl(song))}" referrerpolicy="no-referrer"` : ""}>
        <div class="body">
          <div class="title-line">
            <label class="find"><input data-search="${index}" value="${esc(song ? song.t : "")}" placeholder="点开选歌，或输入歌名" aria-label="第 ${row.index} 首的歌名" autocomplete="off" spellcheck="false"></label>
            <span class="chip ${conf}">${label}</span>
          </div>
          <div class="diffs">
            ${diffs.map((item) => {
              const head = row.pillLabel && item.chart === row.colorChart ? row.pillLabel : DIFFS[item.chart];
              const num = item.constant > 0 ? formatNum(item.constant, 1) : (item.level || "");
              return `<button type="button" class="diff${item.chart === row.chart ? " is-on" : ""}" data-chart="${index}:${item.chart}">${esc(head)} ${esc(num)}</button>`;
            }).join("")}
          </div>
          <div class="meta">
            <label>分数 <input data-score="${index}" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" value="${row.score ?? ""}"></label>
            <label>定数 <input data-constant="${index}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${row.constant ?? (rowConstant(row) ?? "")}"></label>
            <span class="rating">${row.score == null ? (row.scoreText ? "读到 " + esc(row.scoreText) : "分数没切出来") : (rating == null ? "分数 " + row.score : "算出 " + formatRating(B30Read.gameRating(rating)))}</span>
            ${row.ratingRead != null ? `<span class="rating">图上 rating ${formatRating(row.ratingRead)}</span>` : ""}
            <span class="order${orderNote(index).startsWith("比前面") ? " is-bad" : ""}">${esc(orderNote(index))}</span>
          </div>
          ${row.colorChart >= 0 && (!song || row.colorChart !== B30Read.defaultChart(song)) ? `<p class="hint">${row.pillLabel ? `左下角是${["绿底 BAS", "黄底 ADV", "红底 EXP", "紫底 MAS", "黑底 ULT"][row.colorChart]}` : `歌名条是${bar}色`}，难度定为 ${DIFFS[row.colorChart]}。</p>` : ""}
          ${row.retargeted ? `<p class="hint">按前后 rating 从高到低，换成了更顺的这一首。定数用曲库里这张谱的。</p>` : ""}
          ${row.scoreFixed ? `<p class="hint">这一位的 6 和 8 很像，按前后 rating 从高到低改过来了。</p>` : ""}
          ${ambiguous(song, row.chart) ? `<p class="hint">有两张定数很近的谱，确认一下难度。</p>` : ""}
          ${!song ? `<p class="hint">曲绘没对上，点歌名框选一首。</p>` : ""}
        </div>
        <button type="button" class="kill-row" data-drop="${index}" aria-label="删掉第 ${row.index} 首">×</button>
      </article>`;
  }).join("");
  undoBtn.disabled = past.length === 0;
  summary();
  renderSheets();
  syncFilters();
  paint();
  renderOcrStat();
}

function syncFilters() {
  if (!filtersEl) return;
  filtersEl.querySelectorAll("[data-fill]").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.fill === fillFilter ? "true" : "false");
  });
  filtersEl.querySelectorAll("[data-trust]").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.trust === trustFilter ? "true" : "false");
  });
}

function showScanReport(sheet) {
  const list = (sheet.rows || []).filter((row) => !row.manual);
  const gap = list.filter((row) => !rowComplete(row)).length;
  const low = list.filter((row) => row.confidence === "low").length;
  modalTitle.textContent = "识图完毕";
  modalNote.textContent = `本次共读取 ${list.length} 首。`;
  modalBody.innerHTML = `<p>信息未算齐：<strong>${gap}</strong> 首。歌名、分数、难度或 rating 至少缺一项。</p><p>可信度 25%：<strong>${low}</strong> 首。</p>`;
  modalActions.innerHTML = `<button type="button" class="is-go" data-modal-cancel>确定</button>`;
  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
  modalBody.innerHTML = "";
  modalActions.innerHTML = "";
  mergeConflicts = [];
  mergeKept = [];
  mergeConflictAt = 0;
}

function cloneMerged(item) {
  const row = {
    ...item.row,
    box: { x: 0, y: 0, w: 64, h: 64 },
    titleBox: null,
    scoreBox: null,
    picks: (item.row.picks || []).slice(),
    fresh: false,
  };
  return row;
}

function mergeKey(row) {
  return row.songId + ":" + row.chart;
}

function showMergePick() {
  modalTitle.textContent = "合并分表";
  modalNote.textContent = "勾选要合并的分数列表。只会带上计算成功的行。同一首歌、同一谱面如果分数不同，会再让你一条条选。";
  modalBody.innerHTML = `<div class="modal-pick">${sheets.map((sheet) => {
    const n = sheet.rows.filter(rowComplete).length;
    return `<label><input type="checkbox" value="${esc(sheet.id)}"><span>${esc(sheet.name)}（${n} 首可算）</span></label>`;
  }).join("")}</div>`;
  modalActions.innerHTML = `<button type="button" data-modal-cancel>取消</button><button type="button" class="is-go" data-modal-ok>确认合并</button>`;
  modal.hidden = false;
}

function startMerge(ids) {
  const picked = sheets.filter((sheet) => ids.includes(sheet.id));
  if (!picked.length) {
    modalNote.textContent = "至少勾一张分数列表。";
    return;
  }
  const groups = new Map();
  picked.forEach((sheet) => {
    sheet.rows.filter(rowComplete).forEach((row) => {
      const key = mergeKey(row);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ row, from: sheet.name, trust: rowTrust(row) });
    });
  });
  if (!groups.size) {
    modalNote.textContent = "勾中的表里没有计算成功的行。";
    return;
  }
  const kept = [];
  const conflicts = [];
  groups.forEach((group) => {
    const scores = new Set(group.map((item) => item.row.score));
    if (scores.size === 1) {
      kept.push(cloneMerged(group.slice().sort((a, b) => b.trust - a.trust)[0]));
    } else {
      conflicts.push(group);
    }
  });
  mergeKept = kept;
  mergeConflicts = conflicts;
  mergeConflictAt = 0;
  if (conflicts.length) showMergeConflict();
  else finishMerge();
}

function showMergeConflict() {
  const group = mergeConflicts[mergeConflictAt];
  const row = group[0].row;
  const song = songById(row.songId);
  const title = song ? song.t : "未知曲";
  const chart = DIFFS[row.chart] || "";
  modalTitle.textContent = "同一首歌不同分数";
  modalNote.textContent = `${mergeConflictAt + 1} / ${mergeConflicts.length}　${title}　${chart}。选留哪一条。`;
  modalBody.innerHTML = `<div class="conflict-list">${group.map((item, index) => `
    <button type="button" data-keep="${index}">
      <strong>${esc(item.from)}</strong>
      <small>分数 ${item.row.score} · rating ${formatRating(shownRating(item.row))} · ${esc(rowChip(item.row).label)}</small>
    </button>`).join("")}</div>`;
  modalActions.innerHTML = `<button type="button" data-modal-cancel>取消合并</button>`;
}

function keepConflict(index) {
  const group = mergeConflicts[mergeConflictAt];
  if (!group || !group[index]) return;
  mergeKept.push(cloneMerged(group[index]));
  mergeConflictAt += 1;
  if (mergeConflictAt < mergeConflicts.length) showMergeConflict();
  else finishMerge();
}

function finishMerge() {
  remember();
  const sheet = emptySheet(nextNamed(MERGE_PREFIX));
  sheet.autoName = false;
  sheet.kind = "合并";
  sheet.rows = mergeKept.slice();
  sortByRating(sheet.rows);
  sheet.rows.forEach((row, index) => {
    row.index = index + 1;
  });
  sheets.push(sheet);
  currentId = sheet.id;
  selected = 0;
  imageRatingEl.value = "";
  mergeKept = [];
  mergeConflicts = [];
  mergeConflictAt = 0;
  closeModal();
  persist();
  render();
}

function switchSheet(id) {
  if (!sheets.some((sheet) => sheet.id === id) || id === currentId) return;
  current().imageRating = imageRatingEl.value;
  currentId = id;
  selected = 0;
  renamingId = "";
  renameFocus = false;
  imageRatingEl.value = current().imageRating || "";
  closeMenus();
  persist();
  render();
}

function beginRename(id) {
  renamingId = id;
  renameFocus = true;
  renderSheets();
}

function commitRename(input) {
  if (!input || !renamingId) return;
  const sheet = sheets.find((item) => item.id === renamingId);
  const name = input.value.trim() || BLANK_NAME;
  if (sheet && sheet.name !== name) {
    remember();
    sheet.name = name;
    sheet.autoName = name === BLANK_NAME && isBlank(sheet);
    persist();
  }
  renamingId = "";
  renameFocus = false;
  renderSheets();
}

function closeMenus() {
  listEl.querySelectorAll(".menu").forEach((menu) => menu.remove());
}

function candidateSongs(row) {
  const seen = new Set();
  const songs = [];
  const push = (song) => {
    if (!song || seen.has(song.id)) return;
    seen.add(song.id);
    songs.push(song);
  };
  (row.picks || []).forEach((id) => push(songById(id)));
  push(songById(row.songId));
  return songs;
}

function showsCandidates(row, query) {
  if (!query) return true;
  const folded = query.toLowerCase();
  return candidateSongs(row).some((song) => song.t.trim().toLowerCase() === folded);
}

function songRank(song, query) {
  const q = query.toLowerCase();
  const title = song.t.toLowerCase();
  const artist = String(song.a || "").toLowerCase();
  if (String(song.id) === query) return 0;
  if (title === q) return 1;
  if (title.startsWith(q)) return 2;
  const inTitle = title.indexOf(q);
  if (inTitle >= 0) return 3 + inTitle / 10000;
  const inArtist = artist.indexOf(q);
  if (inArtist >= 0) return 5 + inArtist / 10000;
  return null;
}

function songChoices(row, query) {
  if (showsCandidates(row, query)) return candidateSongs(row);
  return catalog
    .map((song) => ({ song, rank: songRank(song, query) }))
    .filter((item) => item.rank != null)
    .sort((a, b) => a.rank - b.rank || a.song.t.length - b.song.t.length || a.song.t.localeCompare(b.song.t, "ja"))
    .map((item) => item.song);
}

function songMenuLabel(song, chart, twins) {
  const same = twins.filter((other) => other.a === song.a).length > 1;
  const name = song.t + (same ? " #" + song.id : twins.length > 1 && song.a ? " / " + song.a : "");
  const constant = knownConstant(song, chart);
  const level = song.l && chart >= 0 ? song.l[chart] : "";
  const num = constant > 0 ? formatNum(constant, 1) : (level || "");
  return { name, num };
}

function bestKnownChart(song) {
  let pick = B30Read.defaultChart(song);
  let best = pick >= 0 ? (knownConstant(song, pick) || -1) : -1;
  for (let chart = 0; chart < 5; chart += 1) {
    const value = knownConstant(song, chart);
    if (value > best) {
      best = value;
      pick = chart;
    }
  }
  return pick;
}

function boardChart(song) {
  const highest = bestKnownChart(song);
  if (highest !== 4) return highest;
  let pick = -1;
  let best = -1;
  for (let chart = 0; chart < 4; chart += 1) {
    const value = knownConstant(song, chart);
    if (value > best) {
      best = value;
      pick = chart;
    }
  }
  return pick >= 0 ? pick : highest;
}

function applySong(index, song) {
  const row = rows()[index];
  if (!row || !song) return;
  remember();
  markHandIfBlank();
  row.songId = song.id;
  row.chart = row.colorChart >= 0 ? row.colorChart : bestKnownChart(song);
  row.constant = null;
  row.edited = true;
  row.altId = null;
  row.retargeted = false;
  reseatIfFresh(row);
  closeMenus();
  persist();
  render();
}

function openSongMenu(index, input) {
  closeMenus();
  const row = rows()[index];
  if (!row) return;
  const query = input.value.trim();
  const hits = songChoices(row, query);
  const menu = document.createElement("div");
  menu.className = "menu";
  menu.innerHTML = hits.length
    ? hits.map((song) => {
      const twins = hits.filter((other) => other.t === song.t);
      const label = songMenuLabel(song, row.chart, twins);
      return `<button type="button" data-pick="${song.id}" class="${song.id === row.songId ? "is-on" : ""}"><span class="menu-title">${esc(label.name)}</span>${label.num ? `<span class="menu-const">${esc(label.num)}</span>` : ""}</button>`;
    }).join("")
    : `<p class="menu-empty">没有歌名里带这些字的曲</p>`;
  input.parentElement.appendChild(menu);
  menu.addEventListener("mousedown", (event) => {
    if (event.target.closest("[data-pick]")) event.preventDefault();
  });
  menu.addEventListener("wheel", (event) => {
    if (menu.scrollHeight <= menu.clientHeight) return;
    event.preventDefault();
    event.stopPropagation();
    menu.scrollTop += event.deltaY;
  }, { passive: false });
  menu.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pick]");
    if (!button) return;
    applySong(index, songById(Number(button.dataset.pick)));
  });
}

function blankRow() {
  return {
    index: 0,
    box: { x: 0, y: 0, w: 64, h: 64 },
    titleBox: null,
    scoreBox: null,
    songId: null,
    altId: null,
    score: null,
    scoreText: "",
    scoreFixed: false,
    chart: -1,
    readConstant: null,
    ratingRead: null,
    ratingFiltered: false,
    constGap: 0,
    constant: null,
    constantFromImage: false,
    colorChart: -1,
    pillLabel: "",
    picks: [],
    retargeted: false,
    confidence: "hand",
    edited: true,
    manual: true,
    fresh: true,
  };
}

function cellsToRows(cells) {
  return cells.map((cell) => ({
    index: cell.index,
    box: cell.box,
    titleBox: cell.titleBox,
    scoreBox: cell.scoreBox,
    songId: cell.song ? cell.song.id : null,
    altId: cell.alt && cell.gap <= 4 ? cell.alt.id : null,
    score: cell.score,
    scoreText: cell.scoreText || "",
    scoreFixed: !!cell.scoreFixed,
    chart: cell.colorChart >= 0 ? cell.chart : (cell.song ? (cell.board ? boardChart(cell.song) : bestKnownChart(cell.song)) : cell.chart),
    readConstant: cell.readConstant,
    ratingRead: cell.rating,
    ratingFiltered: !!cell.ratingFiltered,
    constGap: cell.constGap,
    constant: null,
    constantFromImage: false,
    colorChart: cell.colorChart,
    pillLabel: cell.pillLabel || "",
    picks: (cell.picks || []).map((item) => item.id),
    retargeted: !!cell.retargeted,
    confidence: cell.confidence,
    section: cell.section || "",
    edited: false,
    manual: false,
    fresh: false,
  }));
}

function fillSheet(sheet, found, image) {
  sheet.rows = cellsToRows(found.cells);
  sheet.kind = found.kind;
  sheet.layout = `${found.columns} 列 × ${found.rows} 行`;
  sheet.imageRating = found.imageRating == null ? "" : formatNum(found.imageRating, 4);
  sheet.ocr = ocrSnapshot(found.cells);
  pictures.set(sheet.id, image);
  savePicture(sheet.id, image);
}

function readImage(file) {
  if (!file) return;
  errorBox.hidden = true;
  fileInput.value = "";
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(url);
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const dropText = drop.querySelector("p");
    if (dropText) dropText.textContent = "正在识图…";
    setTimeout(() => {
    const found = B30Read.recognize(rgba, canvas.width, canvas.height, prepared, digits, goldDigits, deepDigits);
    if (dropText) dropText.textContent = "把图片拖到这里，或点一下选择";
    if (!found.cells.length) {
      if (found.imageRating != null) imageRatingEl.value = formatNum(found.imageRating, 4);
      errorBox.hidden = false;
      errorBox.textContent = "没找到成排的曲绘卡片。图要正，别裁掉半排。";
      return;
    }
    remember();
    current().imageRating = imageRatingEl.value;
    const here = current();
    if (isBlank(here)) {
      fillSheet(here, found, image);
      if (here.autoName && here.name === BLANK_NAME) {
        here.name = nextNamed(SCAN_PREFIX);
        here.autoName = false;
      }
    } else {
      const fresh = emptySheet(nextNamed(SCAN_PREFIX));
      fresh.autoName = false;
      fillSheet(fresh, found, image);
      sheets.push(fresh);
      currentId = fresh.id;
    }
    selected = 0;
    imageRatingEl.value = current().imageRating;
    persist();
    render();
    showScanReport(current());
    result.scrollIntoView({ block: "start" });
    }, 20);
  };
  image.onerror = () => {
    errorBox.hidden = false;
    errorBox.textContent = "这张图打不开。";
  };
  image.src = url;
}

drop.addEventListener("dragover", (event) => {
  event.preventDefault();
  drop.classList.add("is-over");
});
drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
function takeFile(list) {
  const file = list && list[0];
  if (file) readImage(file);
}

drop.addEventListener("drop", (event) => {
  event.preventDefault();
  event.stopPropagation();
  drop.classList.remove("is-over");
  takeFile(event.dataTransfer.files);
});
document.addEventListener("dragover", (event) => event.preventDefault());
document.addEventListener("drop", (event) => {
  event.preventDefault();
  drop.classList.remove("is-over");
  takeFile(event.dataTransfer.files);
});
fileInput.addEventListener("change", () => {
  takeFile(fileInput.files);
});

addScoreBtn.addEventListener("click", () => {
  remember();
  markHandIfBlank();
  const row = blankRow();
  selected = insertByRating(rows(), row);
  reindex();
  persist();
  render();
  const input = listEl.querySelector(`[data-search="${selected}"]`);
  if (input) input.focus();
});

sortNowBtn.addEventListener("click", () => {
  remember();
  sortByRating(rows());
  rows().forEach((row) => {
    row.fresh = false;
  });
  reindex();
  selected = 0;
  persist();
  render();
});

mergeBtn.addEventListener("click", () => {
  showMergePick();
});

filtersEl.addEventListener("click", (event) => {
  const fill = event.target.closest("[data-fill]");
  const trust = event.target.closest("[data-trust]");
  if (fill) fillFilter = fill.dataset.fill;
  if (trust) trustFilter = trust.dataset.trust;
  if (fill || trust) render();
});

modal.addEventListener("click", (event) => {
  if (event.target === modal || event.target.closest("[data-modal-cancel]")) {
    closeModal();
    return;
  }
  const sheetExport = event.target.closest("[data-export]");
  if (sheetExport) {
    downloadScoreSheet(Number(sheetExport.dataset.export));
    return;
  }
  if (event.target.closest("[data-modal-ok]")) {
    const ids = [...modalBody.querySelectorAll("input:checked")].map((input) => input.value);
    startMerge(ids);
    return;
  }
  const keep = event.target.closest("[data-keep]");
  if (keep) keepConflict(Number(keep.dataset.keep));
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (zoomEl && !zoomEl.hidden) {
    closeZoom();
    return;
  }
  if (modal.hidden) return;
  closeModal();
});

undoBtn.addEventListener("click", () => {
  if (!past.length) return;
  restore(past.pop());
  persist();
  render();
});

document.addEventListener("keydown", (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
  if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
  if (!past.length) return;
  event.preventDefault();
  undoBtn.click();
});

boxesBtn.addEventListener("click", () => {
  showBoxes = !showBoxes;
  boxesBtn.setAttribute("aria-pressed", showBoxes ? "true" : "false");
  paint();
});
imageRatingEl.addEventListener("input", () => {
  current().imageRating = imageRatingEl.value;
  persist();
  summary();
});
view.addEventListener("click", (event) => {
  const hit = canvasHit(view, event);
  if (hit >= 0) selectHit(hit);
  else openZoom();
});
stageZoomBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  openZoom();
});
zoomClose.addEventListener("click", () => closeZoom());
zoomEl.addEventListener("click", (event) => {
  if (event.target === zoomEl) closeZoom();
});
zoomView.addEventListener("click", (event) => {
  event.stopPropagation();
  const hit = canvasHit(zoomView, event);
  if (hit >= 0) selectHit(hit);
  else closeZoom();
});

sheetsEl.addEventListener("click", (event) => {
  if (event.target.id === "sheet-add" || event.target.closest("#sheet-add")) {
    remember();
    renamingId = "";
    const fresh = emptySheet();
    sheets.push(fresh);
    current().imageRating = imageRatingEl.value;
    currentId = fresh.id;
    selected = 0;
    imageRatingEl.value = "";
    persist();
    render();
    return;
  }
  const closer = event.target.closest("[data-close]");
  if (closer) {
    const id = closer.dataset.close;
    if (sheets.length < 2) return;
    remember();
    renamingId = "";
    const at = sheets.findIndex((sheet) => sheet.id === id);
    sheets.splice(at, 1);
    dropPicture(id);
    if (currentId === id) {
      currentId = sheets[Math.max(0, at - 1)].id;
      selected = 0;
      imageRatingEl.value = current().imageRating || "";
    }
    persist();
    render();
    return;
  }
  const tab = event.target.closest("[data-sheet]");
  if (!tab) return;
  if (event.target.dataset.rename != null) return;
  const id = tab.dataset.sheet;
  if (id === currentId) {
    if (renamingId !== id) beginRename(id);
    return;
  }
  switchSheet(id);
});

sheetsEl.addEventListener("keydown", (event) => {
  if (event.target.dataset.rename == null) return;
  if (event.key === "Enter") {
    event.preventDefault();
    commitRename(event.target);
  } else if (event.key === "Escape") {
    event.preventDefault();
    renamingId = "";
    renameFocus = false;
    renderSheets();
  }
});

sheetsEl.addEventListener("focusout", (event) => {
  if (event.target.dataset.rename == null) return;
  window.setTimeout(() => {
    if (!event.target.isConnected) return;
    if (document.activeElement === event.target) return;
    commitRename(event.target);
  }, 0);
});

listEl.addEventListener("error", (event) => {
  const img = event.target;
  if (!img || !img.classList || !img.classList.contains("thumb")) return;
  const index = Number(img.dataset.thumb);
  const row = rows()[index];
  const song = row ? songById(row.songId) : null;
  const next = Number(img.dataset.jacketFail || 0) + 1;
  const url = jacketUrl(song, next);
  if (!url) {
    img.removeAttribute("src");
    return;
  }
  img.dataset.jacketFail = String(next);
  img.src = url;
}, true);

listEl.addEventListener("focusin", (event) => {
  const article = event.target.closest(".row");
  if (!article) return;
  selected = Number(article.dataset.index);
  paint();
  listEl.querySelectorAll(".row").forEach((row) => row.classList.toggle("is-on", Number(row.dataset.index) === selected));
  if (event.target.dataset.search != null) openSongMenu(Number(event.target.dataset.search), event.target);
  rememberedField = "";
});
function parseScoreText(text) {
  const digits = String(text).replace(/\D/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

function parseConstantText(text) {
  const trimmed = String(text).trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function touchRowDisplay(index) {
  const rowEl = listEl.querySelector(`[data-index="${index}"]`);
  if (!rowEl) return;
  const chip = rowEl.querySelector(".chip");
  if (chip) {
    const next = rowChip(rows()[index]);
    chip.className = "chip " + next.className;
    chip.textContent = next.label;
  }
  const rating = rowEl.querySelector(".rating");
  if (rating) {
    const value = rowRating(rows()[index]);
    rating.textContent = value == null ? "rating —" : "算出 " + formatRating(B30Read.gameRating(value));
  }
}

listEl.addEventListener("focusout", (event) => {
  const input = event.target;
  if (input.dataset.search != null) {
    if (event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest(".menu")) return;
    const index = Number(input.dataset.search);
    const song = rows()[index] ? songById(rows()[index].songId) : null;
    window.setTimeout(() => {
      if (!input.isConnected) return;
      if (document.activeElement && input.parentElement.contains(document.activeElement)) return;
      input.value = song ? song.t : "";
      closeMenus();
    }, 0);
    return;
  }
  if (input.dataset.score != null) {
    const index = Number(input.dataset.score);
    const row = rows()[index];
    if (!row) return;
    row.score = parseScoreText(input.value);
    input.value = row.score == null ? "" : String(row.score);
    reseatIfFresh(row);
    persist();
    if (rows().indexOf(row) !== index) render();
    else {
      summary();
      touchRowDisplay(index);
      refreshOrderNotes();
    }
    return;
  }
  if (input.dataset.constant != null) {
    const index = Number(input.dataset.constant);
    const row = rows()[index];
    if (!row) return;
    row.constant = parseConstantText(input.value);
    input.value = row.constant == null ? "" : String(row.constant);
    reseatIfFresh(row);
    persist();
    if (rows().indexOf(row) !== index) render();
    else {
      summary();
      touchRowDisplay(index);
      refreshOrderNotes();
    }
  }
});
listEl.addEventListener("input", (event) => {
  const score = event.target.dataset.score;
  const constant = event.target.dataset.constant;
  const search = event.target.dataset.search;
  if (score != null) {
    const field = "score:" + score;
    if (rememberedField !== field) {
      rememberedField = field;
      remember();
    }
    markHandIfBlank();
    rows()[score].score = parseScoreText(event.target.value);
    rows()[score].edited = true;
    persist();
    summary();
    touchRowDisplay(Number(score));
    refreshOrderNotes();
  } else if (constant != null) {
    const field = "const:" + constant;
    if (rememberedField !== field) {
      rememberedField = field;
      remember();
    }
    markHandIfBlank();
    rows()[constant].constant = parseConstantText(event.target.value);
    rows()[constant].edited = true;
    persist();
    summary();
    touchRowDisplay(Number(constant));
    refreshOrderNotes();
  } else if (search != null) openSongMenu(Number(search), event.target);
});
listEl.addEventListener("click", (event) => {
  const dropRow = event.target.closest("[data-drop]");
  if (dropRow) {
    remember();
    const index = Number(dropRow.dataset.drop);
    rows().splice(index, 1);
    reindex();
    selected = Math.min(index, Math.max(0, rows().length - 1));
    persist();
    render();
    return;
  }
  const chart = event.target.closest("[data-chart]");
  if (!chart) return;
  const [index, next] = chart.dataset.chart.split(":").map(Number);
  remember();
  markHandIfBlank();
  rows()[index].chart = next;
  if (rows()[index].readConstant == null) rows()[index].constant = null;
  rows()[index].edited = true;
  reseatIfFresh(rows()[index]);
  persist();
  render();
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".find")) closeMenus();
});

function scoreRank(score) {
  const bands = [
    [1009000, "sssp"], [1007500, "sss"], [1005000, "ssp"], [1000000, "ss"],
    [990000, "sp"], [975000, "s"], [950000, "aaa"], [925000, "aa"], [900000, "a"],
    [800000, "bbb"], [700000, "bb"], [600000, "b"], [500000, "c"],
  ];
  for (let i = 0; i < bands.length; i += 1) {
    if (score >= bands[i][0]) return bands[i][1];
  }
  return "d";
}

function overPower(score, constant) {
  if (score == null || !(constant > 0) || score < 975000) return 0;
  if (score >= 1007500) return 5 * (constant + 2) + (score - 1007500) * 0.0015;
  const rating = B30Read.chartRating(score, constant);
  return rating == null ? 0 : rating * 5;
}

function levelLabel(song, chart, constant) {
  const listed = song.l && song.l[chart];
  if (listed) return listed;
  if (!(constant > 0)) return "";
  const base = Math.floor(constant);
  return base + (constant - base >= 0.5 ? "+" : "");
}

function csvNum(value, digits) {
  if (value == null || Number.isNaN(Number(value))) return "0";
  const scale = 10 ** digits;
  return String(Math.round((Number(value) + Number.EPSILON) * scale) / scale);
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function localStamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function downloadText(filename, text, type) {
  const blob = new Blob([text], { type });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

exportCsvBtn.addEventListener("click", () => {
  const stamp = localStamp();
  const header = "id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time";
  const lines = [header];
  rows().forEach((row) => {
    const song = songById(row.songId);
    if (!song || row.score == null || row.chart < 0) return;
    const constant = rowConstant(row);
    const rating = B30Read.gameRating(B30Read.chartRating(row.score, constant));
    lines.push([
      song.id,
      song.t,
      levelLabel(song, row.chart, constant),
      row.chart,
      row.score,
      rating == null ? 0 : formatRating(rating),
      csvNum(overPower(row.score, constant), 4),
      "",
      "",
      "",
      scoreRank(row.score),
      stamp,
      "",
    ].map(csvCell).join(","));
  });
  if (lines.length === 1) {
    errorBox.hidden = false;
    errorBox.textContent = "还没有能导出的成绩。每一行要有歌名和分数。";
    return;
  }
  errorBox.hidden = true;
  const safe = current().name.replace(/[\\/:*?"<>|]+/g, "_");
  downloadText(safe + ".csv", `\uFEFF${lines.join("\n")}\n`, "text/csv;charset=utf-8");
});

function exportJacketUrl(id) {
  return "https://assets2.lxns.net/chunithm/jacket/" + id + ".png?imageMogr2/thumbnail/192x192/format/webp/quality/70";
}

function exportJacketUrls(id) {
  return [exportJacketUrl(id), JACKET_SOURCES[1](id), JACKET_SOURCES[2](id)];
}

const exportJacketWarm = new Set();

function prefetchExportJackets() {
  rows().filter(rowComplete).forEach((row) => {
    const song = songById(row.songId);
    if (!song) return;
    const urls = exportJacketUrls(song.id);
    const image = new Image();
    exportJacketWarm.add(image);
    image.crossOrigin = "anonymous";
    let stage = 0;
    const finish = () => exportJacketWarm.delete(image);
    image.onload = finish;
    image.onerror = () => {
      stage += 1;
      if (urls[stage]) image.src = urls[stage];
      else finish();
    };
    image.src = urls[0];
  });
}

function exportCandidates(limit) {
  return rows().filter(rowComplete).slice().sort(ratingCompare).slice(0, limit).map((row) => {
    const song = songById(row.songId);
    return {
      title: song.t,
      score: row.score,
      chart: row.chart,
      constant: rowConstant(row),
      rating: shownRating(row),
      jacket: exportJacketUrls(song.id),
    };
  });
}

function showExportSheet() {
  if (!sheets.length) return;
  const ready = rows().filter(rowComplete).length;
  modalTitle.textContent = "导出分表（图片）";
  modalNote.textContent = ready
    ? `当前有 ${ready} 首信息已补全。按单曲 rating 从高到低取 30 首。不够就有几首画几首。`
    : "还没有能画上分表的成绩。每一行要有歌名、分数、难度和定数。";
  modalBody.innerHTML = `<label class="export-name">玩家名字<input id="export-name" maxlength="24" placeholder="写在分表上的名字" autocomplete="name"></label>`;
  modalActions.innerHTML = ready
    ? `<button type="button" data-modal-cancel>取消</button><button type="button" class="is-go" data-export="30">导出 B30</button>`
    : `<button type="button" class="is-go" data-modal-cancel>确定</button>`;
  modal.hidden = false;
  prefetchExportJackets();
  const input = document.getElementById("export-name");
  if (input) input.focus();
}

async function downloadScoreSheet(limit) {
  const input = document.getElementById("export-name");
  const name = input ? input.value.trim() : "";
  if (!name) {
    modalNote.textContent = "先写玩家名字，会印在分表左上角。";
    if (input) input.focus();
    return;
  }
  const cards = exportCandidates(30);
  if (!cards.length) {
    modalNote.textContent = "还没有能画上分表的成绩。";
    return;
  }
  const label = "B30";
  modalNote.textContent = "正在贴曲绘…";
  modalActions.querySelectorAll("button").forEach((button) => { button.disabled = true; });
  const mean = cards.reduce((sum, card) => sum + card.rating, 0) / cards.length;
  try {
    const canvas = await ExportSheet.draw({
      name,
      label,
      rating: formatRating(B30Read.gameRating(mean)),
      portrait: "./export-portrait.png",
      cards,
    });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name.replace(/[\\/:*?"<>|]+/g, "_") + "-" + label + ".png";
    link.click();
    URL.revokeObjectURL(link.href);
    closeModal();
  } catch (error) {
    modalNote.textContent = "这张分表没画出来。";
    modalActions.querySelectorAll("button").forEach((button) => { button.disabled = false; });
  }
}

exportSheetBtn.addEventListener("click", () => {
  showExportSheet();
});

exportBtn.addEventListener("click", () => {
  const list = rows();
  const ratings = list.map((row) => ({ row, rating: shownRating(row) }));
  const known = ratings.filter((item) => item.rating != null);
  const mean = known.length ? known.reduce((sum, item) => sum + item.rating, 0) / known.length : null;
  const payload = {
    name: current().name,
    kind: current().kind,
    layout: current().layout,
    imageRating: imageRatingEl.value === "" ? null : Number(imageRatingEl.value),
    computedRating: B30Read.gameRating(mean),
    songs: list.map((row) => {
      const song = songById(row.songId);
      const constant = rowConstant(row);
      return {
        index: row.index,
        id: song ? song.id : null,
        title: song ? song.t : "",
        artist: song ? song.a : "",
        chart: row.chart >= 0 ? DIFFS[row.chart] : "",
        level: song && row.chart >= 0 ? song.l[row.chart] : "",
        constant,
        readConstant: row.readConstant,
        score: row.score,
        scoreFixed: !!row.scoreFixed,
        rating: shownRating(row),
        confidence: row.edited ? "hand" : row.confidence,
      };
    }),
  };
  const safe = current().name.replace(/[\\/:*?"<>|]+/g, "_");
  downloadText(safe + ".json", JSON.stringify(payload, null, 2), "application/json");
});

Promise.all([
  fetch("./catalog.json").then((res) => res.json()),
  fetch("./digits.json").then((res) => res.json()),
  fetch("./digits-gold.json").then((res) => res.json()),
  fetch("./constant-extras.json").then((res) => res.json()),
  fetch("./digits-deep.json").then((res) => res.json()),
]).then(([catalogFile, digitFile, goldFile, extraFile, deepFile]) => {
  catalog = catalogFile.songs;
  Object.entries(extraFile).forEach(([id, charts]) => {
    Object.entries(charts).forEach(([chart, value]) => {
      if (value > 0) extraConstants.set(id + ":" + chart, value);
    });
  });
  prepared = B30Read.prepareSongs(catalog);
  digits = digitFile;
  goldDigits = goldFile;
  deepDigits = deepFile;
  if (!loadStore()) {
    sheets = [emptySheet()];
    currentId = sheets[0].id;
  }
  undoBtn.disabled = true;
  boot.hidden = true;
  render();
  loadPictures().then(() => render());
}).catch(() => {
  boot.hidden = true;
  errorBox.hidden = false;
  errorBox.textContent = "曲库没载上。";
});
