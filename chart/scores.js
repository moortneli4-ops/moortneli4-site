const groupsEl = document.getElementById("groups");
const packList = document.getElementById("pack-list");
const packEmpty = document.getElementById("pack-empty");
const packCount = document.getElementById("pack-count");
const packAllBtn = document.getElementById("pack-all");
const downloadBtn = document.getElementById("download");
const packMsg = document.getElementById("pack-msg");
const drawer = document.getElementById("drawer");
const shade = document.getElementById("shade");

const STORE = "moortneli4-score-pack";
const MOVE_MS = 460;
let charts = [];
let songs = [];
let sort = "time";
const active = new Map();
const picked = new Set(JSON.parse(sessionStorage.getItem(STORE) || "[]"));

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function isWe(chart) {
  return String(chart.diff || "").toUpperCase().includes("WORLD");
}

function levelText(chart) {
  const level = Number(chart.level);
  if (isWe(chart) || !Number.isFinite(level) || level < 2) return "WORLD'S END";
  return Number.isInteger(level) ? String(level) : level.toFixed(1);
}

function labelText(chart) {
  return isWe(chart) ? "WORLD'S END" : `${chart.diff} ${levelText(chart)}`;
}

function levelBucket(level) {
  if (level >= 18) return "18+";
  if (level >= 15.5) return "15+";
  if (level >= 15) return "15";
  if (level >= 14.5) return "14+";
  return "其他";
}

function halfYear(date) {
  if (!date) return "日期未标";
  const [year, month] = date.split("-").map(Number);
  return `${year} ${month >= 7 ? "下半年" : "上半年"}`;
}

function savePick() {
  sessionStorage.setItem(STORE, JSON.stringify([...picked]));
}

function playable(chart) {
  return chart.files && chart.files.length > 0;
}

/* ---------- 同一个歌名 → 一张卡，多版本/多难度收在里面 ---------- */

function buildSongs(list) {
  const map = new Map();
  for (const chart of list) {
    const key = String(chart.title || "").trim();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(chart);
  }
  return [...map.values()]
    .map((versions) => {
      const ordered = versions.slice().sort((a, b) => {
        const weA = isWe(a) ? 1 : 0;
        const weB = isWe(b) ? 1 : 0;
        if (weA !== weB) return weA - weB;
        const left = a.released || "0000-00-00";
        const right = b.released || "0000-00-00";
        if (left !== right) return right.localeCompare(left);
        return Number(b.level) - Number(a.level);
      });
      const known = ordered.map((chart) => chart.released).filter(Boolean).sort().pop() || "";
      return { versions: ordered, fallbackDate: known };
    })
    .sort((a, b) => String(a.versions[0].title).localeCompare(String(b.versions[0].title), "zh"));
}

function groupDate(songIndex) {
  const song = songs[songIndex];
  const chart = activeChart(songIndex);
  return chart.released || song.fallbackDate || "";
}

function versionOf(song, index) {
  const next = Math.min(Math.max(index ?? 0, 0), song.versions.length - 1);
  return song.versions[next];
}

function activeIndex(songIndex) {
  return active.get(songIndex) ?? 0;
}

function activeChart(songIndex) {
  return versionOf(songs[songIndex], activeIndex(songIndex));
}

