(() => {
  const ARCH = [
    { title: "高产 的 打手", adj: "高产", color: "#C4A9A4", vivid: "#B08984", speed: 6.2, nov: 0.72, pop: 1.28, ai: false },
    { title: "稳妥 的 轴党", adj: "稳妥", color: "#A8B4C2", vivid: "#7F8FA3", speed: 10.5, nov: 1.22, pop: 0.82, ai: false },
    { title: "手慢 的 算师", adj: "细致", color: "#B4B2C0", vivid: "#8D8AA3", speed: 13.5, nov: 1.38, pop: 0.74, ai: false },
    { title: "毛躁 的 号主", adj: "毛躁", color: "#C9C0AA", vivid: "#B3A58A", speed: 8.2, nov: 1.05, pop: 0.96, ai: false },
    { title: "夜猫 的 剪辑", adj: "夜猫", color: "#C2B0A6", vivid: "#A89080", speed: 7.4, nov: 0.88, pop: 1.18, ai: false, edit: true },
    { title: "较真 的 校对", adj: "较真", color: "#A9B7C0", vivid: "#7F97A3", speed: 11.2, nov: 1.3, pop: 0.78, ai: false, edit: true },
    { title: "迅捷 的 模型", adj: "AI", color: "#F7F5F1", vivid: "#F7F5F1", speed: 2.8, nov: 2.8, pop: 4.0, ai: true },
    { title: "圆滑 的 代笔", adj: "AI", color: "#F7F5F1", vivid: "#F7F5F1", speed: 3.6, nov: 0.6, pop: 1.32, ai: true, edit: true },
  ];

  const app = document.querySelector("#app");
  let salt = (Date.now() % 9973) + 3;
  let audioCtx;
  let last = performance.now();
  let acc = 0;
  let boil = 1;
  let viewSig = "";

  const SLOT = 22;
  const WISH = "向AI大人许愿";
  const BASE = 1100;
  const VIDEO_COLORS = ["#C4A24A", "#7E9A86", "#8F849C", "#C47A6A", "#6D8EAE", "#8AA0B0"];
  const DAY_LEN = 60;
  const NIGHT_LEN = 60;
  function lineSet() {
    return night()
      ? { pass: 800, over: 1250, max: 1600 }
      : { pass: 560, over: 700, max: 900 };
  }
  const state = {
    phase: "day",
    modal: null,
    clock: DAY_LEN,
    spawnAt: [],
    inspirations: [],
    videos: [],
    shippedAll: [],
    shift: { nov: 0, pop: 0 },
    total: { nov: 0, pop: 0 },
    made: { nov: 0, pop: 0 },
    stock: { nov: BASE, pop: BASE },
    demand: { nov: BASE, pop: BASE },
    dayRec: null,
    chat: [],
    chatOpen: true,
    unread: 0,
    aiNag: false,
    gate: true,
    gateClosable: false,
    gateSpoke: false,
    rank: 0,
    play: false,
    tutorial: null,
    hold: false,
    coverClicks: 0,
    tutorialWait: 0,
    pacedMat: false,
    pacedEdit: false,
    leaving: false,
    paused: false,
  };

  function roll() {
    salt += 1;
    const x = Math.sin(salt * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }
  function uid(prefix) {
    salt += 1;
    return prefix + salt;
  }
  function night() { return state.phase === "night"; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function blip(freq, dur = 0.07) {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "triangle";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.05, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  }
  function arm() {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") audioCtx.resume();
  }
  function puff(text, x, y) {
    const el = document.createElement("div");
    el.className = "puff";
    el.textContent = text;
    el.style.left = x + "px";
    el.style.top = y + "px";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 480);
  }

  const MAT_LINES = [
    "要不我来试试？",
    "（制作了一个素材）",
    "这条我接了，先交一版。",
    "我这儿有一段能用的。",
    "稿子做好了，你拖上去就行。",
    "让我来交一份。",
    "（把素材放进投稿了）",
    "我做了一截，你看着排。",
  ];
  const EDIT_LINES = [
    "剪辑我接了。",
    "要不我来剪剪看？",
    "（接了这条剪辑）",
    "拖到条子上我就动手。",
    "这条我能剪，颜色对上会慢一点。",
    "我来收个尾。",
    "（打开了剪辑工程）",
  ];
  const NAG_LINES = [
    "要不试试让AI大人帮帮忙吧。",
    "指标还没到，向AI大人许个愿？",
    "快结束了，让AI大人搭把手吧。",
    "热度还差一截，问问AI大人。",
  ];

  function sayWork(arch, kind) {
    const lines = kind === "edit" ? EDIT_LINES : MAT_LINES;
    pushChat(arch.title, lines[Math.floor(roll() * lines.length)]);
  }

  function escapeChat(text) {
    return String(text).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  }

  function fruitFor(name) {
    if (name === "莫") return "🥒";
    const cast = {
      "清醒 的 号主": "🍊",
      "挑剔 的 校对": "🍋",
      "熬夜 的 轴党": "🍇",
      "稳重 的 组长": "🍎",
      "值班 的 管理": "🍑",
      "手快 的 打手": "🍓",
      "安静 的 算师": "🥝",
      "迟到 的 剪辑": "🍒",
      "嘴硬 的 号主": "🍉",
      "心软 的 校对": "🍍",
      "冒失 的 轴党": "🫐",
      "认真 的 打手": "🍈",
      "散漫 的 剪辑": "🍌",
      "温和 的 号主": "🍐",
      "着急 的 号主": "🥭",
      "眼尖 的 校对": "🍏",
      "守轴 的 轴党": "🥥",
    };
    if (cast[name]) return cast[name];
    const pool = ["🍎", "🍊", "🍋", "🍇", "🍓", "🍑", "🍒", "🥝", "🍉", "🍍", "🫐", "🍈", "🍌", "🍐"];
    let n = 0;
    for (let i = 0; i < name.length; i += 1) n = (n * 33 + name.charCodeAt(i)) >>> 0;
    return pool[n % pool.length];
  }

  function pushChat(name, text) {
    state.chat.push({ name, text });
    if (state.chat.length > 80) state.chat.shift();
    if (!state.chatOpen) state.unread += 1;
    renderChat();
  }

  function shiftLen() { return night() ? NIGHT_LEN : DAY_LEN; }

  function queueSpawns() {
    state.clock = shiftLen();
    state.spawnAt = night() ? [2, 10, 18, 28] : [4, 30];
  }

  function planShift() {
    queueSpawns();
    state.inspirations = [];
    state.videos = [];
    state.shift = { nov: 0, pop: 0 };
  }

  let fading = false;

  function crossfade(toNight) {
    let veil = app.querySelector(".shift-veil");
    if (!veil) {
      veil = document.createElement("div");
      veil.className = "shift-veil";
      app.appendChild(veil);
    }
    veil.classList.remove("go");
    veil.classList.toggle("dawn", !toNight);
    void veil.offsetWidth;
    veil.classList.add("go");
  }

  function applyNight() {
    state.dayRec = { nov: state.shift.nov, pop: state.shift.pop };
    state.phase = "night";
    state.videos = [];
    state.inspirations = [];
    state.shift = { nov: 0, pop: 0 };
    state.modal = null;
    queueSpawns();
    state.aiNag = false;
  }

  function applyDay() {
    state.phase = "day";
    state.modal = null;
    state.videos = [];
    state.inspirations = [];
    state.shift = { nov: 0, pop: 0 };
    state.dayRec = null;
    queueSpawns();
    state.aiNag = false;
    closeDusk();
  }

  function showDusk() {
    if (app.querySelector(".dusk:not(.result)")) return;
    const el = document.createElement("div");
    el.className = "dusk";
    el.innerHTML = `<div class="dialog"><h3>夜幕降临</h3><p>我们的城市好像逐渐变得有些...疯狂？</p><button class="go" data-act="dusk-x">知道了</button></div>`;
    app.appendChild(el);
  }

  function closeDusk() {
    const el = app.querySelector(".dusk:not(.result)");
    if (el) el.remove();
  }

  function beginShift(nextPhase) {
    if (state.phase === nextPhase) return;
    if (nextPhase === "night") {
      applyNight();
      showDusk();
    } else applyDay();
  }

  function closeResult() {
    const el = app.querySelector(".dusk.result");
    if (el) el.remove();
  }

  function showPause() {
    if (app.querySelector(".dusk.pause") || state.leaving) return;
    state.paused = true;
    const el = document.createElement("div");
    el.className = "dusk result pause";
    el.innerHTML = `<div class="dialog"><h3>暂停</h3><p>工作台先停在这里。</p><div class="pause-actions"><button class="go" data-act="pause-x">继续</button><button class="go" data-act="pause-quit">回到主界面</button></div></div>`;
    app.appendChild(el);
  }

  function closePause() {
    const el = app.querySelector(".dusk.pause");
    if (el) el.remove();
    state.paused = false;
  }

  function showResult(kind) {
    if (app.querySelector(".dusk.result")) return;
    state.modal = kind;
    const el = document.createElement("div");
    el.className = "dusk result";
    const body = kind === "retry"
      ? `<h3>今天没能交上去</h3><p>今天的热度没到合格线。</p><button class="go" data-act="retry">重新开始</button>`
      : kind === "token"
        ? `<h3>合格了</h3><p>合格了。口袋里多了一份莫的信物。</p><button class="go" data-act="leave" data-token="1">离开</button>`
        : `<h3>没能留下什么</h3><p>没能留下什么。</p><button class="go" data-act="leave">离开</button>`;
    el.innerHTML = `<div class="dialog">${body}</div>`;
    app.appendChild(el);
  }

  function retryDay() {
    closeResult();
    state.phase = "day";
    state.modal = null;
    state.videos = [];
    state.inspirations = [];
    state.shift = { nov: 0, pop: 0 };
    state.dayRec = null;
    state.tutorial = "done";
    state.play = true;
    state.hold = false;
    state.gate = false;
    state.coverClicks = 0;
    queueSpawns();
    state.aiNag = false;
  }

  function settleShift() {
    state.clock = 0;
    flushUnfinished();
    const heat = state.shift.nov + state.shift.pop;
    const lines = lineSet();
    if (state.phase === "day") {
      if (heat < lines.pass) showResult("retry");
      else beginShift("night");
      return;
    }
    showResult(heat >= lines.pass ? "token" : "dead");
  }

  function inspire() {
    if (state.tutorial && state.tutorial !== "done" && state.tutorial !== "wait-insp") return;
    const bag = ["新颖", "受欢迎", "均衡"];
    const kind = bag[Math.floor(roll() * bag.length)];
    state.inspirations.push({
      id: uid("i"),
      kind,
      mul: 1.04 + roll() * 0.08,
    });
    blip(740, 0.09);
  }

  function inspLabel(insp) {
    return (insp.kind === "均衡" ? "均衡" : insp.kind) + " 的 灵感";
  }

  function humanPool(kind) {
    return ARCH.filter((a) => !a.ai && (kind === "edit" ? a.edit : !a.edit));
  }

  function aiArch(kind) {
    return ARCH.find((a) => a.ai && (kind === "edit" ? a.edit : !a.edit));
  }

  function pickArch(kind) {
    const pool = humanPool(kind);
    const bag = [];
    pool.forEach((a) => {
      const w = night() ? 1 : 2;
      for (let i = 0; i < w; i += 1) bag.push(a);
    });
    return bag[Math.floor(roll() * bag.length)];
  }

  function openListing(video, kind) {
    const pool = humanPool(kind);
    const n = Math.min(pool.length, 2 + Math.floor(roll() * 2));
    const queue = [];
    const used = new Set();
    for (let i = 0; i < n; i += 1) {
      let arch = pickArch(kind);
      let guard = 0;
      while (used.has(arch.title) && guard < 8) {
        arch = pickArch(kind);
        guard += 1;
      }
      used.add(arch.title);
      const gap = (1.5 + roll() * 2.6) * (night() ? 0.48 : 1);
      queue.push({ arch, gap });
    }
    if (teaching() && queue.length) {
      const pinned = kind === "edit" ? !state.pacedEdit : !state.pacedMat;
      const fixed = kind === "edit"
        ? ARCH.find((a) => a.title === "夜猫 的 剪辑")
        : ARCH.find((a) => a.title === "毛躁 的 号主");
      if (pinned && fixed) queue[0] = { arch: fixed, gap: Math.min(queue[0].gap, 0.75) };
    }
    video.aiOffer = kind;
    video.listing = { kind, queue, wait: queue.length ? queue[0].gap : 0, bids: [] };
  }

  function startVideo(id, x, y) {
    const insp = state.inspirations.find((item) => item.id === id);
    if (!insp || state.modal) return;
    state.inspirations = state.inspirations.filter((item) => item.id !== id);
    state.videos.push({
      id: uid("v"),
      insp,
      phase: "mat",
      color: VIDEO_COLORS[state.videos.length % VIDEO_COLORS.length],
      materials: [],
      listing: null,
      aiOffer: null,
      edit: null,
      fused: null,
      cover: { nov: 1, pop: 1 },
    });
    openListing(state.videos[state.videos.length - 1], "mat");
    blip(520, 0.08);
    puff("等人送素材", x, y);
    if (state.tutorial === "insp") {
      hideCoach();
      state.tutorial = "wait-bid";
    }
  }

  function pacedDuration(arch, low, span) {
    const mat = arch.title === "毛躁 的 号主";
    const edit = arch.title === "夜猫 的 剪辑";
    const scripted = teaching() && ((mat && !state.pacedMat) || (edit && !state.pacedEdit));
    if (scripted && mat) state.pacedMat = true;
    if (scripted && edit) state.pacedEdit = true;
    return arch.speed * (scripted ? low : low + roll() * span) * (scripted ? 1 : (night() ? 0.62 : 1));
  }

  function spawnMaterial(video, arch, placed) {
    const duration = pacedDuration(arch, 0.86, 0.28);
    const job = {
      id: uid("m"),
      title: arch.title,
      adj: arch.adj || arch.title.split(" ")[0],
      color: arch.color,
      vivid: arch.vivid,
      ai: !!arch.ai,
      novBias: arch.nov,
      popBias: arch.pop,
      status: placed ? "work" : "wait",
      duration,
      remain: duration,
      nov: 0,
      pop: 0,
      life: 1,
      placed: !!placed,
      origin: video.id,
      yield: 1,
    };
    video.materials.push(job);
    return job;
  }

  function post(video, kind, x, y) {
    if (video.phase === "dead" || video.phase === "shipped" || video.edit) return;
    if (kind === "mat" && (video.materials.length >= 3 || video.listing)) return;
    if (kind === "edit" && (video.fused || (video.listing && video.listing.kind === "edit"))) return;
    if (kind === "edit" && !readyMats(video).length) return;
    openListing(video, kind);
    blip(kind === "edit" ? 660 : 480, 0.08);
    puff(kind === "edit" ? "等剪辑" : "等素材", x, y);
    if (state.tutorial === "ask-edit" && kind === "edit") {
      hideCoach();
      state.tutorial = "wait-editor";
    }
  }

  function takeBid(video, bidId, x, y) {
    const bid = video.listing && video.listing.bids.find((b) => b.id === bidId);
    if (!bid) return;
    video.listing.bids = video.listing.bids.filter((b) => b.id !== bidId);
    if (video.listing.kind === "mat") {
      if (video.materials.length >= 3) return;
      video.materials.push({
        id: uid("m"),
        title: bid.arch.title,
        color: bid.arch.color,
        vivid: bid.arch.vivid,
        ai: bid.arch.ai,
        novBias: bid.arch.nov,
        popBias: bid.arch.pop,
        status: "work",
        duration: bid.arch.speed * (0.86 + roll() * 0.28),
        remain: 0,
        nov: 0,
        pop: 0,
        life: 1,
      });
      const job = video.materials[video.materials.length - 1];
      job.remain = job.duration;
      puff(bid.arch.title.split(" ")[0], x, y);
    } else {
      beginEdit(video, bid.arch, x, y);
      return;
    }
    if (video.listing && !video.listing.queue.length && !video.listing.bids.length) video.listing = null;
    blip(600, 0.06);
  }

  function takeAi(video, x, y) {
    if (video.aiOffer !== "edit") return;
    const arch = aiArch("edit");
    if (!arch) return;
    beginEdit(video, arch, x, y);
  }

  function readyMats(video) {
    return video.materials.filter((m) => m.placed && m.status === "done" && m.life > 0.02);
  }

  function aiCount(video) {
    return video.materials.filter((m) => m.ai && m.placed).length;
  }

  function aiFactor(n) {
    if (n <= 1) return 1;
    if (n === 2) return 0.38;
    if (n === 3) return 0.12;
    return 0.04;
  }

  function matWorth(video, m, key) {
    const pen = m.ai ? aiFactor(aiCount(video)) : 1;
    return m[key] * m.life * m.yield * pen;
  }

  function fuseNow(video, x, y) {
    const done = readyMats(video);
    const dropped = video.materials.filter((m) => !(m.placed && m.status === "done" && m.life > 0.02));
    if (!done.length) return false;
    if (dropped.length && (x || y)) puff("未完成丢掉", x, y);
    const nAi = done.filter((m) => m.ai).length;
    const pen = aiFactor(nAi);
    const sum = done.reduce((acc, m) => acc + segWidth(video, m), 0);
    const colors = done.map((m) => (m.ai ? "#F4F2EE" : m.vivid));
    const color = mixHex(colors.map((c) => (c === "#F4F2EE" ? "#D9D5CE" : c)));
    video.fused = {
      nov: done.reduce((acc, m) => acc + m.nov * m.life * m.yield * (m.ai ? pen : 1), 0),
      pop: done.reduce((acc, m) => acc + m.pop * m.life * m.yield * (m.ai ? pen : 1), 0),
      life: 1,
      color,
      vivid: shade(color, 0.92),
      colors: colors.length === 1 ? [colors[0], colors[0]] : colors,
      adjs: done.map((m) => (m.ai ? "AI" : (m.adj || m.title.split(" ")[0]))),
      share: clamp(sum / 100, 0.05, 0.96),
      count: done.length,
    };
    video.materials = [];
    if (x || y) puff("开始融合", x, y);
    return true;
  }

  function beginEdit(video, arch, x, y, slow) {
    if (!video.fused && !fuseNow(video, x, y)) {
      puff("来不及了", x, y);
      return false;
    }
    if (!video.fused || video.fused.life <= 0.02) {
      puff("来不及了", x, y);
      video.phase = "dead";
      video.listing = null;
      video.aiOffer = null;
      return false;
    }
    video.listing = null;
    video.aiOffer = null;
    video.phase = "edit";
    const dur = pacedDuration(arch, 0.8, 0.3) * (slow ? 1.7 : 1);
    video.edit = {
      title: arch.title,
      adj: arch.adj || arch.title.split(" ")[0],
      ai: !!arch.ai,
      novBias: arch.nov,
      popBias: arch.pop,
      status: "work",
      duration: dur,
      remain: dur,
      novMul: 1,
      popMul: 1,
    };
    if (slow && (x || y)) puff("剪得慢一些", x, y);
    blip(700, 0.1);
    if (state.tutorial === "drag-edit") {
      hideCoach();
      state.tutorial = "wait-edit";
    }
    return true;
  }

  function aiCover(video, x, y) {
    if (video.phase !== "cover" || video.coverAi) return;
    video.coverAi = true;
    video.cover.pop = Math.max(video.cover.pop, 1.7);
    video.cover.nov = Math.max(video.cover.nov, 1.12);
    puff("代做", x, y);
    blip(500, 0.08);
  }

  function mixHex(list) {
    let r = 0;
    let g = 0;
    let b = 0;
    list.forEach((hex) => {
      r += parseInt(hex.slice(1, 3), 16);
      g += parseInt(hex.slice(3, 5), 16);
      b += parseInt(hex.slice(5, 7), 16);
    });
    const n = list.length || 1;
    const h = (v) => Math.round(v / n).toString(16).padStart(2, "0");
    return "#" + h(r) + h(g) + h(b);
  }

  function finishMaterial(job) {
    const t = clamp(job.duration / 14, 0.4, 1);
    const base = 26 + t * 34 + roll() * 8;
    job.nov = base * job.novBias;
    job.pop = base * job.popBias;
    job.status = "done";
    job.life = 1;
    blip(640, 0.1);
    if (state.tutorial === "wait-mat") {
      state.tutorial = "ask-edit";
      showCoach("有素材了，现在可以找人来剪辑了", false);
    }
  }

  function finishEdit(video) {
    const t = clamp(video.edit.duration / 12, 0.45, 1);
    if (video.edit.ai) {
      video.edit.popMul = 1.65;
      video.edit.novMul = 1.1;
    } else {
      video.edit.popMul = clamp(0.86 + t * 0.42 * video.edit.popBias, 0.7, 1.65);
      video.edit.novMul = clamp(0.86 + t * 0.48 * video.edit.novBias, 0.6, 1.7);
    }
    video.fused.nov *= video.edit.novMul;
    video.fused.pop *= video.edit.popMul;
    video.fused.vivid = shade(video.fused.color, 1.15);
    video.edit.status = "done";
    video.phase = "cover";
    video.cover = { nov: 1, pop: 1, novN: 0, popN: 0 };
    video.bang = true;
    blip(820, 0.12);
    if (state.tutorial === "wait-edit") {
      state.tutorial = "cover";
      state.coverClicks = 0;
      showCoach("最后就是做封面了，抓紧最后的提升热度机会", false);
    }
  }

  function shade(hex, k) {
    const n = (i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, "0");
    return "#" + n(1) + n(3) + n(5);
  }

  function applyInsp(video, nov, pop) {
    if (video.insp.kind === "新颖" || video.insp.kind === "均衡") nov *= video.insp.mul;
    if (video.insp.kind === "受欢迎" || video.insp.kind === "均衡") pop *= video.insp.mul;
    return { nov, pop };
  }

  function scores(video) {
    if (video.fused) {
      return applyInsp(video, video.fused.nov * video.fused.life, video.fused.pop * video.fused.life);
    }
    const nov = video.materials.filter((m) => m.placed && m.status === "done").reduce((sum, m) => sum + matWorth(video, m, "nov"), 0);
    const pop = video.materials.filter((m) => m.placed && m.status === "done").reduce((sum, m) => sum + matWorth(video, m, "pop"), 0);
    return applyInsp(video, nov, pop);
  }

  function bump(video, stat) {
    if (video.phase !== "cover") return;
    const cur = video.cover[stat];
    const add = 0.075 / (1 + (cur - 1) * 8);
    video.cover[stat] = Math.min(1.9, cur + add);
    video.cover[stat + "N"] = (video.cover[stat + "N"] || 0) + 1;
    blip(stat === "nov" ? 540 : 460, 0.04);
    if (state.tutorial === "cover") {
      state.coverClicks += 1;
      if (state.coverClicks === 10) showCoach("视频差不多了，应该可以点击发出去了", false);
    }
  }

  function shown(video) {
    const base = scores(video);
    if (video.phase !== "cover") return base;
    return { nov: base.nov * video.cover.nov, pop: base.pop * video.cover.pop };
  }

  function shipPhrase(video) {
    const bits = video.fused && video.fused.adjs ? video.fused.adjs.slice() : [];
    if (video.edit) bits.push(video.edit.ai ? "AI" : (video.edit.adj || "剪"));
    let tail = "新颖";
    if (video.coverAi) tail = "AI";
    else if ((video.cover.popN || 0) > (video.cover.novN || 0)) tail = "受欢迎";
    else if ((video.cover.novN || 0) > (video.cover.popN || 0)) tail = "新颖";
    else tail = shown(video).pop > shown(video).nov ? "受欢迎" : "新颖";
    bits.push(tail);
    return bits.map((w) => w + "的").join("") + "视频发布成功";
  }

  function ship(video) {
    if (video.phase !== "cover") return;
    if (state.tutorial === "cover" && state.coverClicks < 10) return;
    const base = shown(video);
    const got = {
      nov: Math.max(0, Math.round(base.nov)),
      pop: Math.max(0, Math.round(base.pop)),
      phrase: shipPhrase(video),
    };
    got.tags = publishTags(got);
    addGot(got);
    video.phase = "shipped";
    video.got = got;
    video.listing = null;
    video.aiOffer = null;
    blip(880, 0.12);
    if (state.tutorial === "cover") finishTutorial();
  }

  function addGot(got) {
    state.shippedAll.push({ phrase: got.phrase, nov: got.nov, pop: got.pop, tags: (got.tags || []).map((tag) => tag.label) });
    state.shift.nov += got.nov;
    state.shift.pop += got.pop;
    state.total.nov += got.nov;
    state.total.pop += got.pop;
    state.made.nov += got.nov;
    state.made.pop += got.pop;
    state.stock.nov += got.nov;
    state.stock.pop += got.pop;
  }

  function forceShip(video) {
    if (video.phase === "shipped" || video.phase === "dead") return;
    const cover = video.phase === "cover";
    if (!video.fused && readyMats(video).length) fuseNow(video, 0, 0);
    if (!video.cover) video.cover = { nov: 1, pop: 1 };
    const base = shown(video);
    const got = {
      nov: Math.max(0, Math.round(base.nov)),
      pop: Math.max(0, Math.round(base.pop)),
      phrase: cover ? shipPhrase(video) : inspLabel(video.insp) + "的视频交上去了",
    };
    got.tags = publishTags(got);
    addGot(got);
    video.phase = "shipped";
    video.got = got;
    video.listing = null;
    video.aiOffer = null;
  }

  function flushUnfinished() {
    state.videos.forEach((video) => forceShip(video));
  }

  function videoValue(video) {
    if (video.phase === "dead") return 0;
    if (video.phase === "shipped" && video.got) return video.got.nov + video.got.pop;
    const score = shown(video);
    return Math.max(0, score.nov + score.pop);
  }

  function heatNow() {
    return state.videos.reduce((sum, video) => sum + videoValue(video), 0);
  }

  function heatGrade(value) {
    const lines = lineSet();
    if (value >= lines.over) return { key: "over", label: "超量完成！！" };
    if (value >= lines.pass) return { key: "pass", label: "合格！" };
    if (value >= lines.pass * 0.78) return { key: "close", label: "差一点" };
    return { key: "fail", label: "未合格" };
  }

  function decayRate(stage) {
    const base = night() ? 0.055 : 0.028;
    if (stage === "edit" || stage === "cover") return base * 0.85;
    return base;
  }

  function fallMul(v, dt) {
    if (v <= 1) return v;
    const x = v - 1;
    const k = (night() ? 0.62 : 0.34) * (1 + x * 3.4);
    return 1 + x * Math.exp(-k * dt);
  }

  function teaching() {
    return state.tutorial && state.tutorial !== "done";
  }

  function showCoach(text, cont) {
    state.hold = true;
    let el = app.querySelector(".mo-coach");
    if (!el) {
      el = document.createElement("div");
      el.className = "mo-coach";
      el.innerHTML = `<img class="mo-figure" alt="" /><div class="mo-plate"><b>莫</b><p></p><button type="button" data-act="coach-next">点击继续</button></div>`;
      app.appendChild(el);
      const figure = el.querySelector(".mo-figure");
      const source = new Image();
      source.onload = () => {
        const base = document.createElement("canvas");
        base.width = source.width;
        base.height = source.height;
        const ctx = base.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(source, 0, 0);
        const frame = ctx.getImageData(0, 0, base.width, base.height);
        const px = frame.data;
        let minX = base.width;
        let minY = base.height;
        let maxX = 0;
        let maxY = 0;
        for (let i = 0; i < px.length; i += 4) {
          const dark = px[i] < 16 && px[i + 1] < 16 && px[i + 2] < 16;
          px[i + 3] = dark ? 0 : 255;
          if (dark) continue;
          const p = i / 4;
          const x = p % base.width;
          const y = Math.floor(p / base.width);
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        ctx.putImageData(frame, 0, 0);
        const w = Math.max(1, maxX - minX);
        const h = Math.max(1, maxY - minY);
        const out = document.createElement("canvas");
        out.width = w;
        out.height = h;
        const painted = out.getContext("2d");
        if (!painted) return;
        painted.drawImage(base, minX, minY, w, h, 0, 0, w, h);
        figure.src = out.toDataURL();
      };
      source.src = "mo.png";
    }
    el.querySelector("p").textContent = text;
    el.querySelector("button").hidden = !cont;
    el.hidden = false;
  }

  function hideCoach() {
    state.hold = false;
    const el = app.querySelector(".mo-coach");
    if (el) el.hidden = true;
  }

  function finishTutorial() {
    hideCoach();
    state.tutorial = "done";
    inspire();
    const passed = DAY_LEN - Math.max(0, state.clock);
    state.spawnAt = [8, 48, 88].filter((at) => at > passed + 2);
    if (state.clock <= 0) settleShift();
  }

  function syncArrow() {
    let el = app.querySelector(".mo-arrow");
    const sel = state.tutorial === "drag-mat" ? ".offer[data-drag='dock']" : state.tutorial === "drag-edit" ? ".offer[data-drag='edit']" : "";
    const from = sel ? app.querySelector(sel) : null;
    const to = from ? app.querySelector(".track") : null;
    if (!from || !to) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.className = "mo-arrow";
      app.appendChild(el);
    }
    const box = app.getBoundingClientRect();
    const scale = box.width / 1280 || 1;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const x1 = (a.left + a.width / 2 - box.left) / scale;
    const y1 = (a.top + a.height / 2 - box.top) / scale;
    const x2 = (b.left + b.width / 2 - box.left) / scale;
    const y2 = (b.top + b.height / 2 - box.top) / scale;
    const dx = x2 - x1;
    const dy = y2 - y1;
    el.style.left = x1 + "px";
    el.style.top = (y1 - 1.5) + "px";
    el.style.width = (Math.hypot(dx, dy) || 1) + "px";
    el.style.transform = "rotate(" + Math.atan2(dy, dx) + "rad)";
  }

  function beginTutorial() {
    if (state.tutorial) return;
    state.tutorial = "intro";
    state.play = true;
    state.spawnAt = [];
    state.chatOpen = false;
    renderChat();
    showCoach("今天是我第一次加入这个视频组，努力学着干活吧", true);
  }

  function tick(dt) {
    if (state.paused) return;
    if (state.tutorial === "wait-insp") {
      state.tutorialWait += dt;
      if (state.tutorialWait >= 0.9) {
        inspire();
        state.tutorial = "insp";
        showCoach("有灵感出现了，要不就按这个往下做？", false);
      }
    }
    const clockRuns = state.play && !state.modal && !fading && !(state.gate && !state.play);
    if (teaching() && clockRuns) state.clock = Math.max(0, state.clock - dt);
    if (state.hold) return;
    if (state.modal || fading) return;
    if (state.gate && !state.play) return;
    if (!teaching()) state.clock -= dt;
    if (!teaching() && !state.aiNag && state.clock > 0 && state.clock <= 8 && heatNow() < lineSet().pass) {
      state.aiNag = true;
    const who = ["着急 的 号主", "眼尖 的 校对", "守轴 的 轴党"][Math.floor(roll() * 3)];
      pushChat(who, NAG_LINES[Math.floor(roll() * NAG_LINES.length)]);
    }
    const rise = (night() ? 5.6 : 3.8) * dt;
    state.demand.nov += rise;
    state.demand.pop += rise;
    if (!teaching() && state.phase === "day" && state.clock <= 0) {
      settleShift();
      return;
    }
    if (state.phase === "night" && state.clock <= 0) {
      settleShift();
      return;
    }
    const passed = shiftLen() - state.clock;
    if (!teaching()) {
      while (state.spawnAt.length && passed >= state.spawnAt[0]) {
        state.spawnAt.shift();
        inspire();
      }
    }
    state.videos.forEach((video) => {
      if (video.phase === "dead" || video.phase === "shipped") return;
      if (video.listing && video.listing.queue.length) {
        video.listing.wait -= dt;
        if (video.listing.wait <= 0) {
          const next = video.listing.queue.shift();
          if (video.listing.kind === "mat") {
            spawnMaterial(video, next.arch, false);
            sayWork(next.arch, "mat");
            if (state.tutorial === "wait-bid") {
              state.tutorial = "drag-mat";
              showCoach("有人接稿了，把它拖进视频里开始准备素材吧", false);
            }
          } else {
            video.listing.bids.push({ id: uid("b"), arch: next.arch });
            sayWork(next.arch, "edit");
            if (state.tutorial === "wait-editor") {
              state.tutorial = "drag-edit";
              showCoach("要不就让他剪视频试试？", false);
            }
          }
          video.listing.wait = video.listing.queue.length ? video.listing.queue[0].gap : 0;
          blip(390, 0.05);
        }
      }
      video.materials.forEach((m) => {
        if (!m.placed || m.status === "wait") return;
        if (m.status === "work") {
          m.remain -= dt;
          if (m.remain <= 0) finishMaterial(m);
        } else if (m.status === "done") {
          m.life = Math.max(0, m.life - decayRate("mat") * dt);
        }
      });
      if (video.fused && video.phase !== "dead") {
        const stage = video.phase === "cover" ? "cover" : "edit";
        video.fused.life = Math.max(0, video.fused.life - decayRate(stage) * dt);
      }
      if (video.phase === "edit" && video.edit && video.edit.status === "work") {
        video.edit.remain -= dt;
        if (video.edit.remain <= 0 && video.fused && video.fused.life > 0.02) finishEdit(video);
      }
      if (video.phase === "cover") {
        video.cover.nov = fallMul(video.cover.nov, dt);
        video.cover.pop = fallMul(video.cover.pop, dt);
      }
      if (video.fused && video.fused.life <= 0.02 && video.phase !== "shipped") {
        video.phase = "dead";
        video.listing = null;
        video.aiOffer = null;
      }
      if (video.phase === "mat" && !video.fused) {
        const alive = video.materials.some((m) => m.status === "wait" || m.status === "work" || (m.status === "done" && m.life > 0.02));
        const incoming = video.listing && video.listing.queue.length;
        if (video.materials.length && !alive && !incoming && !video.aiOffer) {
          video.listing = null;
          video.phase = "dead";
        }
      }
    });
  }

  function barOk(key) {
    return state.stock[key] >= state.demand[key];
  }

  function survived() {
    return true;
  }

  function handoff() {
    if (state.phase !== "night" || state.modal) return;
    state.clock = 0;
    settleShift();
  }

  function signature() {
    return [
      state.phase,
      state.tutorial || "",
      state.coverClicks,
      state.modal,
      state.inspirations.map((i) => i.id).join(),
      state.shift.nov,
      state.shift.pop,
      state.videos.map((v) => [
        v.id,
        v.phase,
        v.materials.map((m) => m.id + (m.placed ? "p" : "d") + m.status + Math.round(m.yield * 100)).join(""),
        v.listing ? v.listing.kind + v.listing.bids.map((b) => b.id).join("") + v.listing.queue.length : "",
        v.aiOffer || "",
        v.coverAi ? "a" : "",
        v.edit ? v.edit.status : "",
        v.got ? "s" : "",
      ].join(":")).join("|"),
    ].join("~");
  }

  function segWidth(video, m) {
    if (!m.placed) return 0;
    if (m.status === "work") return Math.max(3, (1 - m.remain / Math.max(0.2, m.duration)) * SLOT);
    return Math.max(0, m.life * SLOT);
  }

  function fillPct(key) {
    return clamp(state.stock[key] / Math.max(1, state.demand[key]) * 50, 0, 100);
  }

  function videoHtml(video) {
    const s = shown(video);
    const cover = video.phase === "cover";
    const done = video.materials.some((m) => m.placed && m.status === "done" && m.life > 0.02);
    const canEdit = video.phase === "mat" && !video.fused && done && !(video.listing && video.listing.kind === "edit");
    let bars = "";
    if (video.fused) {
      const w = video.fused.life * video.fused.share * 100;
      const fusing = video.phase === "edit";
      const ripe = video.phase === "cover" || video.phase === "shipped";
      const grad = (video.fused.colors || [video.fused.color, video.fused.color]).join(",");
      const bg = fusing ? `background:linear-gradient(90deg,${grad})` : `background:${ripe ? video.fused.vivid : video.fused.color}`;
      bars = `<i class="seg ${fusing ? "fusing" : ripe ? "done" : "fuse"}" data-k="fuse-${video.id}" style="width:${w}%;${bg}"></i>`;
    } else {
      bars = video.materials.filter((m) => m.placed).map((m) => {
        const doneSeg = m.status === "done";
        const bg = !doneSeg ? "" : m.ai ? "background:#fff" : `background:${m.vivid}`;
        const drag = video.phase === "mat" ? ` data-drag="seg" data-mid="${m.id}" data-vid="${video.id}"` : "";
        return `<i class="seg ${doneSeg ? "done" : "hatch"}${m.ai && doneSeg ? " ai" : ""}" data-k="seg-${m.id}"${drag} style="width:${segWidth(video, m)}%;${bg}"></i>`;
      }).join("");
    }
    const flashEdit = state.tutorial === "ask-edit" ? " tutorial-flash" : "";
    const coverGuide = state.tutorial === "cover" && state.coverClicks < 10;
    const shipGuide = state.tutorial === "cover" && state.coverClicks >= 10;
    const thin = aiCount(video) >= 2 ? "这支片子里的 AI 素材一起变薄了。" : "";
    const waitingEdit = video.phase === "mat" && video.listing && video.listing.kind === "edit";
    const waiting = waitingEdit
      ? "剪辑在左边。拖到条子上才开始剪，颜色不对会慢一些。"
      : video.phase === "mat" && !video.fused
        ? "素材在左边，拖进条子才算用上。" + thin
        : thin;
    const note = video.phase === "dead"
      ? "这支凉透了，没有收益。"
      : video.phase === "shipped"
        ? video.got.phrase
        : video.phase === "cover"
          ? "点数值往上抬。它们会自己往 1.0 掉，越高越难抬。随时可以发出。"
          : video.phase === "edit"
            ? `${video.edit.ai ? WISH : video.edit.title} 正在剪。条子融在一起，继续往左掉。`
            : waiting;
    const tint = video.color || "#8AA0B0";
    return `<article class="video" data-vid="${video.id}" style="--v:${tint}">
      <div class="vtop">
        <div class="tag"><i class="swatch"></i>${inspLabel(video.insp)} <em>×${video.insp.mul.toFixed(2)}</em></div>
        <div class="actions">
          ${canEdit ? `<button class="go${flashEdit}" data-act="post" data-kind="edit" data-vid="${video.id}">发剪辑委托</button>` : ""}
          ${cover ? `<span class="bang">最后加工！</span><button class="go mint${shipGuide ? " tutorial-flash" : ""}" data-act="ship" data-vid="${video.id}">发出</button>` : ""}
        </div>
      </div>
      <div class="track" data-vid="${video.id}" data-k="track-${video.id}">${bars || ""}</div>
      <div class="vbot">
        <div class="stats">
          <button class="stat cool${cover ? " flash" : ""}${coverGuide ? " tutorial-flash" : ""}" data-act="bump" data-stat="nov" data-vid="${video.id}" ${cover ? "" : "disabled"}>新颖 <b data-k="nov-${video.id}">${video.got ? video.got.nov : Math.round(s.nov)}</b><em data-k="cn-${video.id}">${cover ? "×" + video.cover.nov.toFixed(2) : video.got ? "已计入" : "封面未开"}</em></button>
          <button class="stat hot${cover ? " flash" : ""}${coverGuide ? " tutorial-flash" : ""}" data-act="bump" data-stat="pop" data-vid="${video.id}" ${cover ? "" : "disabled"}>受欢迎 <b data-k="pop-${video.id}">${video.got ? video.got.pop : Math.round(s.pop)}</b><em data-k="cp-${video.id}">${cover ? "×" + video.cover.pop.toFixed(2) : video.got ? "已计入" : "封面未开"}</em></button>
          ${cover && !video.coverAi ? `<button class="stat wish" data-act="aicover" data-vid="${video.id}">${WISH}</button>` : ""}
        </div>
        <div class="note">${note}</div>
      </div>
    </article>`;
  }

  function mascot() {
    const ink = night() ? "#F4EFE6" : "#3A3E44";
    const cloth = night() ? "#6F8A78" : "#8EA396";
    const face = night() ? "#D5DDD4" : "#F3F1EC";
    return `<svg class="mascot" viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="58" rx="16" ry="4" fill="#1C2822" opacity=".18"/>
      <path d="M14 26c2-14 10-20 18-20s16 6 18 20v6H14z" fill="#F4F6F2"/>
      <rect x="18" y="32" width="28" height="20" rx="6" fill="${cloth}"/>
      <rect x="29" y="36" width="2" height="12" fill="#F4F6F2" opacity=".7"/>
      <circle cx="32" cy="24" r="11" fill="${face}"/>
      <path d="M25 23h5M34 23h5" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M27 30h10" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`;
  }

  function ensureMetrics() {
    let el = document.querySelector(".metrics");
    if (el) return;
    el = document.createElement("aside");
    el.className = "metrics";
    el.setAttribute("aria-label", "创作状态");
    el.innerHTML = `
      <div class="rail">
        <b>效率</b>
        <i class="rail-track"><i class="rail-fill"></i></i>
        <span data-k="eff-rail">— s</span>
        <i class="chev"></i>
      </div>
      <div class="card">
        <h2>创作状态</h2>
        <div class="row"><p><span>专注力</span><b>— / 30</b></p><i class="bar"><i class="fill focus"></i></i></div>
        <div class="row"><p><span>新颖度</span><b>— / 100</b></p><i class="bar"><i class="fill novel"></i></i></div>
        <div class="row"><p><span>受欢迎</span><b>— / 100</b></p><i class="bar"><i class="fill pop"></i></i></div>
        <div class="row"><p><span>效率</span><b data-k="eff">— s</b></p><i class="bar"><i class="fill eff"></i></i></div>
      </div>`;
    app.appendChild(el);
    let timer = 0;
    el.addEventListener("pointerenter", () => {
      clearTimeout(timer);
      el.classList.add("open");
    });
    el.addEventListener("pointerleave", () => {
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove("open"), 240);
    });
  }

  function ensureChat() {
    if (app.querySelector(".chat-btn")) return;
    const btn = document.createElement("button");
    btn.className = "chat-btn";
    btn.dataset.act = "chat";
    btn.setAttribute("aria-label", "攻略组总群");
    btn.innerHTML = `<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect x="2" y="4" width="15" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="8" y="10" width="16" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><i class="badge" hidden></i>`;
    const pop = document.createElement("div");
    pop.className = "chat-pop";
    pop.hidden = true;
    pop.innerHTML = `<header><div class="chat-id"><i></i><div><b>攻略组总群</b></div></div><button type="button" data-act="chat-x" aria-label="关闭" hidden>×</button></header><div class="chat-log"></div><form class="chat-compose"><input name="line" maxlength="80" placeholder="说点什么" autocomplete="off" /><button type="submit">发送</button></form>`;
    pop.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const input = ev.currentTarget.elements.line;
      const text = input.value;
      input.value = "";
      sayAsMo(text);
    });
    pop.querySelector("form").addEventListener("click", (ev) => ev.stopPropagation());
    app.appendChild(btn);
    app.appendChild(pop);
  }

  function sayAsMo(raw) {
    const text = String(raw || "").trim();
    if (!text) return;
    pushChat("莫", text);
    if (!state.gate || state.gateClosable) return;
    state.gateSpoke = true;
    if (state.rank > 3) {
      clearTimeout(state.scriptTimer);
      managerArrives();
    }
  }

  const RANK_NAMES = ["手快 的 打手", "安静 的 算师", "迟到 的 剪辑", "嘴硬 的 号主", "心软 的 校对", "冒失 的 轴党", "认真 的 打手", "散漫 的 剪辑", "温和 的 号主", "清醒 的 号主"];

  function beginScript() {
    if (state.scriptTimer || state.gateClosable) return;
    state.scriptTimer = setTimeout(scriptStep, 420);
  }

  function scriptStep() {
    if (!state.gate || state.gateClosable) return;
    const warm = [
      ["清醒 的 号主", "早。昨晚那条我又刷到了，评论区还在吵。"],
      ["挑剔 的 校对", "标题改了三回，还是觉得空。"],
      ["熬夜 的 轴党", "封面别再压那么黑了。"],
    ];
    if (state.rank < warm.length) {
      pushChat(warm[state.rank][0], warm[state.rank][1]);
      state.rank += 1;
      state.scriptTimer = setTimeout(scriptStep, 900);
      return;
    }
    if (state.rank === warm.length) {
      pushChat("稳重 的 组长", "@全体成员 欢迎今天新进组的成员 @莫 进了群大家都是一家人了");
      state.rank += 1;
      state.scriptTimer = setTimeout(scriptStep, 1100);
      return;
    }
    const sent = state.rank - warm.length - 1;
    if (state.gateSpoke || sent >= 15) {
      managerArrives();
      return;
    }
    pushChat(RANK_NAMES[sent % RANK_NAMES.length], "群地位-1");
    state.rank += 1;
    state.scriptTimer = setTimeout(scriptStep, 680);
  }

  function managerArrives() {
    if (state.gateClosable) return;
    state.gateClosable = true;
    clearTimeout(state.scriptTimer);
    pushChat("值班 的 管理", "好了新的一天又开始了，大家继续努力做视频吧。");
  }

  function renderChat() {
    ensureChat();
    const pop = app.querySelector(".chat-pop");
    const badge = app.querySelector(".chat-btn .badge");
    const log = pop.querySelector(".chat-log");
    pop.hidden = !state.chatOpen;
    if (!state.chatOpen && state.unread > 0) {
      badge.hidden = false;
      badge.textContent = String(state.unread);
    } else badge.hidden = true;
    const closer = pop.querySelector("[data-act='chat-x']");
    if (closer) closer.hidden = state.gate && !state.gateClosable;
    log.innerHTML = state.chat.length
      ? state.chat.map((item) => {
          const mine = item.name === "莫";
          const text = escapeChat(item.text).replace(/@全体成员|@莫/g, (mark) => `<em>${mark}</em>`);
          return `<div class="chat-line${mine ? " mine" : ""}"><i>${fruitFor(item.name)}</i><div><b>${escapeChat(item.name)}</b><span>${text}</span></div></div>`;
        }).join("")
      : `<p class="chat-empty">还没有人说话。</p>`;
    if (state.chatOpen) log.scrollTop = log.scrollHeight;
  }

  function offerHtml(label, tint, attrs, extra) {
    return `<div class="offer${extra ? " " + extra : ""}" style="--v:${tint}" ${attrs}><i></i><span>${label}</span></div>`;
  }

  function matColumn() {
    const items = [];
    state.videos.forEach((video) => {
      if (video.phase === "dead" || video.phase === "shipped" || video.fused) return;
      video.materials.filter((m) => !m.placed).forEach((m) => {
        const weak = m.yield < 0.99 ? ` ·${Math.round(m.yield * 100)}%` : "";
        items.push(offerHtml((m.ai ? WISH : m.title) + weak, video.color || "#8AA0B0", `data-drag="dock" data-mid="${m.id}" data-vid="${video.id}"`, state.tutorial === "drag-mat" ? "tutorial-flash" : ""));
      });
    });
    return `<section class="plate">
      <div class="plate-title">素材投稿</div>
      ${offerHtml(WISH, "#7e9a86", `data-drag="ai-mat"`, "wish")}
      <div class="offer-list">${items.join("") || `<p class="quiet">还没有人投稿</p>`}</div>
    </section>`;
  }

  function editColumn() {
    const items = [];
    state.videos.forEach((video) => {
      if (!(video.listing && video.listing.kind === "edit")) return;
      video.listing.bids.forEach((bid) => {
        items.push(offerHtml(bid.arch.title, video.color || "#8AA0B0", `data-drag="edit" data-mid="${bid.id}" data-vid="${video.id}"`, state.tutorial === "drag-edit" ? "tutorial-flash" : ""));
      });
    });
    return `<section class="plate">
      <div class="plate-title">剪辑</div>
      ${offerHtml(WISH, "#7e9a86", `data-drag="ai-edit"`, "wish")}
      <div class="offer-list">${items.join("") || `<p class="quiet">还没有剪辑来接</p>`}</div>
    </section>`;
  }

  function publishTags(got) {
    const earlier = state.videos.filter((video) => video.got && video.got !== got);
    const avgNov = (110 + earlier.reduce((sum, video) => sum + video.got.nov, 0)) / (earlier.length + 1);
    const avgPop = (110 + earlier.reduce((sum, video) => sum + video.got.pop, 0)) / (earlier.length + 1);
    const novelty = got.nov >= avgNov * 1.45
      ? { cls: "tag-praise", label: "好评如潮！" }
      : { cls: "tag-mixed", label: "褒贬不一" };
    const popular = got.pop >= avgPop * 1.22
      ? { cls: "tag-hot", label: "热度爆表！" }
      : { cls: "tag-flat", label: "热度平平" };
    return [novelty, popular];
  }

  function longestVideo() {
    const posts = state.shippedAll.length
      ? state.shippedAll
      : state.videos.filter((video) => video.got && video.phase === "shipped")
        .map((video) => ({ phrase: video.got.phrase, nov: video.got.nov, pop: video.got.pop, tags: (video.got.tags || []).map((tag) => tag.label) }));
    if (!posts.length) return null;
    const best = posts.reduce((a, b) => (b.phrase.length > a.phrase.length ? b : a));
    return { name: best.phrase, nov: best.nov, pop: best.pop, tags: best.tags };
  }

  function accountHtml() {
    const posts = state.videos.filter((video) => video.phase === "shipped" && video.got);
    const feed = posts.length
      ? posts.map((video) => {
        const tags = (video.got.tags || publishTags(video.got)).map((tag) => `<em class="tag-chip ${tag.cls}">${tag.label}</em>`).join("");
        return `<article class="post" style="--v:${video.color || "#8AA0B0"}"><i></i><div><b>${video.got.phrase}</b><span class="post-tags">${tags}</span><span>新颖 ${video.got.nov} · 受欢迎 ${video.got.pop}</span></div></article>`;
      }).join("")
      : `<div class="blank"><p>尚未发出</p></div>`;
    return `<section class="plate account"><div class="plate-title">视频发布情况</div><div class="feed">${feed}</div></section>`;
  }

  function heatHtml() {
    const heat = heatNow();
    const grade = heatGrade(heat);
    const lines = lineSet();
    const passAt = (lines.pass / lines.max) * 100;
    const overAt = (lines.over / lines.max) * 100;
    return `<section class="plate heat">
      <div class="heat-head"><div class="plate-title">当前热度</div><div class="heat-word ${grade.key}" data-k="heat-word">${grade.label}</div></div>
      <div class="heat-track">
        <i data-k="heat-fill" style="width:${Math.min(100, heat / lines.max * 100)}%"></i>
        <b class="node" style="left:${passAt}%"></b>
        <b class="node over" style="left:${overAt}%"></b>
      </div>
      <div class="heat-scale"><span style="left:${passAt}%">合格</span><span style="left:${overAt}%">超量</span></div>
    </section>`;
  }

  function paint() {
    const look = night() ? "night" : "day";
    if (document.body.className !== look) document.body.className = look;
    app.classList.add("frame");
    ensureMetrics();
    ensureChat();
    let bench = app.querySelector(".bench");
    if (!bench) {
      bench = document.createElement("div");
      bench.className = "bench";
      app.appendChild(bench);
    }
    const chips = state.inspirations.map((insp) => {
      const cls = insp.kind === "新颖" ? "nov" : insp.kind === "受欢迎" ? "pop" : "both";
      return `<button class="chip ${cls}${state.tutorial === "insp" ? " tutorial-flash" : ""}" data-act="start" data-id="${insp.id}">${inspLabel(insp)}<em>×${insp.mul.toFixed(2)}</em></button>`;
    }).join("");
    const working = state.videos.filter((video) => video.phase !== "shipped").map(videoHtml).join("");
    const remain = "剩余 " + Math.max(0, state.clock).toFixed(1) + " 秒";
    bench.innerHTML = `
      <div class="title-plate"><h1>发片  /  ${night() ? "夜晚" : "白天"}</h1></div>
      <div class="clock-plate" data-k="clock">${remain}</div>
      <div class="slot mat">${matColumn()}</div>
      <div class="slot edit">${editColumn()}</div>
      <div class="slot board">
        <section class="plate">
          <div class="insp"><span class="plate-title">灵感</span>${chips || `<span class="quiet">${state.spawnAt.length ? "下一条还在路上" : "这一班的灵感已经发完"}</span>`}</div>
          <div class="rows">${working || `<div class="empty">还没有片子。灵感到了就点它。</div>`}</div>
        </section>
      </div>
      <div class="slot account">${accountHtml()}</div>
      <div class="slot heat">${heatHtml()}</div>
      ${night() ? `<button class="bench-btn" data-act="handoff">收工</button>` : ""}
      ${modalHtml()}
    `;
    viewSig = signature();
  }

  function modalHtml() {
    return "";
  }

  function live() {
    const clock = document.querySelector("[data-k=clock]");
    if (clock) clock.textContent = "剩余 " + Math.max(0, state.clock).toFixed(1) + " 秒";
    const budget = shiftLen();
    const ratio = Math.max(0, Math.min(1, state.clock / budget));
    const effText = Math.max(0, state.clock).toFixed(1) + " s";
    const eff = document.querySelector("[data-k=eff]");
    const rail = document.querySelector("[data-k=eff-rail]");
    const railFill = document.querySelector(".rail-fill");
    const effFill = document.querySelector(".fill.eff");
    if (eff) eff.textContent = effText;
    if (rail) rail.textContent = effText;
    if (railFill) railFill.style.height = (ratio * 100) + "%";
    if (effFill) effFill.style.width = (ratio * 100) + "%";
    const heat = heatNow();
    const grade = heatGrade(heat);
    const word = document.querySelector("[data-k=heat-word]");
    const fill = document.querySelector("[data-k=heat-fill]");
    if (word) {
      word.textContent = grade.label;
      word.className = "heat-word " + grade.key;
    }
    if (fill) fill.style.width = Math.min(100, heat / lineSet().max * 100) + "%";
    state.videos.forEach((video) => {
      const s = shown(video);
      const nov = document.querySelector(`[data-k="nov-${video.id}"]`);
      const pop = document.querySelector(`[data-k="pop-${video.id}"]`);
      if (!video.got) {
        if (nov) nov.textContent = String(Math.round(s.nov));
        if (pop) pop.textContent = String(Math.round(s.pop));
      }
      const fuse = document.querySelector(`[data-k="fuse-${video.id}"]`);
      if (fuse && video.fused) {
        fuse.style.width = (video.fused.life * video.fused.share * 100) + "%";
      }
      if (video.phase === "cover") {
        const cn = document.querySelector(`[data-k="cn-${video.id}"]`);
        const cp = document.querySelector(`[data-k="cp-${video.id}"]`);
        if (cn) cn.textContent = "×" + video.cover.nov.toFixed(2);
        if (cp) cp.textContent = "×" + video.cover.pop.toFixed(2);
      }
      video.materials.forEach((m) => {
        const seg = document.querySelector(`[data-k="seg-${m.id}"]`);
        if (seg && m.placed) {
          seg.style.width = segWidth(video, m) + "%";
          if (m.status === "done") {
            seg.style.background = m.ai ? "#fff" : m.vivid;
            seg.className = m.ai ? "seg done ai" : "seg done";
          } else {
            seg.style.background = "";
            seg.className = "seg hatch";
          }
          if (video.phase === "mat" && !video.fused) {
            seg.dataset.drag = "seg";
            seg.dataset.mid = m.id;
            seg.dataset.vid = video.id;
          }
        }
        const dock = document.querySelector(`[data-k="dock-${m.id}"]`);
        if (dock) {
          const w = m.status === "work" ? (1 - m.remain / Math.max(0.2, m.duration)) * 100 : m.life * 100;
          dock.style.width = Math.max(0, w) + "%";
          if (m.status === "done") {
            dock.style.background = m.ai ? "#fff" : m.vivid;
            dock.style.opacity = "0.9";
          }
        }
      });
    });
  }

  function wipe() {
    const el = document.createElement("div");
    el.className = "wipe go";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 760);
  }

  function videoBy(id) { return state.videos.find((v) => v.id === id); }

  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || !state.play || state.gate || state.modal || state.leaving) return;
    ev.preventDefault();
    if (state.paused) closePause();
    else showPause();
  });

  app.addEventListener("click", (ev) => {
    const node = ev.target.closest("[data-act]");
    if (!node || node.disabled) return;
    arm();
    const act = node.dataset.act;
    if (act === "coach-next") {
      if (state.tutorial === "intro") {
        hideCoach();
        state.tutorial = "wait-insp";
        state.tutorialWait = 0;
      }
      return;
    }
    if (act === "chat") {
      if (state.gate && !state.play) {
        state.chatOpen = true;
        state.unread = 0;
        renderChat();
        return;
      }
      state.chatOpen = !state.chatOpen;
      if (state.chatOpen) state.unread = 0;
      renderChat();
      return;
    }
    if (act === "chat-x") {
      if (state.gate && !state.gateClosable) return;
      state.chatOpen = false;
      const start = state.gate && state.gateClosable;
      if (start) {
        state.gate = false;
        document.body.classList.remove("gate");
      }
      renderChat();
      if (start) beginTutorial();
      return;
    }
    if (act === "dusk-x") {
      closeDusk();
      return;
    }
    if (act === "retry") {
      retryDay();
      return;
    }
    if (act === "leave") {
      if (state.leaving) return;
      state.leaving = true;
      parent.postMessage({ type: "mo-result", token: node.dataset.token === "1", video: longestVideo() }, "*");
      return;
    }
    if (act === "pause-x") { closePause(); return; }
    if (act === "pause-quit") { closePause(); parent.postMessage({ type: "mo-quit" }, "*"); return; }
    if (state.modal) return;
    const video = node.dataset.vid ? videoBy(node.dataset.vid) : null;
    if (act === "handoff") handoff();
    if (act === "start") startVideo(node.dataset.id, ev.clientX, ev.clientY);
    if (act === "post" && video) post(video, node.dataset.kind, ev.clientX, ev.clientY);
    if (act === "take" && video) takeBid(video, node.dataset.bid, ev.clientX, ev.clientY);
    if (act === "takeai" && video) takeAi(video, ev.clientX, ev.clientY);
    if (act === "aicover" && video) aiCover(video, ev.clientX, ev.clientY);
    if (act === "ship" && video) {
      const card = node.closest(".video");
      const rect = card ? card.getBoundingClientRect() : null;
      ship(video);
      paint();
      if (rect && video.got) flyScores(rect, video.got);
      return;
    }
    if (act === "bump" && video) bump(video, node.dataset.stat);
    paint();
  });

  function flyScores(rect, got) {
    const banner = document.createElement("div");
    banner.className = "ship-banner";
    banner.textContent = got.phrase;
    banner.style.left = (rect.left + rect.width / 2) + "px";
    banner.style.top = Math.max(12, rect.top + 8) + "px";
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 1700);
    ["nov", "pop"].forEach((key) => {
      const vial = document.querySelector(`[data-k="vial-${key}"]`);
      if (!vial) return;
      const to = vial.getBoundingClientRect();
      const el = document.createElement("div");
      el.className = "fly " + key;
      el.textContent = "+" + got[key];
      const x = rect.left + rect.width * (key === "nov" ? 0.32 : 0.62);
      const y = rect.top + rect.height * 0.42;
      el.style.left = x + "px";
      el.style.top = y + "px";
      document.body.appendChild(el);
      const dx = to.left + to.width / 2 - x;
      const dy = to.top + to.height * 0.45 - y;
      requestAnimationFrame(() => {
        el.style.transform = "translate(" + dx + "px," + dy + "px)";
        el.style.opacity = "0.05";
      });
      setTimeout(() => el.remove(), 860);
    });
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    if (acc > 0.16) {
      acc = 0;
      boil = (boil % 4) + 1;
      const noise = document.getElementById("boilNoise");
      if (noise) noise.setAttribute("seed", String(boil));
    }
    tick(dt);
    const next = signature();
    if (next !== viewSig) paint();
    else if (!state.modal) live();
    syncArrow();
    requestAnimationFrame(frame);
  }

  let drag = null;

  function trackVideo(x, y) {
    const node = document.elementFromPoint(x, y);
    const track = node && node.closest(".track");
    if (!track) return null;
    return videoBy(track.dataset.vid);
  }

  function pullMat(id) {
    for (let v = 0; v < state.videos.length; v += 1) {
      const list = state.videos[v].materials;
      const i = list.findIndex((m) => m.id === id);
      if (i >= 0) return { video: state.videos[v], m: list.splice(i, 1)[0] };
    }
    return null;
  }

  function placeMat(target, m, fromId, x, y) {
    if (!target || target.phase !== "mat" || target.fused) {
      puff("这条不收", x, y);
      return false;
    }
    if (target.materials.filter((item) => item.placed && item !== m).length >= 4) {
      puff("装不下", x, y);
      return false;
    }
    if (fromId && fromId !== target.id) {
      m.yield = Math.max(0.35, m.yield * 0.72);
      puff("效力 " + Math.round(m.yield * 100) + "%", x, y);
    }
    m.placed = true;
    if (m.status === "wait") {
      m.status = "work";
      m.remain = m.duration;
    }
    if (!target.materials.includes(m)) target.materials.push(m);
    return true;
  }

  function ghostAt(x, y, label) {
    let ghost = document.getElementById("drag-ghost");
    if (!ghost) {
      ghost = document.createElement("div");
      ghost.id = "drag-ghost";
      ghost.className = "drag-ghost";
      document.body.appendChild(ghost);
    }
    ghost.textContent = label;
    ghost.style.left = x + "px";
    ghost.style.top = y + "px";
  }

  window.addEventListener("pointerdown", (ev) => {
    const node = ev.target.closest("[data-drag]");
    if (!node || state.modal) return;
    drag = {
      kind: node.dataset.drag,
      id: node.dataset.mid || "",
      from: node.dataset.vid,
      x: ev.clientX,
      y: ev.clientY,
      moved: false,
      label: (node.innerText || WISH).trim(),
    };
    ev.preventDefault();
  });

  window.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 6) drag.moved = true;
    if (!drag.moved) return;
    ghostAt(ev.clientX, ev.clientY, drag.label);
    document.querySelectorAll(".track.over").forEach((el) => el.classList.remove("over"));
    const node = document.elementFromPoint(ev.clientX, ev.clientY);
    const track = node && node.closest(".track");
    if (track) track.classList.add("over");
  });

  window.addEventListener("pointerup", (ev) => {
    if (!drag) return;
    const current = drag;
    drag = null;
    const ghost = document.getElementById("drag-ghost");
    if (ghost) ghost.remove();
    document.querySelectorAll(".track.over").forEach((el) => el.classList.remove("over"));
    if (!current.moved) return;
    const target = trackVideo(ev.clientX, ev.clientY);
    if (current.kind === "ai" || current.kind === "ai-mat") {
      const arch = aiArch("mat");
      if (!arch || !target || target.phase !== "mat" || target.fused) return;
      const job = spawnMaterial(target, arch, true);
      job.origin = target.id;
      job.yield = 1;
      if (!placeMat(target, job, target.id, ev.clientX, ev.clientY)) {
        target.materials = target.materials.filter((m) => m !== job);
      }
      paint();
      return;
    }
    if (current.kind === "ai-edit") {
      if (!target || target.phase !== "mat") return;
      const arch = aiArch("edit");
      if (!arch) return;
      beginEdit(target, arch, ev.clientX, ev.clientY, false);
      paint();
      return;
    }
    if (current.kind === "edit") {
      const src = videoBy(current.from);
      const bid = src && src.listing && src.listing.bids.find((item) => item.id === current.id);
      if (!bid || !target || target.phase !== "mat") return;
      const slow = (src.color || "") !== (target.color || "");
      if (!beginEdit(target, bid.arch, ev.clientX, ev.clientY, slow)) return;
      if (src !== target && src.listing) {
        src.listing.bids = src.listing.bids.filter((item) => item.id !== bid.id);
        if (!src.listing.queue.length && !src.listing.bids.length) src.listing = null;
      }
      paint();
      return;
    }
    if (current.kind === "seg") {
      const src = videoBy(current.from);
      const sitting = src && src.materials.find((m) => m.id === current.id);
      if (!sitting || !sitting.placed || !target || target.id === src.id) return;
      const pulled = pullMat(current.id);
      if (!pulled) return;
      if (!placeMat(target, pulled.m, src.id, ev.clientX, ev.clientY)) src.materials.push(pulled.m);
      paint();
      return;
    }
    const pulled = pullMat(current.id);
    if (!pulled) return;
    if (!target || !placeMat(target, pulled.m, pulled.video.id, ev.clientX, ev.clientY)) pulled.video.materials.push(pulled.m);
    else if (state.tutorial === "drag-mat") {
      hideCoach();
      state.tutorial = "wait-mat";
    }
    paint();
  });

  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    app.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
  }

  state.modal = null;
  planShift();
  window.addEventListener("resize", fit);
  fit();
  paint();
  renderChat();
  window.addEventListener("message", (event) => {
    if (event.data === "mo-cover") document.body.classList.add("mo-line");
    if (event.data === "mo-begin") {
      document.body.classList.remove("mo-line");
      beginScript();
    }
  });
  requestAnimationFrame(frame);
})();
