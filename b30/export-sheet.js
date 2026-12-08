(function (root) {
  const INK = "#1c1420";
  const PAPER = "#f3e6c8";
  const CREAM = "#fffdf7";
  const WINE = "#8c1f3a";
  const SUN = "#f5c518";
  const WOOD_TOP = "#c9844a";
  const WOOD_BOTTOM = "#8d5528";
  const SHORT = ["BAS", "ADV", "EXP", "MAS", "ULT"];
  const FILL = ["#46b86a", "#f5c518", "#e23d2a", "#6d28d9", "#1c1420"];
  const LABEL = ["#fffdf7", "#1c1420", "#fffdf7", "#fffdf7", "#fffdf7"];

  function loadImage(url) {
    return new Promise((resolve) => {
      if (!url) {
        resolve(null);
        return;
      }
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = url;
    });
  }

  function loadFirst(source) {
    const urls = (Array.isArray(source) ? source : [source]).filter(Boolean);
    return urls.reduce((chain, url) => chain.then((image) => image || loadImage(url)), Promise.resolve(null));
  }

  function commas(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const parts = [];
    let word = "";
    Array.from(text || "").forEach((ch) => {
      if (ch === " " || ch === "　" || /[\u3000-\u9fff\u3040-\u30ff\uff00-\uffef]/.test(ch)) {
        if (word) parts.push(word);
        parts.push(ch);
        word = "";
      } else word += ch;
    });
    if (word) parts.push(word);
    const lines = [];
    let line = "";
    const push = (value) => { if (value) lines.push(value); };
    parts.forEach((part) => {
      if (ctx.measureText(part).width > maxWidth) {
        push(line.replace(/[ \u3000]+$/g, ""));
        line = "";
        Array.from(part).forEach((ch) => {
          if (line && ctx.measureText(line + ch).width > maxWidth) {
            push(line);
            line = ch;
          } else line += ch;
        });
        return;
      }
      if (line && ctx.measureText(line + part).width > maxWidth) {
        push(line.replace(/[ \u3000]+$/g, ""));
        line = part === " " || part === "　" ? "" : part;
      } else line += part;
    });
    push(line.replace(/[ \u3000]+$/g, ""));
    if (lines.length <= maxLines) return lines;
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = (last || "") + "…";
    return kept;
  }

  function contain(ctx, image, x, y, w, h) {
    const scale = Math.min(w / image.width, h / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function cover(ctx, image, x, y, w, h) {
    const scale = Math.max(w / image.width, h / image.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
  }

  function box(ctx, x, y, w, h, line, shadow, shadowColor) {
    if (shadow) {
      ctx.fillStyle = shadowColor;
      ctx.fillRect(x + shadow, y + shadow, w, h);
    }
    ctx.fillStyle = CREAM;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.strokeRect(x + line / 2, y + line / 2, w - line, h - line);
  }

  async function draw(options) {
    const scale = options.scale || 2;
    const cards = options.cards || [];
    const cols = 5;
    const rows = Math.max(1, Math.ceil(cards.length / cols));
    const width = 1600;
    const pad = 26;
    const headerH = 148;
    const cardH = 142;
    const gap = 10;
    const height = 22 + headerH + 14 + rows * cardH + (rows - 1) * gap + 28;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.textBaseline = "top";

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, width, height);
    const wood = ctx.createLinearGradient(0, height - 16, 0, height);
    wood.addColorStop(0, WOOD_TOP);
    wood.addColorStop(1, WOOD_BOTTOM);
    ctx.fillStyle = wood;
    ctx.fillRect(0, height - 16, width, 16);

    const portrait = await loadImage(options.portrait);
    const jackets = await Promise.all(cards.map((card) => loadFirst(card.jacket)));
    if (document.fonts && document.fonts.load) {
      await document.fonts.load('54px "ZCOOL KuaiLe"');
      await document.fonts.load('700 16px "Noto Serif SC"');
      await document.fonts.load('900 22px "Noto Serif SC"');
    }

    box(ctx, pad, 22, width - pad * 2, headerH, 4, 8, "rgba(28, 20, 32, 0.18)");
    const frame = 124;
    const frameX = pad + 16;
    const frameY = 22 + (headerH - frame) / 2;
    ctx.save();
    ctx.translate(frameX + frame / 2, frameY + frame / 2);
    ctx.rotate(-2.5 * Math.PI / 180);
    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(-frame / 2, -frame / 2, frame, frame);
    if (portrait) contain(ctx, portrait, -frame / 2, -frame / 2, frame, frame);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(-frame / 2 + 2, -frame / 2 + 2, frame - 4, frame - 4);
    ctx.restore();

    const rateW = 210;
    const rateH = 112;
    const rateX = width - pad - 16 - rateW;
    const rateY = 22 + (headerH - rateH) / 2;
    box(ctx, rateX, rateY, rateW, rateH, 4, 5, WINE);
    ctx.fillStyle = WINE;
    ctx.font = '13px "Noto Serif SC", serif';
    ctx.textAlign = "right";
    ctx.fillText("综合 RATING", rateX + rateW - 16, rateY + 16);
    ctx.font = '64px "ZCOOL KuaiLe", sans-serif';
    ctx.fillText(options.rating, rateX + rateW - 14, rateY + 34);
    ctx.textAlign = "left";

    const nameX = frameX + frame + 22;
    const nameMax = rateX - nameX - 18;
    let nameSize = 54;
    ctx.font = nameSize + 'px "ZCOOL KuaiLe", sans-serif';
    while (nameSize > 28 && ctx.measureText(options.name).width > nameMax) {
      nameSize -= 2;
      ctx.font = nameSize + 'px "ZCOOL KuaiLe", sans-serif';
    }
    ctx.fillStyle = INK;
    ctx.fillText(options.name, nameX, 22 + 28);
    ctx.fillStyle = WINE;
    ctx.font = '16px "Noto Serif SC", serif';
    ctx.fillText("全曲混合 " + options.label + "　·　莫特奈利斯", nameX, 22 + 28 + nameSize + 8);

    const gridX = pad;
    const gridY = 22 + headerH + 14;
    const cardW = (width - pad * 2 - gap * (cols - 1)) / cols;
    cards.forEach((card, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = gridX + col * (cardW + gap);
      const y = gridY + row * (cardH + gap);
      box(ctx, x, y, cardW, cardH, 3, 3, "rgba(28, 20, 32, 0.16)");

      const jacket = jackets[index];
      const jx = x + 8;
      const jy = y + 24;
      ctx.fillStyle = "#efe6d2";
      ctx.fillRect(jx, jy, 92, 92);
      if (jacket) {
        ctx.imageSmoothingQuality = "low";
        cover(ctx, jacket, jx, jy, 92, 92);
        ctx.imageSmoothingQuality = "high";
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.strokeRect(jx + 1.5, jy + 1.5, 89, 89);

      const textX = jx + 100;
      const textW = x + cardW - 10 - textX;
      ctx.fillStyle = INK;
      ctx.font = '700 14px "Noto Serif SC", serif';
      const lines = wrapLines(ctx, card.title, textW, 2);
      lines.forEach((line, lineIndex) => ctx.fillText(line, textX, y + 10 + lineIndex * 18));
      ctx.font = '900 22px "Noto Serif SC", serif';
      ctx.fillText(commas(card.score), textX, y + 52);

      const chart = card.chart >= 0 && card.chart <= 4 ? card.chart : 3;
      const pill = SHORT[chart] + " " + Number(card.constant).toFixed(1);
      ctx.font = '700 12px "Noto Serif SC", serif';
      const pillW = ctx.measureText(pill).width + 14;
      const pillY = y + cardH - 30;
      ctx.fillStyle = FILL[chart];
      ctx.fillRect(textX, pillY, pillW, 20);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(textX + 1, pillY + 1, pillW - 2, 18);
      ctx.fillStyle = LABEL[chart];
      ctx.fillText(pill, textX + 7, pillY + 3);
      ctx.fillStyle = WINE;
      ctx.font = '700 20px "Noto Serif SC", serif';
      ctx.textAlign = "right";
      ctx.fillText(Number(card.rating).toFixed(2), x + cardW - 10, pillY - 1);
      ctx.textAlign = "left";

      const badge = String(index + 1).padStart(2, "0");
      ctx.save();
      ctx.translate(x + 8, y + 6);
      ctx.rotate(-8 * Math.PI / 180);
      ctx.font = '14px "ZCOOL KuaiLe", sans-serif';
      const badgeW = ctx.measureText(badge).width + 10;
      ctx.fillStyle = SUN;
      ctx.fillRect(-2, -8, badgeW, 18);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(-1, -7, badgeW - 2, 16);
      ctx.fillStyle = INK;
      ctx.fillText(badge, 3, -6);
      ctx.restore();
    });
    return canvas;
  }

  root.ExportSheet = { draw };
})(typeof window !== "undefined" ? window : globalThis);