function groupsFor(mode) {
  const map = new Map();
  const put = (name, songIndex) => {
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(songIndex);
  };
  const byActive = (a, b) => {
    const left = activeChart(a);
    const right = activeChart(b);
    if (mode === "time") return groupDate(b).localeCompare(groupDate(a));
    return Number(right.level) - Number(left.level) || String(left.title).localeCompare(String(right.title), "zh");
  };

  if (mode === "time") {
    songs.forEach((song, index) => put(halfYear(groupDate(index)), index));
    const names = [...map.keys()].sort((a, b) => {
      if (a === "日期未标") return 1;
      if (b === "日期未标") return -1;
      return b.localeCompare(a, "zh");
    });
    return names.map((name) => ({ name, items: map.get(name).sort(byActive) }));
  }
  if (mode === "level") {
    const order = ["18+", "15+", "15", "14+", "其他"];
    songs.forEach((song, index) => put(levelBucket(Number(activeChart(index).level)), index));
    return order.filter((name) => map.has(name)).map((name) => ({ name, items: map.get(name).sort(byActive) }));
  }
  if (mode === "diff") {
    const order = ["ULTIMA", "MASTER", "WORLD'S END"];
    songs.forEach((song, index) => {
      const chart = activeChart(index);
      put(isWe(chart) ? "WORLD'S END" : chart.diff, index);
    });
    return order.filter((name) => map.has(name)).map((name) => ({ name, items: map.get(name).sort(byActive) }));
  }
  songs.forEach((song, index) => put(Number(activeChart(index).level) >= 18 ? "18+" : "常规", index));
  return ["18+", "常规"].filter((name) => map.has(name)).map((name) => ({ name, items: map.get(name).sort(byActive) }));
}

/* ---------- 移动动画：记录旧位置，渲染后从旧位置滑到新位置 ---------- */

let rects = new Map();

function snapshot() {
  rects = new Map();
  for (const el of groupsEl.querySelectorAll("[data-song]")) {
    rects.set(el.dataset.song, el.getBoundingClientRect());
  }
}

function animateMoves() {
  if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  for (const el of groupsEl.querySelectorAll("[data-song]")) {
    const before = rects.get(el.dataset.song);
    if (!before) continue;
    const after = el.getBoundingClientRect();
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
      { duration: MOVE_MS, easing: "cubic-bezier(.22,.72,.24,1)", fill: "none" },
    );
  }
  rects = new Map();
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/* ---------- 打包 ---------- */

function allPacked(list) {
  const ready = list.filter(playable);
  return ready.length > 0 && ready.every((chart) => picked.has(chart.id));
}

function flyFrom(el, delay = 0) {
  const img = el && el.querySelector("img");
  if (!img || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const from = img.getBoundingClientRect();
  const tab = document.getElementById("drawer-tab").getBoundingClientRect();
  const ghost = document.createElement("img");
  ghost.className = "fly-jacket";
  ghost.src = img.src;
  ghost.alt = "";
  ghost.style.left = `${from.left}px`;
  ghost.style.top = `${from.top}px`;
  ghost.style.transitionDelay = `${delay}ms`;
  document.body.appendChild(ghost);
  const dx = tab.left + tab.width / 2 - from.left - 46;
  const dy = tab.top + tab.height / 2 - from.top - 46;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ghost.style.transform = `translate(${dx}px, ${dy}px) scale(0.18)`;
    ghost.style.opacity = "0.15";
  }));
  window.setTimeout(() => ghost.remove(), 620 + delay);
}

function flyNew(list, delayBase = 0) {
  list.filter((chart) => playable(chart) && !picked.has(chart.id)).forEach((chart, index) => {
    flyFrom(groupsEl.querySelector(`[data-id="${chart.id}"]`), delayBase + index * 45);
  });
}

function toggleMany(list, on) {
  if (on) flyNew(list);
  for (const chart of list) {
    if (!playable(chart)) continue;
    if (on) picked.add(chart.id);
    else picked.delete(chart.id);
  }
  savePick();
  render({ animate: false });
}

function renderPack() {
  const chosen = charts.filter((chart) => picked.has(chart.id));
  packCount.textContent = String(chosen.length);
  packEmpty.hidden = chosen.length > 0;
  packList.innerHTML = chosen.map((chart) => `<li class="${esc(isWe(chart) ? "WE" : chart.diff)}">
    <span>${esc(chart.title)} · ${esc(labelText(chart))}</span>
    <button type="button" data-drop="${chart.id}">移出</button>
  </li>`).join("");
  downloadBtn.disabled = chosen.length === 0 || downloadBtn.dataset.busy === "1";
  const all = charts.filter(playable);
  packAllBtn.textContent = all.length && all.every((chart) => picked.has(chart.id)) ? "全部移出" : "全部打包";
  packAllBtn.classList.toggle("is-on", all.length > 0 && all.every((chart) => picked.has(chart.id)));
}

/* ---------- 渲染 ---------- */

function cardHtml(songIndex) {
  const song = songs[songIndex];
  const index = activeIndex(songIndex);
  const chart = versionOf(song, index);
  const inn = picked.has(chart.id);
  const cls = isWe(chart) ? "WE" : chart.diff;
  const jacket = chart.jacket
    ? `<img src="${esc(chart.jacket)}" alt="">`
    : `<span class="jacket-fallback">无图</span>`;
  const bits = [chart.artist, chart.id, chart.released?.replaceAll("-", "‑"), chart.note].filter(Boolean);
  const flip = song.versions.length > 1
    ? `<button type="button" class="flip-btn" data-flip="${songIndex}" title="切换版本（${index + 1}/${song.versions.length}）" aria-label="切换版本">
         <b>${index + 1}</b><em>/${song.versions.length}</em><i>⇄</i>
       </button>`
    : "";
  return `<div class="card ${esc(cls)}${inn ? " is-in" : ""}${playable(chart) ? "" : " is-missing"}" data-song="${songIndex}" data-id="${chart.id}" tabindex="0" role="button" aria-pressed="${inn}" aria-label="${esc(chart.title)} ${esc(cls)}">
    <div class="card-face">
      ${flip}
      ${jacket}
      <span>
        <h3>${esc(chart.title)}</h3>
        <p class="level">${esc(labelText(chart))}</p>
        <p class="meta">${esc(bits.join(" · "))}</p>
        <p class="flag">${playable(chart) ? (inn ? "已在打包列表" : "未加入打包") : "文件还没放进来"}</p>
      </span>
    </div>
  </div>`;
}

function render(options) {
  const animate = !options || options.animate !== false;
  if (animate) snapshot();
  const groups = groupsFor(sort);
  groupsEl.innerHTML = groups.map((group) => `<section class="group">
    <div class="group-head">
      <h2>${esc(group.name)} · ${group.items.length}</h2>
      <button type="button" data-group="${esc(group.name)}">${allPacked(group.items.map(activeChart)) ? "移出整类" : "整类打包"}</button>
    </div>
    <div class="grid">${group.items.map(cardHtml).join("")}</div>
  </section>`).join("");
  renderPack();
  if (animate) animateMoves();
}

/* ---------- 翻面切换 ---------- */

async function flipVersion(songIndex) {
  const song = songs[songIndex];
  if (!song || song.versions.length < 2) return;
  const el = groupsEl.querySelector(`[data-song="${songIndex}"]`);
  if (el) {
    if (el.classList.contains("is-flipping")) return; el.classList.add("is-flipping");
    if(!matchMedia("(prefers-reduced-motion:reduce)").matches)await wait(170);
  }
  active.set(songIndex, (activeIndex(songIndex) + 1) % song.versions.length);
  render();
  const fresh = groupsEl.querySelector(`[data-song="${songIndex}"]`);
  if (fresh) {
    fresh.querySelector(".flip-btn")?.focus({preventScroll:true});
    fresh.classList.add("is-flipping-back");
    window.setTimeout(() => fresh.classList.remove("is-flipping-back"), 260);
  }
}

document.getElementById("sort").addEventListener("change", (event) => {
  sort = event.target.value;
  render();
});

groupsEl.addEventListener("click", (event) => {
  const flipBtn = event.target.closest("[data-flip]");
  if (flipBtn) {
    event.stopPropagation();
    flipVersion(Number(flipBtn.dataset.flip));
    return;
  }
  const groupBtn = event.target.closest("[data-group]");
  if (groupBtn) {
    const group = groupsFor(sort).find((item) => item.name === groupBtn.dataset.group);
    if (group) {
      const list = group.items.map(activeChart);
      toggleMany(list, !allPacked(list));
    }
    return;
  }
  const card = event.target.closest("[data-song]");
  if (!card || card.classList.contains("is-missing")) return;
  const chart = activeChart(Number(card.dataset.song));
  if (picked.has(chart.id)) picked.delete(chart.id);
  else {
    flyFrom(card);
    picked.add(chart.id);
  }
  savePick();
  render({ animate: false });
  const fresh=groupsEl.querySelector('[data-id="'+chart.id+'"]');
  fresh?.focus({preventScroll:true});
  window.stageFX?.pop(fresh?.querySelector(".flag"));
  window.stageFX?.pop(document.querySelector("#drawer-tab"),320);
});

groupsEl.addEventListener("keydown", (event) => {
  if (event.target.closest("button")) return; if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-song]");
  if (!card) return;
  event.preventDefault();
  card.click();
});

packAllBtn.addEventListener("click", () => {
  const all = charts.filter(playable);
  toggleMany(all, !all.every((chart) => picked.has(chart.id)));
});

packList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-drop]");
  if (!button) return;
  const pos = [...packList.querySelectorAll("button")].indexOf(button); picked.delete(Number(button.dataset.drop));
  savePick();
  render({ animate: false });
  (packList.querySelectorAll('button')[Math.min(pos,picked.size-1)] || document.querySelector('#close')).focus();
});

document.querySelector('#close').onclick=()=>setDrawer(false);
function setDrawer(open) {
  drawer.classList.toggle("is-open", open);
  shade.classList.toggle("is-on", open);
  document.querySelector(".drawer-panel").inert=!open;
  document.querySelector("#drawer-tab").ariaExpanded=String(open);
  document.querySelector(open?"#close":"#drawer-tab").focus({preventScroll:true});
  document.querySelectorAll(".bill,.toolbar,main").forEach(el=>el.inert=open);
  if(open)window.stageFX?.tail(downloadBtn);
}

document.getElementById("drawer-tab").addEventListener("click", () => setDrawer(!drawer.classList.contains("is-open")));
shade.addEventListener("click", () => setDrawer(false));

downloadBtn.addEventListener("click", async () => {
  const chosen = charts.filter((chart) => picked.has(chart.id) && playable(chart));
  if (!chosen.length || typeof JSZip === "undefined") {
    packMsg.textContent = "打包工具没载入。";
    return;
  }
  downloadBtn.dataset.busy = "1";
  downloadBtn.disabled = true;
  packMsg.textContent = "正在打包…";
  try {
    const pack = await fetch("./pack.json?v=2").then((response) => {
      if (!response.ok) throw new Error("pack.json");
      return response.json();
    });
    const zip = new JSZip();
    const root = zip.folder(pack.name);
    let done = 0;
    for (const chart of chosen) {
      for (const rel of chart.files) {
        const response = await fetch(`./files/${chart.id}/${encodeURI(rel)}`);
        if (!response.ok) throw new Error(rel);
        root.file(rel, await response.arrayBuffer());
      }
      done += 1;
      packMsg.textContent = `正在打包 ${done}/${chosen.length}`;
    }
    const shared = pack.releaseTag.slice();
    if (chosen.some((chart) => chart.id === pack.wallSong)) shared.push(...pack.wall);
    for (const rel of shared) {
      const response = await fetch(`./pack/${encodeURI(rel)}`);
      if (!response.ok) throw new Error(rel);
      root.file(rel, await response.arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${pack.name}.zip`;
    link.click();
    URL.revokeObjectURL(link.href);
    packMsg.textContent = `已打包 ${chosen.length} 首。把里面的 ${pack.name} 文件夹放进 bin\\option。`;
  } catch (error) {
    packMsg.textContent = `没打成：${error.message || error}`;
  }
  downloadBtn.dataset.busy = "";
  renderPack();
});

fetch("./charts.json?v=6")
  .then((response) => response.json())
  .then((data) => {
    charts = data;
    songs = buildSongs(charts);
    for (const id of [...picked]) {
      if (!charts.some((chart) => chart.id === id && playable(chart))) picked.delete(id);
    }
    render({ animate: false });
  })
  .catch(() => {
    groupsEl.textContent = "谱面列表没打开。";
  });
