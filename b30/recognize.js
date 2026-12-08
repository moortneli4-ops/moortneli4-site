(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.B30Read = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function chartRating(score, constant) {
    if (score == null || constant == null || !(constant > 0)) return null;
    let value = 0;
    if (score >= 1009000) value = constant + 2.15;
    else if (score >= 1007500) value = constant + 2 + (score - 1007500) / 10000;
    else if (score >= 1005000) value = constant + 1.5 + (score - 1005000) / 5000;
    else if (score >= 1000000) value = constant + 1 + (score - 1000000) / 10000;
    else if (score >= 975000) value = constant + (score - 975000) / 25000;
    else if (score >= 900000) value = constant - 5 + (score - 900000) / 15000;
    else if (score >= 800000) value = ((constant - 5) / 2) * ((score - 700000) / 100000);
    else if (score >= 500000) value = ((constant - 5) / 2) * ((score - 500000) / 300000);
    return value > 0 ? value : 0;
  }

  function gameRating(value) {
    if (value == null || !Number.isFinite(value)) return null;
    return Math.floor(value * 100 + 1e-6) / 100;
  }

  function prepareSongs(songs) {
    return songs.map((song) => {
      const d = BigInt("0x" + song.d);
      const h = BigInt("0x" + song.h);
      return {
        ...song,
        d0: Number(d & 0xffffffffn) >>> 0,
        d1: Number(d >> 32n) >>> 0,
        h0: Number(h & 0xffffffffn) >>> 0,
        h1: Number(h >> 32n) >>> 0,
      };
    });
  }

  function pop32(v) {
    v = v >>> 0;
    v = v - ((v >>> 1) & 0x55555555);
    v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
    v = (v + (v >>> 4)) & 0x0f0f0f0f;
    return (v * 0x01010101) >>> 24;
  }

  function morph(mask, w, h, radX, radY, dilate) {
    const out = new Uint8Array(mask.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let value = dilate ? 0 : 1;
        for (let dy = -radY; dy <= radY; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) {
            if (!dilate) value = 0;
            continue;
          }
          const row = yy * w;
          let stop = false;
          for (let dx = -radX; dx <= radX; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) {
              if (!dilate) {
                value = 0;
                stop = true;
                break;
              }
              continue;
            }
            const on = mask[row + xx];
            if (dilate && on) {
              value = 1;
              stop = true;
              break;
            }
            if (!dilate && !on) {
              value = 0;
              stop = true;
              break;
            }
          }
          if (stop && dilate) break;
          if (!dilate && !value) break;
        }
        out[y * w + x] = value;
      }
    }
    return out;
  }

  function closeThenOpen(mask, w, h) {
    const dilated = morph(mask, w, h, 3, 2, true);
    const closed = morph(dilated, w, h, 3, 2, false);
    const eroded = morph(closed, w, h, 1, 1, false);
    return morph(eroded, w, h, 1, 1, true);
  }

  function components(mask, w, h, minArea, minSide, maxSide) {
    const seen = new Uint8Array(mask.length);
    const boxes = [];
    const stack = [];
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i] || seen[i]) continue;
      stack.length = 0;
      stack.push(i);
      seen[i] = 1;
      let count = 0;
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      while (stack.length) {
        const p = stack.pop();
        count += 1;
        const x = p % w;
        const y = (p - x) / w;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (x > 0 && mask[p - 1] && !seen[p - 1]) {
          seen[p - 1] = 1;
          stack.push(p - 1);
        }
        if (x + 1 < w && mask[p + 1] && !seen[p + 1]) {
          seen[p + 1] = 1;
          stack.push(p + 1);
        }
        if (y > 0 && mask[p - w] && !seen[p - w]) {
          seen[p - w] = 1;
          stack.push(p - w);
        }
        if (y + 1 < h && mask[p + w] && !seen[p + w]) {
          seen[p + w] = 1;
          stack.push(p + w);
        }
      }
      if (count < minArea) continue;
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const ratio = bw / bh;
      const squareLike = bh >= minSide && bh <= maxSide && bw >= minSide && bw <= maxSide * 1.35 && ratio >= 0.7 && ratio <= 1.45;
      const cardLike = bh >= minSide && bh <= maxSide && ratio >= 1.7 && ratio <= 3.4 && bw <= maxSide * 3.2;
      if (!squareLike && !cardLike) continue;
      if (count / (bw * bh) < (cardLike ? 0.22 : 0.45)) continue;
      boxes.push([minX, minY, maxX + 1, maxY + 1]);
    }
    return boxes;
  }

  function cluster(values, tol) {
    const groups = [];
    values.slice().sort((a, b) => a - b).forEach((value) => {
      const last = groups[groups.length - 1];
      if (!last || value - last[last.length - 1] > tol) groups.push([value]);
      else last.push(value);
    });
    return groups.map((group) => group.reduce((sum, value) => sum + value, 0) / group.length);
  }

  function median(values) {
    const list = values.slice().sort((a, b) => a - b);
    return list[Math.floor(list.length / 2)];
  }

  function detectMenuGrid(rgba, width, height) {
    const mask = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      mask[i] = g > 140 && r < 130 && b < 150 && g > r + 40 && g > b + 25 ? 1 : 0;
    }
    const minSide = Math.max(4, Math.round(width * 0.012));
    const maxSide = Math.max(minSide + 2, Math.round(width * 0.05));
    const buttons = components(mask, width, height, minSide * minSide * 0.3, minSide, maxSide).map((box) => ({
      x: (box[0] + box[2]) / 2,
      y: (box[1] + box[3]) / 2,
    }));
    if (buttons.length < 20) return null;
    buttons.sort((a, b) => a.y - b.y);
    const rowTol = Math.max(6, Math.round(width * 0.02));
    const rows = [];
    buttons.forEach((button) => {
      const last = rows[rows.length - 1];
      if (last && Math.abs(button.y - last.y) <= rowTol) {
        last.buttons.push(button);
        last.y = last.buttons.reduce((sum, item) => sum + item.y, 0) / last.buttons.length;
      } else {
        rows.push({ y: button.y, buttons: [button] });
      }
    });
    const triples = rows.filter((row) => row.buttons.length === 3);
    if (triples.length < 8) return null;
    const xs = triples.flatMap((row) => row.buttons.map((button) => button.x)).sort((a, b) => a - b);
    const colTol = Math.max(12, Math.round(width * 0.07));
    const cols = [];
    xs.forEach((x) => {
      const last = cols[cols.length - 1];
      if (last && x - last.x <= colTol) {
        last.values.push(x);
        last.x = last.values.reduce((sum, value) => sum + value, 0) / last.values.length;
      } else cols.push({ x, values: [x] });
    });
    if (cols.length !== 3) return null;
    const pitchX = cols[1].x - cols[0].x;
    if (pitchX < width * 0.22 || pitchX > width * 0.42) return null;
    const ys = triples.map((row) => row.y).sort((a, b) => a - b);
    const steps = [];
    for (let i = 1; i < ys.length; i += 1) {
      const step = ys[i] - ys[i - 1];
      if (step > pitchX * 0.18 && step < pitchX * 0.7) steps.push(step);
    }
    if (steps.length < 6) return null;
    const pitchY = median(steps);
    const firstY = ys[0];
    const kept = rows.filter((row) => {
      if (row.y < firstY - pitchY * 0.45) return false;
      if (row.buttons.length < 2 || row.buttons.length > 3) return false;
      return row.buttons.every((button) => cols.some((col) => Math.abs(button.x - col.x) <= pitchX * 0.28));
    });
    if (kept.length < 10) return null;
    const side = Math.round(pitchY * 0.82);
    const cells = [];
    kept.forEach((row, ri) => {
      row.buttons.slice().sort((a, b) => a.x - b.x).forEach((button) => {
        let column = 0;
        let best = 1e9;
        cols.forEach((col, index) => {
          const dist = Math.abs(button.x - col.x);
          if (dist < best) {
            best = dist;
            column = index;
          }
        });
        const left = Math.round(button.x - pitchX * 0.88);
        const top = Math.round(button.y - side * 0.7);
        const box = [left, top, left + side, top + side];
        cells.push({
          row: ri,
          column,
          box,
          cx: left + side / 2,
          cy: top + side / 2,
          buttonX: button.x,
          buttonY: button.y,
          menu: true,
          cardBox: [left, top, Math.round(button.x + side * 0.2), top + side],
        });
      });
    });
    if (cells.length < 25 || cells.length > 55) return null;
    cells.sort((a, b) => a.row - b.row || a.column - b.column);
    const squared = applyReferenceSquare(cells);
    cells.forEach((cell) => {
      const top = cell.box[1];
      const sideNow = cell.box[2] - cell.box[0];
      const chart = menuChart(rgba, width, cell.box);
      cell.goldChart = chart;
      cell.pillLabel = PILL_LABEL[chart] || "";
      cell.scoreClip = [
        cell.box[2] + 2,
        Math.round(cell.buttonY - sideNow * 0.12),
        Math.max(cell.box[2] + 8, Math.round(cell.buttonX - sideNow * 0.28)),
        Math.min(height, Math.round(cell.buttonY + sideNow * 0.42)),
      ];
    });
    const count = cells.length;
    let kind = "unknown";
    if (count >= 25 && count <= 35) kind = "b30";
    else if (count >= 45 && count <= 55) kind = "b50";
    return {
      kind,
      side: squared || side,
      cells,
      columns: 3,
      rows: kept.length,
      menu: true,
    };
  }

  function menuChart(rgba, width, box) {
    const side = box[2] - box[0];
    const x0 = Math.min(width - 1, box[2] + 2);
    const x1 = Math.min(width, x0 + Math.max(6, Math.round(side * 0.52)));
    const y0 = Math.max(0, box[1] + Math.round(side * 0.18));
    const y1 = Math.min(y0 + Math.max(4, Math.round(side * 0.32)), box[1] + side);
    let purple = 0;
    let black = 0;
    let red = 0;
    let n = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const luma = (r + g + b) / 3;
        n += 1;
        if (luma < 96 && Math.max(r, g, b) - Math.min(r, g, b) < 36) black += 1;
        else if (b > r + 8 && b >= g && luma < 210) purple += 1;
        else if (r > g + 18 && r > b + 12 && r > 130 && luma < 230) red += 1;
      }
    }
    if (!n) return -1;
    if (black > n * 0.22 && black >= purple && black >= red) return 4;
    if (purple > n * 0.18 && purple >= red) return 3;
    if (red > n * 0.18) return 2;
    return -1;
  }

  function integralFrom(src, w, h) {
    const I = new Float64Array((w + 1) * (h + 1));
    const stride = w + 1;
    for (let y = 0; y < h; y++) {
      let run = 0;
      const row = y * w;
      const out = (y + 1) * stride;
      const prev = y * stride;
      for (let x = 0; x < w; x++) {
        run += src[row + x];
        I[out + x + 1] = I[prev + x + 1] + run;
      }
    }
    return I;
  }

  function rectSum(I, w, x0, y0, x1, y1) {
    const s = w + 1;
    return I[y1 * s + x1] - I[y0 * s + x1] - I[y1 * s + x0] + I[y0 * s + x0];
  }

  function cluster1d(values, minGap) {
    const sorted = values.slice().sort((a, b) => a - b);
    if (!sorted.length) return [];
    const groups = [[sorted[0]]];
    for (let i = 1; i < sorted.length; i++) {
      const g = groups[groups.length - 1];
      if (sorted[i] - g[g.length - 1] < minGap) g.push(sorted[i]);
      else groups.push([sorted[i]]);
    }
    return groups.map((g) => median(g));
  }

  function jacketBlobs(mask, width, height, minS, maxS) {
    const seen = new Uint8Array(mask.length);
    const blobs = [];
    const stack = [];
    const minArea = minS * minS * 0.32;
    for (let start = 0; start < mask.length; start++) {
      if (!mask[start] || seen[start]) continue;
      stack.length = 0;
      stack.push(start);
      seen[start] = 1;
      let n = 0;
      let sx = 0;
      let sy = 0;
      let minx = width;
      let maxx = 0;
      let miny = height;
      let maxy = 0;
      while (stack.length) {
        const p = stack.pop();
        const x = p % width;
        const y = (p / width) | 0;
        n += 1;
        sx += x;
        sy += y;
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
        const left = x > 0 ? p - 1 : -1;
        const right = x + 1 < width ? p + 1 : -1;
        const up = y > 0 ? p - width : -1;
        const down = y + 1 < height ? p + width : -1;
        if (left >= 0 && mask[left] && !seen[left]) { seen[left] = 1; stack.push(left); }
        if (right >= 0 && mask[right] && !seen[right]) { seen[right] = 1; stack.push(right); }
        if (up >= 0 && mask[up] && !seen[up]) { seen[up] = 1; stack.push(up); }
        if (down >= 0 && mask[down] && !seen[down]) { seen[down] = 1; stack.push(down); }
      }
      const bw = maxx - minx + 1;
      const bh = maxy - miny + 1;
      if (n < minArea || bw < minS || bh < minS || bw > maxS || bh > maxS) continue;
      const ar = bw / bh;
      if (ar < 0.62 || ar > 1.55) continue;
      blobs.push({ x: sx / n, y: sy / n, w: bw, h: bh, n });
    }
    return blobs;
  }

  function detectChunibotGrid(rgba, width, height) {
    if (width < 400 || height < 500) return null;
    const n = width * height;
    const luma = new Uint8Array(n);
    const lsq = new Float64Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const L = (rgba[p] * 299 + rgba[p + 1] * 587 + rgba[p + 2] * 114) / 1000;
      luma[i] = L;
      lsq[i] = L * L;
    }
    const IL = integralFrom(luma, width, height);
    const IQ = integralFrom(lsq, width, height);
    const rad = 3;
    const mask = new Uint8Array(n);
    const yTop = Math.round(height * 0.14);
    const yBot = Math.round(height * 0.97);
    for (let y = yTop; y < yBot; y++) {
      const ya = Math.max(0, y - rad);
      const yb = Math.min(height, y + rad + 1);
      for (let x = 0; x < width; x++) {
        const xa = Math.max(0, x - rad);
        const xb = Math.min(width, x + rad + 1);
        const area = (xb - xa) * (yb - ya);
        const mean = rectSum(IL, width, xa, ya, xb, yb) / area;
        const mean2 = rectSum(IQ, width, xa, ya, xb, yb) / area;
        const v = mean2 - mean * mean;
        const L = luma[y * width + x];
        if (v > 484 && L > 20 && L < 185) mask[y * width + x] = 1;
      }
    }
    const minS = width * 0.04;
    const maxS = width * 0.1;
    const blobs = jacketBlobs(mask, width, height, minS, maxS);
    if (blobs.length < 20) return null;
    const xs = cluster1d(blobs.map((b) => b.x), width * 0.08);
    const ys = cluster1d(blobs.map((b) => b.y), height * 0.045);
    if (xs.length !== 5) return null;
    const pitchX = median(xs.slice(1).map((x, i) => x - xs[i]));
    if (pitchX < width * 0.12 || pitchX > width * 0.28) return null;
    const yGaps = [];
    for (let i = 1; i < ys.length; i++) yGaps.push(ys[i] - ys[i - 1]);
    const smallY = yGaps.filter((g) => g < height * 0.12);
    if (smallY.length < 4) return null;
    const pitchY = median(smallY);
    if (pitchY < height * 0.04 || pitchY > height * 0.12) return null;
    let rows = ys.slice();
    let gapAt = 1;
    let gapMax = 0;
    for (let i = 1; i < rows.length; i += 1) {
      const g = rows[i] - rows[i - 1];
      if (g > gapMax) {
        gapMax = g;
        gapAt = i;
      }
    }
    const splitPoster = gapMax > pitchY * 1.45 && gapAt >= 4 && rows.length - gapAt >= 4;
    if (!splitPoster) {
      let best = [];
      let cur = [rows[0]];
      for (let i = 1; i < rows.length; i += 1) {
        const g = rows[i] - rows[i - 1];
        if (g > pitchY * 0.75 && g < pitchY * 1.35) cur.push(rows[i]);
        else {
          if (cur.length > best.length) best = cur.slice();
          cur = [rows[i]];
        }
      }
      if (cur.length > best.length) best = cur.slice();
      rows = best;
    }
    if (rows.length < 4 || rows.length > 11) return null;
    const splitAt = splitPoster ? gapAt : rows.length;
    const side = Math.round(median(blobs.map((b) => (b.w + b.h) / 2)));
    const cells = [];
    rows.forEach((cy, ri) => {
      xs.forEach((cx, ci) => {
        const x0 = Math.max(0, Math.round(cx - side / 2));
        const y0 = Math.max(0, Math.round(cy - side / 2));
        const x1 = Math.min(width, x0 + side);
        const y1 = Math.min(height, y0 + side);
        const posterClip = [
          x1 + 2,
          y0 + Math.round(side * 0.3),
          Math.min(width, x1 + Math.round(side * 1.85)),
          y0 + Math.round(side * 0.62),
        ];
        const cardClip = [
          Math.max(0, x1 - 6),
          y0 + Math.round(side * 0.12),
          Math.min(width, x1 + Math.round(side * 1.7)),
          y0 + Math.round(side * 0.78),
        ];
        cells.push({
          row: ri,
          column: ci,
          cx,
          cy,
          box: [x0, y0, x1, y1],
          section: splitPoster ? (ri < splitAt ? "b30" : "n20") : "",
          chunibot: splitPoster,
          ori: !splitPoster,
          cardRight: Math.min(width, x1 + Math.round(side * 2.2)),
          scoreClip: splitPoster ? posterClip : cardClip,
        });
      });
    });
    cells.forEach((cell) => {
      if (cell.chunibot) return;
      const box = cell.box;
      const side = box[2] - box[0];
      const x0 = box[0] + 4;
      const x1 = box[2] - 4;
      if (x1 - x0 < 20 || side < 24) return;
      let gap = -1;
      const floor = box[1] + Math.round(side * 0.62);
      for (let y = box[3] - 1; y >= floor; y -= 1) {
        let sum = 0;
        let sum2 = 0;
        const n = x1 - x0;
        for (let x = x0; x < x1; x += 1) {
          const p = (y * width + x) * 4;
          const tone = (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3;
          sum += tone;
          sum2 += tone * tone;
        }
        const mean = sum / n;
        const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
        if (std < 8 && mean > 210) {
          gap = y;
          break;
        }
      }
      if (gap < 0 || box[1] - (gap - side) < 4) return;
      const top = gap - side;
      if (top < 0) return;
      const dy = top - box[1];
      cell.box = [box[0], top, box[2], gap];
      cell.cy += dy;
      if (cell.scoreClip) cell.scoreClip = [cell.scoreClip[0], cell.scoreClip[1] + dy, cell.scoreClip[2], cell.scoreClip[3] + dy];
    });
    if (cells.length < 25) return null;
    const count = cells.length;
    let kind = "unknown";
    if (count >= 25 && count <= 35) kind = "b30";
    else if (count >= 45 && count <= 55) kind = "b50";
    return {
      kind,
      side,
      cells,
      columns: 5,
      rows: rows.length,
      chunibot: splitPoster,
      ori: !splitPoster,
    };
  }

  const ORI_DIGIT = {
    "0": ["000000000000","000000000000","000000000000","000111111000","001111111110","001110001110","111100001111","111000000111","111000000111","111000000111","111000000111","111000000111","111000000111","111100001111","111100001110","001111111110"],
    "2": ["000000000000","000000000000","000000000000","001111100000","111111111110","110000111111","000000011111","000000011111","000000011111","000000011111","000000111110","000000111000","000011111000","001111100000","111111000000","111111111111"],
    "3": ["000000000000","000000000000","000000000000","001111110000","111111111110","111000111111","000000001111","000000001111","000000111110","000000111110","000111111000","000000111111","000000001111","000000001111","110000001111","111111111111"],
    "4": ["000000000000","000000000000","000000000000","000001111110","000001111110","000111111110","001111111110","001110111110","111110111110","111110111110","111000111110","111000111110","111111111111","111111111111","000000111110","000000111110"],
    "5": ["000000000000","000000000000","000000000000","111111111111","111111111111","111100000000","111100000000","111110000000","111111111110","111111111110","111111111110","000000001111","000000000111","000000000111","110000011111","111111111110"],
    "6": ["000000000000","000000000000","000000000000","000111111110","001111111111","001110000000","111000000000","111000000000","111001111110","111001111110","111111001111","111000000111","111000000111","111100000111","001110001111","000111111110"],
    "7": ["000000000000","000000000000","000000000000","111111111111","111111111111","000000111100","000011111100","000011110000","001111110000","001111110000","001111000000","001111000000","111111000000","111111000000","111111000000","111100000000"],
    "8": ["000000000000","000000000000","000000000000","000111111000","001111111110","111100001110","111000000111","111100000110","001111111110","001111111110","001111111000","001111111110","111000001111","111000000111","111000000111","111111111111"],
    "9": ["000000000000","000000000000","000000000000","000111110000","001111111110","111000001110","111000000111","111000000111","111000001111","111000001111","111111111111","000111100111","000000000111","000000001111","001000011110","111111111100"],
  };

  function oriResize(bits, bw, bh, tw, th) {
    const grid = [];
    for (let y = 0; y < th; y += 1) {
      const y0 = Math.floor(y * bh / th);
      const y1 = Math.max(y0 + 1, Math.floor((y + 1) * bh / th));
      const row = [];
      for (let x = 0; x < tw; x += 1) {
        const x0 = Math.floor(x * bw / tw);
        const x1 = Math.max(x0 + 1, Math.floor((x + 1) * bw / tw));
        let sum = 0;
        let n = 0;
        for (let yy = y0; yy < y1; yy += 1) {
          for (let xx = x0; xx < x1; xx += 1) {
            sum += bits[yy * bw + xx] ? 1 : 0;
            n += 1;
          }
        }
        row.push(n && sum / n >= 0.45 ? 1 : 0);
      }
      grid.push(row);
    }
    return grid;
  }

  function oriSpans(ink, width, x0, y0, x1, y1) {
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 16 || bh < 8) return [];
    const col = new Float64Array(bw);
    const top = new Int16Array(bw);
    const bot = new Int16Array(bw);
    for (let i = 0; i < bw; i += 1) {
      top[i] = bh;
      bot[i] = -1;
    }
    for (let y = 0; y < bh; y += 1) {
      const row = (y0 + y) * width;
      for (let x = 0; x < bw; x += 1) {
        if (!ink[row + x0 + x]) continue;
        col[x] += 1;
        if (y < top[x]) top[x] = y;
        if (y > bot[x]) bot[x] = y;
      }
    }
    const spans = [];
    let x = 0;
    while (x < bw) {
      if (col[x] > bh * 0.28) {
        const start = x;
        while (x < bw && col[x] > bh * 0.14) x += 1;
        if (x - start >= 2) {
          let t = bh;
          let b = -1;
          for (let i = start; i < x; i += 1) {
            if (top[i] < t) t = top[i];
            if (bot[i] > b) b = bot[i];
          }
          if (b - t + 1 >= bh * 0.72 && t < bh * 0.35) spans.push([start, x]);
        }
      } else x += 1;
    }
    return spans;
  }

  function oriClassify(bits, bw, bh, thin) {
    if (thin || bw <= 3) return { ch: "1", err: 0.08 };
    const grid = oriResize(bits, bw, bh, 12, 16);
    let bestCh = "0";
    let bestErr = 1;
    let sixErr = 1;
    Object.keys(ORI_DIGIT).forEach((ch) => {
      const rows = ORI_DIGIT[ch];
      let diff = 0;
      for (let y = 0; y < 16; y += 1) {
        for (let x = 0; x < 12; x += 1) {
          const bit = rows[y][x] === "1" ? 1 : 0;
          if (grid[y][x] !== bit) diff += 1;
        }
      }
      const err = diff / 192;
      if (ch === "6") sixErr = err;
      if (err < bestErr) {
        bestErr = err;
        bestCh = ch;
      }
    });
    if (bestCh === "5" && bh <= 12 && sixErr < bestErr + 0.04 && bh > 1) {
      const yA = Math.floor(bh * 0.62);
      const xB = Math.max(1, Math.floor(bw * 0.4));
      let left = 0;
      let cells = 0;
      for (let y = yA; y < bh - 1; y += 1) {
        for (let x = 0; x < xB; x += 1) {
          cells += 1;
          if (bits[y * bw + x]) left += 1;
        }
      }
      if (cells && left / cells > 0.4) return { ch: "6", err: sixErr };
    }
    return { ch: bestCh, err: bestErr };
  }

  function oriDarkInk(rgba, width, height, x0, y0, x1, y1, rad = 6) {
    const ink = new Uint8Array(width * height);
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 16 || bh < 16) return ink;
    const luma = new Float64Array(bw * bh);
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < bw; x += 1) {
        const p = ((y0 + y) * width + (x0 + x)) * 4;
        luma[y * bw + x] = (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3;
      }
    }
    const stride = bw + 1;
    const integral = new Float64Array((bh + 1) * stride);
    for (let y = 0; y < bh; y += 1) {
      let row = 0;
      for (let x = 0; x < bw; x += 1) {
        row += luma[y * bw + x];
        integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + row;
      }
    }
    for (let y = 0; y < bh; y += 1) {
      const ya = Math.max(0, y - rad);
      const yb = Math.min(bh, y + rad + 1);
      for (let x = 0; x < bw; x += 1) {
        const xa = Math.max(0, x - rad);
        const xb = Math.min(bw, x + rad + 1);
        const mean = (
          integral[yb * stride + xb]
          - integral[ya * stride + xb]
          - integral[yb * stride + xa]
          + integral[ya * stride + xa]
        ) / ((xb - xa) * (yb - ya));
        if (luma[y * bw + x] < mean - 26) ink[(y0 + y) * width + x0 + x] = 1;
      }
    }
    return ink;
  }

  function oriLineHeight(ink, width, x0, x1, y0, y1) {
    const bw = Math.max(1, x1 - x0);
    let best = 0;
    let run = 0;
    for (let y = y0; y < y1; y += 1) {
      let n = 0;
      const row = y * width;
      for (let x = x0; x < x1; x += 1) if (ink[row + x]) n += 1;
      if (n >= bw * 0.08) run += 1;
      else {
        if (run > best) best = run;
        run = 0;
      }
    }
    if (run > best) best = run;
    return best;
  }

  function oriBoldBand(ink, width, x0, x1, y0, y1) {
    const bw = Math.max(1, x1 - x0);
    const rows = [];
    for (let y = y0; y < y1; y += 1) {
      let n = 0;
      const row = y * width;
      for (let x = x0; x < x1; x += 1) if (ink[row + x]) n += 1;
      rows.push(n);
    }
    const gate = bw * 0.15;
    let best = 0;
    let bestPeak = 0;
    let run = 0;
    let peak = 0;
    const finish = () => {
      if (run >= 9 && run <= 12 && peak > bestPeak) {
        best = run;
        bestPeak = peak;
      }
      run = 0;
      peak = 0;
    };
    rows.forEach((n) => {
      if (n >= gate) {
        run += 1;
        if (n > peak) peak = n;
      } else finish();
    });
    finish();
    return best;
  }

  function oriNormalizeScore(text) {
    let next = text;
    if (next.length === 7 && next[6] === "1" && Number(next.slice(0, 6)) >= 900000) next = next.slice(0, 6);
    else if (next.length === 7 && next[0] === "0" && Number(next.slice(1)) >= 900000) next = next.slice(1);
    else if (next.length === 7 && next[0] !== "1") next = "1" + next.slice(1);
    const value = /^\d{6,7}$/.test(next) ? Number(next) : null;
    if (!(value >= 900000 && value <= 1010000)) return null;
    return { text: next, score: value };
  }

  function readOriScore(rgba, width, height, clip) {
    if (!clip) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    const x0 = Math.max(0, clip[0]);
    const x1 = Math.min(width, clip[2]);
    const searchTop = Math.max(0, clip[1]);
    const searchBot = Math.min(height, clip[3]);
    const bright = new Uint8Array(width * height);
    for (let y = searchTop; y < searchBot; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
        if (mx > 170) bright[y * width + x] = 1;
      }
    }
    const clipH = searchBot - searchTop;
    const rad = clipH > 70 ? Math.max(6, Math.round(clipH * 0.12)) : 6;
    const masks = [bright, oriDarkInk(rgba, width, height, x0, searchTop, x1, searchBot, rad)];
    const measured = oriLineHeight(masks[1], width, x0, x1, searchTop, searchBot);
    const bold = oriBoldBand(masks[1], width, x0, x1, searchTop, searchBot);
    const win = clipH > 70 && measured >= 20 && measured <= clipH * 0.6
      ? Math.min(measured, clipH - 1)
      : clipH < 44 && measured > 12 && bold >= 9 && bold <= 12
        ? bold
        : measured >= 8 && measured <= 12
          ? measured
          : 15;
    const speck = Math.round(3 * win / 15);
    const gapMin = Math.round(4 * win / 15);
    const oneCut = Math.max(3, Math.round(win * 0.22));
    let best = null;
    const near = [];
    const alts = [];
    masks.forEach((ink, maskIndex) => {
    if (maskIndex === 1 && best && best.score != null) return;
    for (let y = searchTop; y + win <= searchBot; y += 1) {
      let spans = oriSpans(ink, width, x0, y, x1, y + win);
      while (spans.length > 7 && spans[0][0] <= speck && spans[1][0] - spans[0][1] >= gapMin) spans.shift();
      if (win < 15 && spans.length >= 6) {
        const body = spans.filter((span) => {
          let top = win;
          let bot = -1;
          for (let yy = 0; yy < win; yy += 1) {
            for (let xx = span[0]; xx < span[1]; xx += 1) {
              if (!ink[(y + yy) * width + x0 + xx]) continue;
              if (yy < top) top = yy;
              if (yy > bot) bot = yy;
            }
          }
          const tall = bot - top + 1;
          return !(top > win * 0.35 && tall < win * 0.75);
        });
        if (body.length >= 6 && body.length < spans.length) spans = body;
      }
      if (maskIndex === 1 && spans.length > 7) {
        const body = spans.filter((span) => {
          const gw = span[1] - span[0];
          if (gw > Math.round(4 * win / 15)) return true;
          let top = win;
          let bot = -1;
          for (let yy = 0; yy < win; yy += 1) {
            for (let xx = span[0]; xx < span[1]; xx += 1) {
              if (!ink[(y + yy) * width + x0 + xx]) continue;
              if (yy < top) top = yy;
              if (yy > bot) bot = yy;
            }
          }
          return !(top === 0 && bot >= win - 1);
        });
        if (body.length >= 6 && body.length < spans.length) spans = body;
      }
      const rawCount = spans.length;
      if (rawCount < 6 || rawCount > 8) continue;
      const groups = rawCount === 8 ? [spans.slice(0, 7), spans.slice(1)] : [rawCount > 7 ? spans.slice(spans.length - 7) : spans];
      groups.forEach((group) => {
      const widths = group.map((span) => span[1] - span[0]);
      const ordered = widths.slice().sort((a, b) => a - b);
      const mid = ordered[ordered.length >> 1];
      if (mid >= (win >= 15 ? Math.max(5, Math.round(win * 0.28)) : Math.max(3, Math.round(win * 0.28)))) {
      const thinCut = Math.max(oneCut, mid * 0.4);
      let text = "";
      let worst = 0;
      const digits = [];
      group.forEach((span) => {
        const gw = span[1] - span[0];
        const bits = new Uint8Array(win * gw);
        for (let yy = 0; yy < win; yy += 1) {
          for (let xx = 0; xx < gw; xx += 1) bits[yy * gw + xx] = ink[(y + yy) * width + x0 + span[0] + xx];
        }
        const read = oriClassify(bits, gw, win, gw <= thinCut);
        text += read.ch;
        digits.push(read);
        if (read.err > worst) worst = read.err;
      });
      const raw = text;
      const normalized = oriNormalizeScore(raw);
      if (!normalized) {
        const rest = widths.slice(1).sort((a, b) => a - b);
        const midRest = rest.length ? rest[rest.length >> 1] : 99;
        if ((raw[0] === "4" || raw[0] === "5") && raw.length === 7 && widths[0] + 2 <= midRest) {
          const trimmed = oriNormalizeScore(raw.slice(1));
          if (trimmed) alts.push({ score: trimmed.score, text: trimmed.text, error: worst, y });
        }
        if (raw[0] === "5" && raw.length >= 6 && raw.length <= 7) {
          const flipped = oriNormalizeScore("9" + raw.slice(1));
          if (flipped) alts.push({ score: flipped.score, text: flipped.text, error: worst, y });
        }
      }
      const textNow = normalized ? normalized.text : raw;
      const score = normalized ? normalized.score : null;
      text = textNow;
      const spread = win < 15 ? digits.reduce((sum, digit) => sum + digit.err, 0) / digits.length : worst;
      const countPenalty = rawCount === 7 ? 0 : (win < 15 ? 0.1 : 0.15);
      const rank = (score == null ? 3 : 0) + (score != null && score < 1000000 ? 0.05 : 0) + countPenalty + spread;
      if (score != null) {
        const hit = {
          rank,
          score,
          text,
          error: worst,
          y,
          digits,
          band: { x: x0, y, w: x1 - x0, h: win },
          tightAlts: [],
        };
        near.push(hit);
        if (!best || rank < best.rank) best = hit;
      }
      }
      });
    }
    });
    if (best) {
    const close = near.filter((item) => {
      if (Math.abs(item.y - best.y) > Math.max(2, Math.round(win * 0.14)) || item.rank >= best.rank + 0.12 || item.digits.length !== best.text.length) return false;
      let diff = 0;
      for (let i = 0; i < item.text.length; i += 1) if (item.text[i] !== best.text[i]) diff += 1;
      return diff <= 1;
    });
    if (close.length > 1) {
      let text = "";
      let worst = 0;
      for (let i = 0; i < best.text.length; i += 1) {
        let pick = best.digits[i].ch;
        let err = best.digits[i].err;
        close.forEach((item) => {
          const digit = item.digits[i];
          if (digit.err < err) {
            err = digit.err;
            pick = digit.ch;
          }
        });
        text += pick;
        if (err > worst) worst = err;
      }
      if (text.length === 7 && text[6] === "1" && Number(text.slice(0, 6)) >= 900000) text = text.slice(0, 6);
      else if (text.length === 7 && text[0] === "0" && Number(text.slice(1)) >= 900000) text = text.slice(1);
      else if (text.length === 7 && text[0] !== "1") text = "1" + text.slice(1);
      const value = /^\d{6,7}$/.test(text) ? Number(text) : null;
      if (value >= 900000 && value <= 1010000) {
        best.score = value;
        best.text = text;
        best.error = worst;
      }
    }
    }
    let alt = null;
    alts.forEach((item) => {
      if (!alt || item.error < alt.error) alt = item;
    });
    if (alt && (!best || alt.error + 0.04 < best.error)) {
      best = {
        rank: alt.error,
        score: alt.score,
        text: alt.text,
        error: alt.error,
        y: alt.y,
        digits: [],
        band: { x: x0, y: alt.y, w: x1 - x0, h: win },
        tightAlts: [],
      };
    }
    if (!best) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    return best;
  }

  function detectOriGrid(rgba, width, height) {
    if (width < 500 || height < 520) return null;
    const yA = Math.round(height * 0.42);
    const yB = Math.round(height * 0.92);
    const samples = [];
    for (let y = yA; y < yB; y += 7) {
      for (let x = 0; x < width; x += 7) {
        const p = (y * width + x) * 4;
        samples.push((rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3);
      }
    }
    samples.sort((a, b) => a - b);
    if (!samples.length || samples[samples.length >> 1] > 72) return null;
    const y0 = Math.round(height * 0.3);
    const y1 = Math.round(height * 0.96);
    const edge = new Float64Array(width);
    const rowsN = Math.max(1, y1 - y0);
    for (let y = y0; y < y1; y += 1) {
      for (let x = 1; x < width; x += 1) {
        const p = (y * width + x) * 4;
        const q = p - 4;
        const a = (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3;
        const b = (rgba[q] + rgba[q + 1] + rgba[q + 2]) / 3;
        edge[x] += Math.abs(a - b);
      }
    }
    let edgeMax = 0;
    for (let x = 0; x < width; x += 1) {
      edge[x] /= rowsN;
      if (edge[x] > edgeMax) edgeMax = edge[x];
    }
    if (edgeMax < 12) return null;
    const peaks = [];
    const minSep = Math.round(width * 0.1);
    for (let x = 2; x < width - 2; x += 1) {
      if (edge[x] < edgeMax * 0.62) continue;
      if (edge[x] < edge[x - 1] || edge[x] < edge[x + 1]) continue;
      if (peaks.some((peak) => Math.abs(peak.x - x) < minSep)) continue;
      peaks.push({ x, v: edge[x] });
    }
    peaks.sort((a, b) => a.x - b.x);
    const hint = width / 5.3;
    let columns = null;
    let pitch = 0;
    for (let i = 0; i <= peaks.length - 5; i += 1) {
      const slice = peaks.slice(i, i + 5);
      const gaps = [];
      for (let k = 1; k < 5; k += 1) gaps.push(slice[k].x - slice[k - 1].x);
      const gapPitch = median(gaps);
      if (gapPitch < hint * 0.78 || gapPitch > hint * 1.22) continue;
      const lo = Math.min.apply(null, gaps);
      const hi = Math.max.apply(null, gaps);
      if (hi / lo > 1.16) continue;
      const energy = slice.reduce((sum, peak) => sum + peak.v, 0);
      if (!columns || energy > columns.energy) {
        columns = { energy, xs: slice.map((peak) => peak.x) };
        pitch = gapPitch;
      }
    }
    if (!columns) return null;
    const ink = new Uint8Array(width * height);
    const scanTop = Math.round(height * 0.26);
    const scanBot = Math.round(height * 0.97);
    for (let y = scanTop; y < scanBot; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
        if (mx > 170) ink[y * width + x] = 1;
      }
    }
    const hits = [];
    columns.xs.forEach((left, column) => {
      const xa = Math.round(left + pitch * 0.39);
      const xb = Math.min(width - 1, Math.round(left + pitch * 1.01));
      let y = scanTop;
      while (y < scanBot) {
        let rowInk = 0;
        for (let x = xa; x < xb; x += 1) rowInk += ink[y * width + x];
        const frac = rowInk / Math.max(1, xb - xa);
        if (frac > 0.16) {
          const start = y;
          while (y < scanBot) {
            let n = 0;
            for (let x = xa; x < xb; x += 1) n += ink[y * width + x];
            if (n / Math.max(1, xb - xa) <= 0.07) break;
            y += 1;
          }
          const bh = y - start;
          if (bh >= 10 && bh <= 32) {
            const useH = Math.min(15, bh);
            const spans = oriSpans(ink, width, xa, start, xb, start + useH);
            if (spans.length >= 6 && spans.length <= 8) {
              const widths = spans.map((span) => span[1] - span[0]).sort((a, b) => a - b);
              if (widths[widths.length >> 1] >= 5) hits.push({ column, y: start, xa, xb });
            }
          }
        } else y += 1;
      }
    });
    if (hits.length < 16) return null;
    const ys = hits.map((hit) => hit.y).sort((a, b) => a - b);
    const groups = [];
    ys.forEach((y) => {
      const last = groups[groups.length - 1];
      if (last && y - last[last.length - 1] < pitch * 0.28) last.push(y);
      else groups.push([y]);
    });
    const rowCenters = groups.filter((group) => group.length >= 3).map((group) => median(group));
    if (rowCenters.length < 4 || rowCenters.length > 8) return null;
    const side = Math.round(pitch * 0.36);
    const cells = [];
    rowCenters.forEach((cy, row) => {
      columns.xs.forEach((left, column) => {
        const near = hits.filter((hit) => hit.column === column && Math.abs(hit.y - cy) < pitch * 0.28);
        const band = near.length ? near[0] : null;
        const scoreY = band ? band.y : Math.round(cy);
        const xa = band ? band.xa : Math.round(left + pitch * 0.34);
        const xb = band ? band.xb : Math.min(width - 1, Math.round(left + pitch * 0.96));
        const jx = Math.max(0, Math.round(left + pitch * 0.04));
        const jy = Math.max(0, scoreY - Math.round(side * 0.24));
        cells.push({
          row,
          column,
          box: [jx, jy, Math.min(width, jx + side), Math.min(height, jy + side)],
          ori: true,
          cardRight: xb,
          scoreClip: [xa, Math.max(0, scoreY - 8), xb, Math.min(height, scoreY + 24)],
        });
      });
    });
    const count = cells.length;
    if (count < 18) return null;
    let kind = "unknown";
    if (count >= 18 && count <= 24) kind = "b20";
    else if (count >= 25 && count <= 35) kind = "b30";
    return {
      kind,
      side,
      cells,
      columns: 5,
      rows: rowCenters.length,
      ori: true,
    };
  }


  const BOARD_DIGIT = {
    "0": ["000111111100","000111111100","001111111110","001111111110","111111011110","111100001111","111100001111","111100001111","111100001111","111100001111","111100001111","111100001111","001110001110","001111111110","001111111110","000111111100"],
    "2": ["001111111000","001111111000","111111111110","111111111111","111110001111","111000001111","001000001111","000000001111","000000111110","000001111110","000001111000","000001000000","111111110000","111111111111","111111111111","111111111111"],
    "3": ["001111111000","001111111000","111111111110","111111111110","111100001111","000000001110","000000001110","000001111110","000001111110","000001111110","000000001111","000000001111","110110000110","111111111111","111111111110","001111111000"],
    "4": ["000000111110","000000111110","000011111110","000011111110","000011111110","000111111110","001111011110","001111011110","001100011110","111111111111","111111111111","111111111111","000000011110","000000011110","000000011110","000000011110"],
    "5": ["111111111110","111111111110","111111111110","111111111110","111110000000","111111111000","111111111000","111111111110","111110001111","001110001111","000000001111","000000001111","111110001110","111111111110","001111111110","000111111000"],
    "6": ["000111111100","000111111100","001111111110","001111111110","111110001110","111101111100","111111111110","111111111110","111110001111","111110001111","111000001111","001000001110","111110001111","001111111110","001111111110","000111111000"],
    "7": ["111111111110","111111111110","111111111110","000000111100","000000111100","000000111100","000000111000","000011110000","000001100000","000001100000","000011000000","001111000000","001111000011","001111000011","000000000011","000000000010"],
    "8": ["001111111110","001111111110","111111111111","111111111111","111110001111","111110001111","001110001110","001111111000","001111111110","111111111111","111110001111","111110001111","111000000111","111111111111","111111111111","001111111000"],
    "9": ["001111111000","001111111000","111111111110","111111111110","111110001111","111000001111","111000001111","111110001111","111111111111","111111111111","001111001111","001000001111","111110001111","111111111110","111111111110","000111111000"],
  };

  function boardNorm(bits, bw, bh) {
    const grid = [];
    for (let y = 0; y < 16; y += 1) {
      const y0 = Math.floor(y * bh / 16);
      const y1 = Math.max(y0 + 1, Math.floor((y + 1) * bh / 16));
      const row = [];
      for (let x = 0; x < 12; x += 1) {
        const x0 = Math.floor(x * bw / 12);
        const x1 = Math.max(x0 + 1, Math.floor((x + 1) * bw / 12));
        let sum = 0;
        let n = 0;
        for (let yy = y0; yy < y1 && yy < bh; yy += 1) {
          for (let xx = x0; xx < x1 && xx < bw; xx += 1) {
            sum += bits[yy * bw + xx] ? 1 : 0;
            n += 1;
          }
        }
        row.push(n && sum / n >= 0.4 ? 1 : 0);
      }
      grid.push(row);
    }
    return grid;
  }

  function boardClassify(bits, bw, bh) {
    const narrow = bh < 16 ? 5 : Math.max(5, Math.round(bh * 0.45));
    if (bw <= narrow) return "1";
    const stemRows = Math.max(1, Math.floor(bh * 0.6));
    let minX = bw;
    let maxX = -1;
    for (let y = 0; y < stemRows; y += 1) {
      for (let x = 0; x < bw; x += 1) {
        if (!bits[y * bw + x]) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    const stemLimit = bh < 16 ? 4 : Math.max(4, Math.round(bh * 0.35));
    if (maxX >= 0 && maxX - minX <= stemLimit && bw <= bh * 0.7) return "1";
    if (bh >= 16 && bw <= bh * 0.65) {
      const colInk = new Int32Array(bw);
      let total = 0;
      for (let i = 0; i < bits.length; i += 1) {
        if (!bits[i]) continue;
        colInk[i % bw] += 1;
        total += 1;
      }
      const window = Math.max(2, Math.round(bw * 0.45));
      let dense = 0;
      for (let x = 0; x + window <= bw; x += 1) {
        let sum = 0;
        for (let k = 0; k < window; k += 1) sum += colInk[x + k];
        if (sum > dense) dense = sum;
      }
      if (total && dense / total >= 0.78) return "1";
    }
    const grid = boardNorm(bits, bw, bh);
    const ranked = [];
    Object.keys(BOARD_DIGIT).forEach((ch) => {
      const rows = BOARD_DIGIT[ch];
      let diff = 0;
      for (let y = 0; y < 16; y += 1) {
        for (let x = 0; x < 12; x += 1) {
          if ((rows[y][x] === "1" ? 1 : 0) !== grid[y][x]) diff += 1;
        }
      }
      ranked.push({ ch, diff });
    });
    ranked.sort((a, b) => a.diff - b.diff);
    const near = {};
    ranked.forEach((item) => {
      if (item.diff <= ranked[0].diff + 8) near[item.ch] = true;
    });
    const fill = (y) => {
      let sum = 0;
      for (let x = 0; x < bw; x += 1) if (bits[y * bw + x]) sum += 1;
      return sum / bw;
    };
    const top = fill(0);
    const bot = fill(bh - 1);
    const mid = fill(bh >> 1);
    const quad = (y0, y1, x0, x1) => {
      let sum = 0;
      let n = 0;
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          n += 1;
          if (bits[y * bw + x]) sum += 1;
        }
      }
      return n ? sum / n : 0;
    };
    const upperLeft = quad(2, Math.max(3, Math.floor(bh * 0.45)), 0, Math.max(1, Math.floor(bw * 0.45)));
    if (top > 0.7 && bot < 0.5 && upperLeft < 0.2) {
      let sx = 0;
      let sn = 0;
      for (let x = 0; x < bw; x += 1) {
        if (!bits[(bh - 1) * bw + x]) continue;
        sx += x;
        sn += 1;
      }
      if (sn && sx / sn < bw * 0.55) return "7";
    }
    const upperRight = quad(2, Math.max(3, Math.floor(bh * 0.45)), Math.floor(bw * 0.62), bw);
    const nine = ranked.find((item) => item.ch === "9");
    const six = ranked.find((item) => item.ch === "6");
    const eight = ranked.find((item) => item.ch === "8");
    if (mid > 0.75 && nine && nine.diff <= ranked[0].diff + 4 && upperRight > 0.45 && (!six || nine.diff <= six.diff) && (!eight || nine.diff < eight.diff)) return "9";
    if (near["7"] && top > 0.65 && bot < 0.55) {
      const half = Math.max(1, bw >> 1);
      let left = 0;
      let right = 0;
      for (let x = 0; x < bw; x += 1) {
        if (!bits[(bh - 1) * bw + x]) continue;
        if (x < half) left += 1;
        else right += 1;
      }
      if (left > right) return "7";
    }
    let rightTop = 0;
    let nrt = 0;
    const yCut = Math.max(1, Math.floor(bh / 3));
    const xCut = Math.floor(bw * 0.65);
    for (let y = 0; y < yCut; y += 1) {
      for (let x = xCut; x < bw; x += 1) {
        nrt += 1;
        if (bits[y * bw + x]) rightTop += 1;
      }
    }
    const openRight = nrt && rightTop / nrt < 0.35;
    const five = ranked.find((item) => item.ch === "5");
    if (ranked[0].ch === "2" && top > 0.1 && bot < 0.55 && upperRight > 0.7) return "7";
    if (ranked[0].ch === "6" && eight && eight.diff <= ranked[0].diff + 6 && upperRight >= 0.6 && top >= 0.6) return "8";
    if (ranked[0].ch === "8" && six && six.diff <= ranked[0].diff + 6 && upperRight < 0.4) return "6";
    if (six && five && Math.abs(six.diff - five.diff) <= 2 && upperRight <= 0.25) return "5";
    if (near["6"] && near["0"] && mid > 0.62) return "6";
    if (near["6"] && near["5"] && openRight) return "5";
    if (near["9"] && near["0"] && openRight) return "9";
    return ranked[0].ch;
  }

  function readBoardScore(rgba, width, height, clip) {
    const empty = { score: null, text: "", error: 1, band: null, tightAlts: [] };
    if (!clip) return empty;
    const x0 = Math.max(0, clip[0]);
    const y0 = Math.max(0, clip[1]);
    const x1 = Math.min(width, clip[2]);
    const y1 = Math.min(height, clip[3]);
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 20 || bh < 8) return empty;
    const ink = new Uint8Array(bw * bh);
    const soft = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < bw; x += 1) {
        const p = ((y0 + y) * width + x0 + x) * 4;
        const luma = (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3;
        if (luma < 110) ink[y * bw + x] = 1;
        else if (luma < 148) soft[y * bw + x] = 1;
      }
    }
    const col = new Int32Array(bw);
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < bw; x += 1) col[x] += ink[y * bw + x];
    }
    const spans = [];
    let x = 0;
    while (x < bw) {
      if (col[x] >= 2) {
        const start = x;
        while (x < bw && col[x] >= 1) x += 1;
        if (x - start >= 2) spans.push([start, x]);
      } else x += 1;
    }
    const split = [];
    const take = (a, b) => {
      const spanW = b - a;
      let top = bh;
      let bot = -1;
      for (let y = 0; y < bh; y += 1) {
        for (let xx = a; xx < b; xx += 1) {
          if (!ink[y * bw + xx]) continue;
          if (y < top) top = y;
          if (y > bot) bot = y;
        }
      }
      const gh = bot >= 0 ? bot - top + 1 : 0;
      const small = gh < 16;
      const margin = small ? 2 : Math.max(2, Math.round(gh * 0.16));
      const alwaysAt = small ? 16 : gh * 1.45;
      const maybeAt = small ? 12 : gh * 1.05;
      const gap = small ? 2 : Math.max(2, Math.round(gh * 0.18));
      if (spanW >= maybeAt && gh >= 6) {
        let cut = -1;
        let best = 99;
        const left = a + margin;
        const right = b - margin - 1;
        for (let i = left; i <= right; i += 1) {
          if (col[i] < best) {
            best = col[i];
            cut = i;
          }
        }
        if (cut >= 0 && (spanW >= alwaysAt || best <= gap)) {
          take(a, cut);
          take(cut + 1, b);
          return;
        }
      }
      split.push([a, b]);
    };
    spans.forEach((span) => take(span[0], span[1]));
    const glyphs = [];
    split.forEach((span) => {
      let a = span[0];
      let b = span[1];
      let top = bh;
      let bot = -1;
      for (let y = 0; y < bh; y += 1) {
        for (let xx = a; xx < b; xx += 1) {
          if (!ink[y * bw + xx]) continue;
          if (y < top) top = y;
          if (y > bot) bot = y;
        }
      }
      if (bot < 0) return;
      const lowOnly = (x) => {
        let upper = false;
        let lower = false;
        const cut = top + Math.floor((bot - top + 1) * 0.62);
        for (let y = top; y <= bot; y += 1) {
          if (!ink[y * bw + x]) continue;
          if (y < cut) upper = true;
          else lower = true;
        }
        return lower && !upper;
      };
      let left = a;
      let right = b;
      while (right - left > 2 && lowOnly(right - 1)) right -= 1;
      while (right - left > 2 && lowOnly(left)) left += 1;
      a = left;
      b = right;
      const rows = [];
      for (let y = top; y <= bot; y += 1) {
        let n = 0;
        for (let xx = a; xx < b; xx += 1) if (ink[y * bw + xx]) n += 1;
        if (n) rows.push(y);
      }
      if (!rows.length) return;
      if (rows.length < bh * 0.55 && rows[0] > bh * 0.25) return;
      const gw = b - a;
      const gh = rows.length;
      const bits = new Uint8Array(gw * gh);
      rows.forEach((y, yi) => {
        for (let xx = 0; xx < gw; xx += 1) bits[yi * gw + xx] = ink[y * bw + a + xx];
      });
      const softTop = new Uint8Array(gw);
      const topY = rows[0];
      for (let xx = 0; xx < gw; xx += 1) softTop[xx] = soft[topY * bw + a + xx];
      glyphs.push({ bits, w: gw, h: gh, softTop });
    });
    let text = "";
    const tallest = glyphs.reduce((max, glyph) => Math.max(max, glyph.h), 0);
    const kept = tallest >= 16 ? glyphs.filter((glyph) => glyph.h >= tallest * 0.55) : glyphs;
    kept.forEach((glyph) => {
      let ch = boardClassify(glyph.bits, glyph.w, glyph.h);
      if (ch === "6") {
        let topInk = 0;
        for (let xx = 0; xx < glyph.w; xx += 1) if (glyph.bits[xx]) topInk += 1;
        if (topInk < glyph.w * 0.25 && glyph.softTop) {
          const repaired = new Uint8Array(glyph.bits);
          glyph.softTop.forEach((on, xx) => { if (on) repaired[xx] = 1; });
          if (boardClassify(repaired, glyph.w, glyph.h) === "5") ch = "5";
        }
      }
      text += ch;
    });
    if (text.length === 7 && text[0] !== "1") text = "1" + text.slice(1);
    const value = /^\d{7}$/.test(text) ? Number(text) : null;
    const score = value >= 1000000 && value <= 1010000 ? value : null;
    let minX = bw;
    let maxX = -1;
    let minY = bh;
    let maxY = -1;
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < bw; x += 1) {
        const p = ((y0 + y) * width + (x0 + x)) * 4;
        if ((rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3 >= 80) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const pad = 2;
    const band = maxX < 0
      ? { x: x0, y: y0, w: bw, h: bh }
      : {
        x: Math.max(0, x0 + minX - pad),
        y: Math.max(0, y0 + minY - pad),
        w: maxX - minX + 1 + pad * 2,
        h: maxY - minY + 1 + pad * 2,
      };
    return {
      score,
      text,
      error: score == null ? 0.5 : 0.12,
      band,
      tightAlts: [],
    };
  }

  function readBoardBar(rgba, width, height, cell) {
    const box = cell.barBox;
    if (!box) return -1;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    const x0 = Math.max(0, box[0] + 6);
    const x1 = Math.min(width, box[2] - 4);
    const y0 = Math.max(0, box[1]);
    const y1 = Math.min(height, box[3]);
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const p = (y * width + x) * 4;
        const R = rgba[p];
        const G = rgba[p + 1];
        const B = rgba[p + 2];
        const hi = Math.max(R, G, B);
        const lo = Math.min(R, G, B);
        if (lo > 210 || hi - lo < 24) continue;
        r += R;
        g += G;
        b += B;
        n += 1;
      }
    }
    if (n < 12) return -1;
    r /= n;
    g /= n;
    b /= n;
    if (Math.max(r, g, b) < 90) return 4;
    if (b > r && b > g && b - Math.max(r, g) > 30) return 3;
    if (r > 150 && g > 90 && b < 140 && r - b > 30) return 1;
    if (r > g + 30 && r > b + 30) return 2;
    if (g > r + 12 && g > b + 12) return 0;
    return -1;
  }

  function detectBoardGrid(rgba, width, height) {
    if (width < 700 || height < 420) return null;
    const rowCount = new Int32Array(height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        if (b > r + 12 && b > g + 8 && b > 80 && r > 40 && r < 230 && g < b) rowCount[y] += 1;
      }
    }
    const thr = width * 0.2;
    const bands = [];
    for (let y = 0; y < height; y += 1) {
      if (rowCount[y] < thr) continue;
      const last = bands[bands.length - 1];
      if (last && y - last[1] <= 4 && y - last[0] <= 22) last[1] = y;
      else bands.push([y, y]);
    }
    let rows = bands.filter((band) => band[1] - band[0] >= 8 && band[1] - band[0] <= 22);
    if (rows.length >= 2) {
      const gaps = [];
      for (let i = 1; i < rows.length; i += 1) gaps.push(rows[i][0] - rows[i - 1][0]);
      let bestStart = 0;
      let bestLen = 1;
      for (let i = 0; i < gaps.length; i += 1) {
        let j = i;
        const tol = Math.max(6, gaps[i] * 0.18);
        while (j + 1 < gaps.length && Math.abs(gaps[j + 1] - gaps[i]) <= tol) j += 1;
        const len = j - i + 2;
        if (len > bestLen) {
          bestStart = i;
          bestLen = len;
        }
      }
      rows = rows.slice(bestStart, bestStart + bestLen);
    }
    if (rows.length < 5 || rows.length > 7) return null;
    const pitchY = median(rows.slice(1).map((row, index) => row[0] - rows[index][0]));
    if (pitchY < width * 0.06 || pitchY > width * 0.14) return null;
    const colCount = new Int32Array(width);
    for (let y = rows[0][0]; y <= rows[0][1]; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        if (b > r + 12 && b > g + 8 && b > 80 && r > 40 && r < 230 && g < b) colCount[x] += 1;
      }
    }
    const runs = [];
    for (let x = 0; x < width; x += 1) {
      if (colCount[x] < 3) continue;
      const x0 = x;
      while (x < width && colCount[x] >= 2) x += 1;
      if (x - x0 > 50) runs.push([x0, x - x0]);
    }
    if (!runs.length) return null;
    const widest = Math.max(...runs.map((run) => run[1]));
    const cols = runs.filter((run) => run[1] >= widest * 0.7).map((run) => run[0]);
    if (cols.length !== 5) return null;
    const pitchX = median(cols.slice(1).map((value, index) => value - cols[index]));
    if (pitchX < width * 0.14 || pitchX > width * 0.26) return null;
    const side = Math.round(pitchY * 0.69);
    const snapScore = (px0, barBottom) => {
      const y0 = Math.min(height - 1, barBottom + 1);
      const y1 = Math.min(height, barBottom + Math.max(8, Math.round(pitchY * 0.26)));
      const xa = Math.min(width - 1, px0 + Math.max(2, Math.round(pitchY * 0.04)));
      const xb = Math.min(width, px0 + Math.round(pitchY * 1.05));
      const gate = Math.max(4, pitchY * 0.08);
      const on = [];
      for (let y = y0; y < y1; y += 1) {
        let n = 0;
        for (let x = xa; x < xb; x += 1) {
          const p = (y * width + x) * 4;
          if ((rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3 < 80) n += 1;
        }
        on.push(n >= gate);
      }
      const bridge = Math.max(1, Math.round(pitchY * 0.04));
      for (let i = 0; i < on.length; i += 1) {
        if (on[i]) continue;
        let prev = -1;
        let next = -1;
        for (let j = i - 1; j >= 0 && i - j <= bridge; j -= 1) if (on[j]) { prev = j; break; }
        for (let j = i + 1; j < on.length && j - i <= bridge; j += 1) if (on[j]) { next = j; break; }
        if (prev >= 0 && next >= 0) on[i] = true;
      }
      let best = null;
      let a = -1;
      for (let i = 0; i <= on.length; i += 1) {
        if (i < on.length && on[i]) {
          if (a < 0) a = i;
        } else if (a >= 0) {
          if (!best || i - a > best[1] - best[0]) best = [a, i];
          a = -1;
        }
      }
      let top = y0 + Math.round(pitchY * 0.03);
      let bot = top + Math.round(pitchY * 0.14);
      if (best && best[1] - best[0] >= 4) {
        top = y0 + best[0];
        bot = y0 + best[1];
      }
      let minX = xb;
      let maxX = xa;
      for (let y = top; y < bot; y += 1) {
        for (let x = xa; x < xb; x += 1) {
          const p = (y * width + x) * 4;
          if ((rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3 >= 80) continue;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
      const pad = Math.max(1, Math.round(pitchY * 0.02));
      if (maxX < minX) return [xa, top, xb, bot];
      return [
        Math.max(0, minX - pad),
        Math.max(0, top - pad),
        Math.min(width, maxX + 1 + pad),
        Math.min(height, bot + pad),
      ];
    };
    const cells = [];
    rows.forEach((band, ri) => {
      cols.forEach((px0, ci) => {
        let jx1 = px0 - 2;
        const yScan0 = band[0];
        const yScan1 = Math.min(height, band[0] + side);
        const span = yScan1 - yScan0;
        let x = px0 - 1;
        let whiteCols = 0;
        while (x > px0 - Math.round(side * 0.45) && span > 0) {
          let white = 0;
          for (let y = yScan0; y < yScan1; y += 1) {
            const p = (y * width + x) * 4;
            if ((rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3 > 210) white += 1;
          }
          if (white < span * 0.75) break;
          whiteCols += 1;
          x -= 1;
        }
        if (whiteCols >= 4) jx1 = x + 1;
        const jx0 = Math.max(0, jx1 - side);
        const jy0 = Math.max(0, band[0] - 2);
        const jy1 = Math.min(height, jy0 + side);
        cells.push({
          row: ri,
          column: ci,
          box: [jx0, jy0, jx1, jy1],
          section: "",
          board: true,
          cardRight: Math.min(width, px0 + Math.round(side * 1.55)),
          barBox: [px0, band[0], Math.min(width, px0 + Math.round(side * 1.35)), band[1] + 1],
          scoreClip: snapScore(px0, band[1]),
        });
      });
    });
    if (cells.length < 25 || cells.length > 35) return null;
    return { kind: "b30", side, cells, columns: 5, rows: rows.length, board: true };
  }

  function exportPixel(rgba, width, x, y) {
    const p = (y * width + x) * 4;
    return [rgba[p], rgba[p + 1], rgba[p + 2]];
  }

  function exportPaper(rgb) {
    const r = rgb[0];
    const g = rgb[1];
    const b = rgb[2];
    return r > 215 && g > 195 && b > 165 && b < 225 && r - b > 25 && g > b + 12 && Math.abs(r - g) < 35;
  }

  function exportWood(rgb) {
    const r = rgb[0];
    const g = rgb[1];
    const b = rgb[2];
    return r > 110 && g > 50 && b < 110 && r > g && g > b && r - b > 40;
  }

  function exportInkEdge(rgba, width, x, y) {
    let dark = 0;
    for (let i = 1; i <= 8; i += 1) {
      const xx = Math.round(x + i);
      const yy = Math.round(y + 1);
      if (xx < 0 || xx >= width || yy < 0) continue;
      const rgb = exportPixel(rgba, width, xx, yy);
      if ((rgb[0] + rgb[1] + rgb[2]) / 3 < 80) dark += 1;
    }
    return dark >= 2;
  }

  function exportPillChart(rgba, width, height, x, y, scale) {
    const x0 = Math.max(0, Math.round(x + 4 * scale));
    const y0 = Math.max(0, Math.round(y + 4 * scale));
    const x1 = Math.min(width, Math.round(x + 34 * scale));
    const y1 = Math.min(height, Math.round(y + 16 * scale));
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    let dark = 0;
    let purple = 0;
    let red = 0;
    let green = 0;
    let yellow = 0;
    for (let yy = y0; yy < y1; yy += 1) {
      for (let xx = x0; xx < x1; xx += 1) {
        const rgb = exportPixel(rgba, width, xx, yy);
        const luma = (rgb[0] + rgb[1] + rgb[2]) / 3;
        r += rgb[0];
        g += rgb[1];
        b += rgb[2];
        n += 1;
        if (luma < 60) dark += 1;
        if (rgb[2] > rgb[0] + 30 && rgb[2] > rgb[1] + 30 && rgb[2] > 120) purple += 1;
        else if (rgb[0] > 160 && rgb[1] > 120 && rgb[2] < 110 && rgb[0] - rgb[2] > 40) yellow += 1;
        else if (rgb[0] > rgb[1] + 35 && rgb[0] > rgb[2] + 35 && rgb[1] < 160) red += 1;
        else if (rgb[1] > rgb[0] + 15 && rgb[1] > rgb[2] + 15) green += 1;
      }
    }
    if (!n) return -1;
    if (purple / n > 0.28) return 3;
    if (yellow / n > 0.28) return 1;
    if (red / n > 0.28) return 2;
    if (green / n > 0.28) return 0;
    if (dark / n > 0.28) return 4;
    r /= n;
    g /= n;
    b /= n;
    if (b > r + 30 && b > g + 30) return 3;
    if ((r + g + b) / 3 < 80) return 4;
    return -1;
  }

  function detectExportGrid(rgba, width, height) {
    if (width < 640 || height < 360) return null;
    if (!exportPaper(exportPixel(rgba, width, 4, 4)) || !exportPaper(exportPixel(rgba, width, width - 5, 4))) return null;
    if (!exportWood(exportPixel(rgba, width, Math.round(width / 2), height - 4))) return null;
    const scale = width / 1600;
    const header = (22 + 148 + 14) * scale;
    const foot = 28 * scale;
    const cardH = 142 * scale;
    const gap = 10 * scale;
    let rows = 0;
    for (let n = 6; n >= 1; n -= 1) {
      const expect = header + n * cardH + (n - 1) * gap + foot;
      if (Math.abs(expect - height) <= Math.max(4, height * 0.02)) {
        rows = n;
        break;
      }
    }
    if (!rows) return null;
    const pad = 26 * scale;
    const cardW = (1600 - 52 - 40) / 5 * scale;
    const jacket = 92 * scale;
    const cells = [];
    let missed = false;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const x = pad + col * (cardW + gap);
        const y = header + row * (cardH + gap);
        if (!exportInkEdge(rgba, width, x, y)) {
          missed = true;
          continue;
        }
        if (missed) return null;
        const jx = x + 8 * scale;
        const jy = y + 24 * scale;
        const scoreTop = y + 49 * scale;
        cells.push({
          row,
          column: col,
          box: [Math.round(jx), Math.round(jy), Math.round(jx + jacket), Math.round(jy + jacket)],
          cx: jx + jacket / 2,
          cy: jy + jacket / 2,
          exportChart: exportPillChart(rgba, width, height, jx + 100 * scale, y + (142 - 30) * scale, scale),
          scoreClip: [
            Math.round(jx + 98 * scale),
            Math.round(scoreTop),
            Math.round(x + cardW - 16 * scale),
            Math.round(scoreTop + Math.max(18, 24 * scale)),
          ],
          export: true,
        });
      }
    }
    if (cells.length < 5 || cells.length > 30) return null;
    return { kind: "b30", side: jacket, cells, columns: 5, rows, export: true };
  }

  function detectGrid(rgba, width, height) {
    const exported = detectExportGrid(rgba, width, height);
    if (exported) return exported;
    const menu = detectMenuGrid(rgba, width, height);
    if (menu) return menu;
    const board = detectBoardGrid(rgba, width, height);
    if (board) return board;
    const ori = detectOriGrid(rgba, width, height);
    if (ori) return ori;
    const chunibot = detectChunibotGrid(rgba, width, height);
    if (chunibot) return chunibot;
    const mask = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      const hi = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const lo = r < g ? (r < b ? r : b) : (g < b ? g : b);
      mask[i] = hi - lo > 24 && hi > 28 && lo < 240 ? 1 : 0;
    }
    const closed = closeThenOpen(mask, width, height);
    const minSide = Math.max(18, Math.round(width * 0.034));
    const maxSide = Math.round(width * 0.09);
    const raw = components(closed, width, height, minSide * minSide * 0.35, minSide, maxSide)
      .filter((box) => box[1] > height * 0.12)
      .map((box) => jacketSquare(box));
    if (raw.length < 8) return detectGoldGrid(rgba, width, height);
    const side = median(raw.map((box) => box[2] - box[0]));
    const centers = raw.map((box) => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]);
    const ys = centers.map((c) => c[1]).sort((a, b) => a - b);
    const yGaps = [];
    for (let i = 1; i < ys.length; i++) {
      const gap = ys[i] - ys[i - 1];
      if (gap > side * 0.6 && gap < side * 4) yGaps.push(gap);
    }
    if (!yGaps.length) return detectGoldGrid(rgba, width, height);
    const pitchY = median(yGaps);
    const rowCenters = cluster(centers.map((c) => c[1]), side * 0.55);
    const groups = [];
    let current = [rowCenters[0]];
    for (let i = 1; i < rowCenters.length; i++) {
      if (rowCenters[i] - current[current.length - 1] > pitchY * 1.55) {
        groups.push(current);
        current = [rowCenters[i]];
      } else current.push(rowCenters[i]);
    }
    groups.push(current);
    const main = groups.reduce((best, group) => (group.length > best.length ? group : best));
    const colCenters = cluster(
      centers.filter((c) => main.some((y) => Math.abs(c[1] - y) < pitchY * 0.45)).map((c) => c[0]),
      side * 0.45,
    );
    if (main.length < 2 || colCenters.length < 3) return detectGoldGrid(rgba, width, height);

    function boxFor(x, y) {
      let best = null;
      let bestDist = 1e9;
      raw.forEach((box) => {
        const dist = Math.abs((box[0] + box[2]) / 2 - x) + Math.abs((box[1] + box[3]) / 2 - y);
        if (dist < bestDist) {
          bestDist = dist;
          best = box;
        }
      });
      if (best && bestDist < side * 0.8) return best;
      const x0 = Math.round(x - side / 2);
      const y0 = Math.round(y - side / 2);
      return [x0, y0, x0 + Math.round(side), y0 + Math.round(side)];
    }

    const cells = [];
    main.forEach((y, row) => {
      colCenters.forEach((x, column) => {
        const box = boxFor(x, y);
        cells.push({
          row,
          column,
          box,
          cx: x,
          cy: y,
        });
      });
    });
    const count = cells.length;
    const complete = (count >= 25 && count <= 35) || (count >= 45 && count <= 55);
    const fragmented = side < pitchY * 0.62;
    if (!complete || fragmented) {
      const alt = detectGoldGrid(rgba, width, height);
      if (alt && (fragmented ? alt.cells.length >= 25 : alt.cells.length > cells.length)) return alt;
    }
    let kind = "unknown";
    if (count >= 25 && count <= 35) kind = "b30";
    else if (count >= 45 && count <= 55) kind = "b50";
    const squared = applyReferenceSquare(cells);
    return { kind, side: squared || side, cells, columns: colCenters.length, rows: main.length };
  }

  function mysticChart(rgba, width, card) {
    const ch = card[3] - card[1];
    const cw = card[2] - card[0];
    const x0 = card[0] + 4;
    const x1 = card[0] + Math.round(cw * 0.42);
    const y0 = card[3] - Math.round(ch * 0.14);
    const y1 = card[3] - 2;
    let dark = 0;
    let purple = 0;
    let red = 0;
    let n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const p = (y * width + x) * 4;
        const pr = rgba[p];
        const pg = rgba[p + 1];
        const pb = rgba[p + 2];
        const luma = (pr + pg + pb) / 3;
        const chroma = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);
        n += 1;
        if (luma < 70 && chroma < 40) dark += 1;
        else if (pb > pr && pb > pg && pb - pg > 25 && luma < 190) purple += 1;
        else if (pr > pg + 30 && pr > pb + 25 && luma < 190) red += 1;
      }
    }
    if (!n) return -1;
    if (dark > n * 0.12 && dark >= purple) return 4;
    if (purple > n * 0.1) return 3;
    if (red > n * 0.12) return 2;
    return -1;
  }

  function detectMysticGrid(rgba, width, height) {
    const mask = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      const luma = (r + g + b) / 3;
      mask[i] = r > 220 && g > 190 && b < 200 && r > b + 50 && g > b + 40 && luma > 185 && luma < 245 ? 1 : 0;
    }
    const minSide = Math.max(40, Math.round(width * 0.06));
    const maxSide = Math.round(width * 0.13);
    const cards = components(mask, width, height, minSide * minSide * 0.4, minSide, maxSide).filter((box) => {
      const bw = box[2] - box[0];
      const bh = box[3] - box[1];
      const ratio = bw / bh;
      return box[1] > height * 0.2 && ratio > 1.6 && ratio < 2.8 && bw < width * 0.28;
    });
    if (cards.length < 20) return null;
    const heights = cards.map((box) => box[3] - box[1]);
    const widths = cards.map((box) => box[2] - box[0]);
    const cardH = median(heights);
    const cardW = median(widths);
    const rowCenters = cluster(cards.map((box) => (box[1] + box[3]) / 2), cardH * 0.45);
    const colCenters = cluster(cards.map((box) => (box[0] + box[2]) / 2), cardW * 0.45);
    if (rowCenters.length < 4 || colCenters.length < 3 || rowCenters.length > 12 || colCenters.length > 8) return null;
    const taken = new Map();
    cards.forEach((card) => {
      const cx = (card[0] + card[2]) / 2;
      const cy = (card[1] + card[3]) / 2;
      let row = 0;
      let column = 0;
      let bestRow = 1e9;
      let bestCol = 1e9;
      rowCenters.forEach((y, index) => {
        const dist = Math.abs(y - cy);
        if (dist < bestRow) {
          bestRow = dist;
          row = index;
        }
      });
      colCenters.forEach((x, index) => {
        const dist = Math.abs(x - cx);
        if (dist < bestCol) {
          bestCol = dist;
          column = index;
        }
      });
      const key = row + ":" + column;
      const prev = taken.get(key);
      if (!prev || (card[2] - card[0]) * (card[3] - card[1]) > (prev[2] - prev[0]) * (prev[3] - prev[1])) taken.set(key, card);
    });
    const cells = [];
    rowCenters.forEach((y, row) => {
      colCenters.forEach((x, column) => {
        let card = taken.get(row + ":" + column);
        if (!card) {
          const x0 = Math.round(x - cardW / 2);
          const y0 = Math.round(y - cardH / 2);
          card = [x0, y0, x0 + Math.round(cardW), y0 + Math.round(cardH)];
        }
        const jacketSide = Math.round(cardH * 0.89);
        const jacketDrop = Math.max(2, Math.round(cardH * 0.024));
        const left = card[0];
        const top = card[1] + jacketDrop;
        const box = [left, top, left + jacketSide, top + jacketSide];
        const goldChart = mysticChart(rgba, width, card);
        cells.push({
          row,
          column,
          box,
          cx: (box[0] + box[2]) / 2,
          cy: (box[1] + box[3]) / 2,
          goldChart,
          pillLabel: PILL_LABEL[goldChart] || "",
          cardBox: card,
          mystic: true,
        });
      });
    });
    if (cells.length < 25 || cells.length > 55) return null;
    cells.sort((a, b) => a.row - b.row || a.column - b.column);
    const count = cells.length;
    let kind = "unknown";
    if (count >= 25 && count <= 35) kind = "b30";
    else if (count >= 45 && count <= 55) kind = "b50";
    const squared = applyReferenceSquare(cells);
    const side = squared || median(cells.map((cell) => cell.box[2] - cell.box[0]));
    return { kind, side, cells, columns: colCenters.length, rows: rowCenters.length, mystic: true };
  }

  function detectGoldGrid(rgba, width, height) {
    const mask = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      const hi = Math.max(r, g, b);
      const lo = Math.min(r, g, b);
      mask[i] = hi > 236 && hi - lo < 36 ? 1 : 0;
    }
    const minSide = Math.max(48, Math.round(width * 0.055));
    const maxSide = Math.round(width * 0.22);
    const cards = components(mask, width, height, minSide * minSide * 0.35, minSide, maxSide).filter((box) => {
      const bw = box[2] - box[0];
      const bh = box[3] - box[1];
      const ratio = bw / bh;
      return box[1] > height * 0.18 && ratio > 1.55 && ratio < 2.9 && bw < width * 0.28;
    });
    if (cards.length < 20) return detectPastelGrid(rgba, width, height);
    const centers = cards.map((box) => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]);
    const sideGuess = median(cards.map((box) => box[3] - box[1]));
    const rowCenters = cluster(centers.map((c) => c[1]), sideGuess * 0.45);
    const colCenters = cluster(centers.map((c) => c[0]), sideGuess * 0.55);
    if (rowCenters.length < 4 || colCenters.length < 4) return detectPastelGrid(rgba, width, height);
    const cells = [];
    cards.forEach((card) => {
      const cx = (card[0] + card[2]) / 2;
      const cy = (card[1] + card[3]) / 2;
      let row = 0;
      let column = 0;
      let bestRow = 1e9;
      let bestCol = 1e9;
      rowCenters.forEach((y, index) => {
        const dist = Math.abs(y - cy);
        if (dist < bestRow) {
          bestRow = dist;
          row = index;
        }
      });
      colCenters.forEach((x, index) => {
        const dist = Math.abs(x - cx);
        if (dist < bestCol) {
          bestCol = dist;
          column = index;
        }
      });
      const jacket = goldJacket(rgba, width, card);
      if (!jacket) return;
      const goldChart = goldChartFromCard(rgba, width, card);
      cells.push({
        row,
        column,
        box: jacket,
        cx: (jacket[0] + jacket[2]) / 2,
        cy: (jacket[1] + jacket[3]) / 2,
        goldChart,
        pillLabel: PILL_LABEL[goldChart] || "",
        cardBox: card,
      });
    });
    if (cells.length < 20) return detectPastelGrid(rgba, width, height);
    cells.sort((a, b) => a.row - b.row || a.column - b.column);
    const count = cells.length;
    const slots = rowCenters.length * colCenters.length;
    const complete = ((count >= 25 && count <= 35) || (count >= 45 && count <= 55)) && count === slots;
    if (!complete) {
      const pastel = detectPastelGrid(rgba, width, height);
      if (pastel && pastel.cells.length > cells.length) return pastel;
    }
    let kind = "unknown";
    if (count >= 25 && count <= 35) kind = "b30";
    else if (count >= 45 && count <= 55) kind = "b50";
    const squared = applyReferenceSquare(cells);
    const side = squared || median(cells.map((cell) => cell.box[2] - cell.box[0]));
    return { kind, side, cells, columns: colCenters.length, rows: rowCenters.length };
  }

  function gapRuns(frac, minFrac, minSpan, maxSpan, minPeak) {
    const out = [];
    const peakNeed = minPeak == null ? minFrac : minPeak;
    let index = 0;
    while (index < frac.length) {
      if (frac[index] > minFrac) {
        const start = index;
        while (index < frac.length && frac[index] > minFrac * 0.7) index += 1;
        if (index - start >= minSpan && index - start <= maxSpan) {
          let peak = frac[start];
          for (let i = start + 1; i < index; i += 1) if (frac[i] > peak) peak = frac[i];
          if (peak >= peakNeed) out.push([start, index]);
        }
      } else index += 1;
    }
    return out;
  }

  function mergeGaps(list, tol) {
    if (!list.length) return [];
    const out = [[list[0][0], list[0][1]]];
    for (let i = 1; i < list.length; i += 1) {
      const prev = out[out.length - 1];
      if (list[i][0] - prev[1] <= tol) prev[1] = list[i][1];
      else out.push([list[i][0], list[i][1]]);
    }
    return out;
  }

  function pitchedGaps(gaps, minStep) {
    if (gaps.length < 4) return [];
    const centers = gaps.map((gap) => (gap[0] + gap[1]) / 2);
    const diffs = [];
    for (let i = 1; i < centers.length; i += 1) {
      const step = centers[i] - centers[i - 1];
      if (step >= minStep) diffs.push(step);
    }
    if (diffs.length < 3) return [];
    const pitch = median(diffs);
    let best = [];
    for (let start = 0; start < gaps.length; start += 1) {
      const cur = [gaps[start]];
      for (let i = start + 1; i < gaps.length; i += 1) {
        const step = centers[i] - (cur[cur.length - 1][0] + cur[cur.length - 1][1]) / 2;
        if (step < pitch * 0.45) continue;
        if (step > pitch * 0.8 && step < pitch * 1.22) cur.push(gaps[i]);
        else break;
      }
      if (cur.length > best.length) best = cur;
    }
    return best;
  }

  function detectPastelGrid(rgba, width, height) {
    const rowFrac = new Float64Array(height);
    const colFrac = new Float64Array(width);
    for (let y = 0; y < height; y += 1) {
      let count = 0;
      for (let x = 0; x < width; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const yv = (r + g + b) / 3;
        if (b > r + 12 && b >= g - 4 && yv > 170 && yv < 236 && b - r < 80) {
          count += 1;
          colFrac[x] += 1;
        }
      }
      rowFrac[y] = count / width;
    }
    for (let x = 0; x < width; x += 1) colFrac[x] /= height;
    const scale = width / 774;
    const px = (n) => Math.max(2, Math.round(n * scale));
    const hGaps = pitchedGaps(mergeGaps(gapRuns(rowFrac, 0.42, 3, px(26)), px(8)), px(36));
    const vGaps = pitchedGaps(mergeGaps(gapRuns(colFrac, 0.16, 3, px(22), 0.4), px(14)), px(36));
    if (hGaps.length < 6 || vGaps.length < 5) return null;
    const rows = [];
    for (let i = 0; i < hGaps.length - 1; i += 1) rows.push([hGaps[i][1], hGaps[i + 1][0]]);
    const cols = [];
    for (let i = 0; i < vGaps.length - 1; i += 1) cols.push([vGaps[i][1], vGaps[i + 1][0]]);
    const cells = [];
    rows.forEach((row, ri) => {
      const rh = row[1] - row[0];
      if (rh < px(40) || rh > px(120)) return;
      cols.forEach((col, ci) => {
        const cw = col[1] - col[0];
        if (cw < px(80) || cw > width * 0.32) return;
        const side = Math.round(rh * 0.78);
        const ix = Math.max(2, Math.round(rh * 0.04));
        const iy = Math.max(2, Math.round(rh * 0.03));
        const box = [col[0] + ix, row[0] + iy, col[0] + ix + side, row[0] + iy + side];
        const card = [col[0], row[0], col[1], row[1]];
        const goldChart = goldChartFromCard(rgba, width, card);
        cells.push({
          row: ri,
          column: ci,
          box,
          cx: (box[0] + box[2]) / 2,
          cy: (box[1] + box[3]) / 2,
          goldChart,
          pillLabel: PILL_LABEL[goldChart] || "",
          cardRight: col[1],
          cardBox: card,
          pastel: true,
        });
      });
    });
    if (cells.length < 25) return null;
    cells.sort((a, b) => a.row - b.row || a.column - b.column);
    const count = cells.length;
    let kind = "unknown";
    if (count >= 25 && count <= 35) kind = "b30";
    else if (count >= 45 && count <= 55) kind = "b50";
    const squared = applyReferenceSquare(cells);
    cells.forEach((cell) => {
      const top = cell.box[1];
      const sideNow = cell.box[2] - cell.box[0];
      cell.scoreClip = [
        cell.box[2] + 1,
        top + Math.round(sideNow * 0.18),
        Math.min(width, cell.cardRight - 2),
        top + Math.round(sideNow * 0.56),
      ];
    });
    const side = squared || median(cells.map((cell) => cell.box[2] - cell.box[0]));
    return { kind, side, cells, columns: cols.length, rows: rows.length };
  }

  function goldJacket(rgba, width, card) {
    const x0 = card[0];
    const y0 = card[1];
    const cw = card[2] - card[0];
    const ch = card[3] - card[1];
    const limitX = x0 + Math.round(cw * 0.55);
    const limitY = y0 + Math.round(ch * 0.78);
    let minX = limitX;
    let minY = limitY;
    let maxX = x0;
    let maxY = y0;
    let count = 0;
    for (let y = y0; y < limitY; y++) {
      for (let x = x0; x < limitX; x++) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const hi = Math.max(r, g, b);
        const lo = Math.min(r, g, b);
        const luma = (r + g + b) / 3;
        if (r > 210 && g > 160 && b < 130) continue;
        if (hi - lo <= 28 || luma >= 230) continue;
        count += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    if (count < 80 || maxY <= minY) return null;
    const side = maxY - minY + 1;
    const right = Math.min(width, minX + side);
    return [minX, minY, right, minY + (right - minX)];
  }

  function goldChartFromCard(rgba, width, card) {
    const ch = card[3] - card[1];
    const cw = card[2] - card[0];
    const x0 = card[0] + 4;
    const x1 = card[0] + Math.round(cw * 0.38);
    const y0 = card[3] - Math.round(ch * 0.22);
    const y1 = card[3] - 2;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const p = (y * width + x) * 4;
        r += rgba[p];
        g += rgba[p + 1];
        b += rgba[p + 2];
        n += 1;
      }
    }
    if (!n) return -1;
    let dark = 0;
    let purple = 0;
    let red = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const p = (y * width + x) * 4;
        const pr = rgba[p];
        const pg = rgba[p + 1];
        const pb = rgba[p + 2];
        const luma = (pr + pg + pb) / 3;
        if (luma < 70) dark += 1;
        else if (pb > pr && pb > pg && pb - pg > 25 && luma < 190) purple += 1;
        else if (pr > pg + 30 && pr > pb + 25 && luma < 190) red += 1;
      }
    }
    let orange = 0;
    let green = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const p = (y * width + x) * 4;
        const pr = rgba[p];
        const pg = rgba[p + 1];
        const pb = rgba[p + 2];
        const luma = (pr + pg + pb) / 3;
        if (luma >= 70 && luma < 210 && pr > 150 && pg > 90 && pb < 140 && pr > pb + 20) orange += 1;
        else if (luma < 210 && pg > pr + 12 && pg > pb) green += 1;
      }
    }
    if (dark > n * 0.18) return 4;
    if (purple > n * 0.12) return 3;
    if (red > n * 0.12) return 2;
    if (orange > n * 0.12) return 1;
    if (green > n * 0.12) return 0;
    return -1;
  }

  const PILL_LABEL = ["BAS", "ADV", "EXP", "MAS", "ULT"];

  function jacketSquare(box) {
    const w = box[2] - box[0];
    const h = box[3] - box[1];
    if (w > h * 1.55) return [box[0], box[1], box[0] + h, box[1] + h];
    return box;
  }

  function applyReferenceSquare(cells) {
    if (!cells.length) return 0;
    const measures = cells.map((cell) => {
      const w = cell.box[2] - cell.box[0];
      const h = cell.box[3] - cell.box[1];
      return { w, h, ratio: w / h };
    });
    const good = [];
    measures.forEach((item, index) => {
      if (item.ratio > 0.9 && item.ratio < 1.12) good.push(index);
    });
    const pool = good.length >= 4 ? good : cells.map((_, index) => index);
    const side = median(pool.map((index) => Math.max(measures[index].w, measures[index].h)));
    const colLeft = new Map();
    const rowTop = new Map();
    pool.forEach((index) => {
      const cell = cells[index];
      if (!colLeft.has(cell.column)) colLeft.set(cell.column, []);
      if (!rowTop.has(cell.row)) rowTop.set(cell.row, []);
      colLeft.get(cell.column).push(cell.box[0]);
      rowTop.get(cell.row).push(cell.box[1]);
    });
    const dx = median(pool.map((index) => cells[index].box[0] - cells[index].cx));
    const dy = median(pool.map((index) => cells[index].box[1] - cells[index].cy));
    cells.forEach((cell, index) => {
      const item = measures[index];
      const reliable = item.ratio > 0.9 && item.ratio < 1.12 && Math.abs(Math.max(item.w, item.h) - side) <= 4;
      if (reliable) {
        const cx = (cell.box[0] + cell.box[2]) / 2;
        const cy = (cell.box[1] + cell.box[3]) / 2;
        const left = Math.round(cx - side / 2);
        const top = Math.round(cy - side / 2);
        cell.box = [left, top, left + side, top + side];
        return;
      }
      const lefts = colLeft.get(cell.column);
      const tops = rowTop.get(cell.row);
      const left = Math.round(lefts && lefts.length ? median(lefts) : cell.cx + dx);
      const top = Math.round(tops && tops.length ? median(tops) : cell.cy + dy);
      cell.box = [left, top, left + side, top + side];
    });
    return side;
  }

  function luma(rgba, width, x, y) {
    const p = (y * width + x) * 4;
    return (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3;
  }

  function explode(bits, h, w, limit) {
    if (w <= limit) return [[bits, w]];
    const col = new Float64Array(w);
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let y = 0; y < h; y++) if (bits[y * w + x]) n += 1;
      col[x] = n / h;
    }
    const lo = Math.floor(w * 0.3);
    const hi = Math.max(lo + 1, Math.floor(w * 0.7));
    let cut = lo;
    for (let x = lo; x < hi; x++) if (col[x] < col[cut]) cut = x;
    if (col[cut] > 0.45 || cut < 3 || w - cut < 3) return [[bits, w]];
    const left = new Uint8Array(h * cut);
    const right = new Uint8Array(h * (w - cut));
    for (let y = 0; y < h; y++) {
      left.set(bits.subarray(y * w, y * w + cut), y * cut);
      right.set(bits.subarray(y * w + cut, y * w + w), y * (w - cut));
    }
    return explode(left, h, cut, limit).concat(explode(right, h, w - cut, limit));
  }

  function readTitleColor(rgba, width, height, cell) {
    const box = cell.box;
    if (!box) return -1;
    const jacket = Math.max(box[2] - box[0], box[3] - box[1]);
    const x0 = Math.min(width - 1, box[2] + 2);
    const y0 = Math.max(0, box[1] - Math.round(jacket * 0.5));
    const y1 = Math.min(height, box[1] + Math.round(jacket * 0.42));
    const x1 = Math.min(width, x0 + Math.round(jacket * 1.55));
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const p = (y * width + x) * 4;
        const R = rgba[p];
        const G = rgba[p + 1];
        const B = rgba[p + 2];
        const hi = Math.max(R, G, B);
        const lo = Math.min(R, G, B);
        if (lo > 210 || hi - lo < 36) continue;
        r += R;
        g += G;
        b += B;
        n += 1;
      }
    }
    if (n < 12) return -1;
    r /= n;
    g /= n;
    b /= n;
    if (b > r && b > g && b - g > 45 && r > g + 10) return 3;
    if (r > 160 && g > 90 && b < 130 && r - b > 40) return 1;
    if (r > g + 35 && r > b + 35 && g < 160) return 2;
    if (g > r + 15 && g > b + 15) return 0;
    if (Math.max(r, g, b) < 85) return 4;
    return -1;
  }

  function scoreGlyphs(rgba, width, height, cell, side) {
    const clip = cell.scoreClip;
    let sx0;
    let sy0;
    let sx1;
    let sy1;
    let startCut = 0.18;
    let keepCut = 0.18;
    let allowGold = false;
    if (clip) {
      sx0 = Math.max(0, clip[0]);
      sy0 = Math.max(0, clip[1]);
      sx1 = Math.min(width, clip[2]);
      sy1 = Math.min(height, clip[3]);
      startCut = cell.chunibot ? 0.16 : 0.1;
      keepCut = cell.chunibot ? 0.12 : 0.06;
      allowGold = !cell.chunibot;
    } else {
      const box = cell.box;
      const x1 = box ? box[2] : Math.round(cell.cx + side / 2);
      const y0 = box ? box[1] : Math.round(cell.cy - side / 2);
      const y1 = box ? box[3] : Math.round(cell.cy + side / 2);
      const jacketH = Math.max(side, y1 - y0);
      sx0 = Math.max(0, x1 + 1);
      sx1 = Math.min(width, x1 + Math.round(jacketH * 1.9));
      sy0 = y0;
      sy1 = y1;
    }
    const bw = sx1 - sx0;
    const bh = sy1 - sy0;
    if (bw < 8 || bh < 8) return { glyphs: [], band: null };
    const dark = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const p = ((sy0 + y) * width + (sx0 + x)) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const tone = (r + g + b) / 3;
        const colored = allowGold && (tone < 95 || (Math.max(r, g, b) - Math.min(r, g, b) >= 32 && tone > 40 && tone < 230));
        dark[y * bw + x] = tone < 95 || colored ? 1 : 0;
      }
    }
    const proj = new Float64Array(bh);
    for (let y = 0; y < bh; y++) {
      let n = 0;
      for (let x = 0; x < bw; x++) n += dark[y * bw + x];
      proj[y] = n / bw;
    }
    let best = null;
    let bestSum = -1;
    let y = 0;
    while (y < bh) {
      if (proj[y] > startCut) {
        const start = y;
        while (y < bh && proj[y] > keepCut) y += 1;
        let sum = 0;
        for (let i = start; i < y; i++) sum += proj[i];
        if (y - start >= 7 && sum > bestSum) {
          bestSum = sum;
          best = [start, y];
        }
      } else y += 1;
    }
    if (!best) return { glyphs: [], band: null };
    const gh = best[1] - best[0];
    const line = new Uint8Array(bw * gh);
    for (let yy = 0; yy < gh; yy++) line.set(dark.subarray((best[0] + yy) * bw, (best[0] + yy) * bw + bw), yy * bw);
    const col = new Float64Array(bw);
    for (let x = 0; x < bw; x++) {
      let n = 0;
      for (let yy = 0; yy < gh; yy++) n += line[yy * bw + x];
      col[x] = n / gh;
    }
    const thin = !!cell.chunibot;
    const commaW = thin ? Math.max(1, Math.round(gh * 0.08)) : Math.max(2, Math.round(gh * 0.18));
    const digitW = thin ? Math.max(2, Math.round(gh * 0.14)) : (allowGold ? Math.max(2, Math.round(gh * 0.16)) : Math.max(3, Math.round(gh * 0.28)));
    const wide = Math.max(12, Math.round(gh * 1.2));
    const glyphs = [];
    let x = 0;
    while (x < bw) {
      if (col[x] > 0.15) {
        const start = x;
        while (x < bw && col[x] > 0.15) x += 1;
        if (x - start <= commaW) continue;
        const pieceW = x - start;
        const piece = new Uint8Array(gh * pieceW);
        for (let yy = 0; yy < gh; yy++) piece.set(line.subarray(yy * bw + start, yy * bw + x), yy * pieceW);
        if (allowGold) {
          let span = 0;
          for (let yy = 0; yy < gh; yy++) {
            let any = 0;
            for (let xx = 0; xx < pieceW; xx++) if (piece[yy * pieceW + xx]) any = 1;
            span += any;
          }
          if (span < gh * 0.55) continue;
        }
        explode(piece, gh, pieceW, wide).forEach(([bits, gw]) => {
          if (gw > digitW) glyphs.push({ bits, w: gw, h: gh });
        });
      } else x += 1;
    }
    const pad = Math.max(2, Math.round((best[1] - best[0]) * 0.14));
    const bandTop = Math.max(0, best[0] - pad);
    const bandBot = Math.min(bh, best[1] + pad);
    return {
      glyphs,
      band: { x: sx0, y: sy0 + bandTop, w: bw, h: bandBot - bandTop },
    };
  }

function nearestIndex(outIndex, outSize, inSize) {
  const value = (outIndex + 0.5) * inSize / outSize - 0.5;
  return Math.max(0, Math.min(inSize - 1, Math.round(value)));
}

function resizeGlyph(glyph, tw, th) {
  const out = [];
  for (let y = 0; y < th; y++) {
    const row = [];
    const sy = nearestIndex(y, th, glyph.h);
    for (let x = 0; x < tw; x++) row.push(glyph.bits[sy * glyph.w + nearestIndex(x, tw, glyph.w)] ? 1 : 0);
    out.push(row);
  }
  return out;
}

  function templateGrid(digit) {
    return digit.rows.map((row) => row.split("").map((ch) => (ch === "1" ? 1 : 0)));
  }

  function mismatch(grid, template) {
    let diff = 0;
    const n = grid.length * grid[0].length;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[0].length; x++) if (grid[y][x] !== template[y][x]) diff += 1;
    }
    return diff / n;
  }

  function classifyGlyph(glyph, preparedDigits) {
    const ranked = preparedDigits.map((digit) => {
      const grid = resizeGlyph(glyph, digit.w, digit.h);
      return { ch: digit.ch, err: mismatch(grid, digit.grid) };
    }).sort((a, b) => a.err - b.err);
    return {
      ch: ranked[0].ch,
      err: ranked[0].err,
      second: ranked[1] ? ranked[1].ch : null,
      secondErr: ranked[1] ? ranked[1].err : 1,
    };
  }

  function normalizeScore(text) {
    if (/^1[6-9]\d{5}$/.test(text)) text = "10" + text.slice(2);
    if (!/^[1-9]\d{5,7}$/.test(text)) return null;
    const value = Number(text);
    return value <= 1010000 ? value : null;
  }

  function normalizeChunibotScore(text) {
    if (/^0\d{5}$/.test(text)) text = "1" + text;
    if (/^\d{7}$/.test(text) && text[0] !== "1") text = "1" + text.slice(1);
    let value = normalizeScore(text);
    if (value != null && value >= 1007500) return value;
    if (text.includes("2")) {
      for (let i = 0; i < text.length; i++) {
        if (text[i] !== "2") continue;
        const trial = normalizeScore(text.slice(0, i) + "7" + text.slice(i + 1));
        if (trial != null && trial >= 1007500) return trial;
      }
    }
    return value;
  }

  function prepareGoldDigits(goldDigits) {
    if (!goldDigits || !goldDigits.digits) return [];
    const th = goldDigits.h || 16;
    const tw = goldDigits.w || 12;
    return goldDigits.digits.map((digit) => ({
      ch: digit.ch,
      h: th,
      w: tw,
      grid: digit.rows.map((row) => row.split("").map((ch) => (ch === "1" ? 1 : 0))),
    }));
  }

  function goldSample(outIndex, outSize, inSize) {
    return Math.max(0, Math.min(inSize - 1, Math.floor((outIndex + 0.5) * inSize / outSize)));
  }

  function readGoldScore(rgba, width, height, card, prepared) {
    if (!card || !prepared.length) return null;
    const cw = card[2] - card[0];
    const ch = card[3] - card[1];
    const sx0 = card[0] + Math.round(cw * 0.42);
    const sx1 = card[2] - 4;
    const sy0 = card[1] + Math.round(ch * 0.22);
    const sy1 = card[1] + Math.round(ch * 0.48);
    const bw = sx1 - sx0;
    const bh = sy1 - sy0;
    if (bw < 8 || bh < 8) return null;
    const dark = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const p = ((sy0 + y) * width + (sx0 + x)) * 4;
        dark[y * bw + x] = (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3 < 175 ? 1 : 0;
      }
    }
    const proj = new Float64Array(bh);
    for (let y = 0; y < bh; y++) {
      let n = 0;
      for (let x = 0; x < bw; x++) n += dark[y * bw + x];
      proj[y] = n / bw;
    }
    let best = null;
    let bestSum = -1;
    let y = 0;
    while (y < bh) {
      if (proj[y] > 0.08) {
        const start = y;
        while (y < bh && proj[y] > 0.05) y += 1;
        let sum = 0;
        for (let i = start; i < y; i++) sum += proj[i];
        if (y - start >= 7 && sum > bestSum) {
          bestSum = sum;
          best = [start, y];
        }
      } else y += 1;
    }
    if (!best) return null;
    const gh = best[1] - best[0];
    const col = new Float64Array(bw);
    for (let x = 0; x < bw; x++) {
      let n = 0;
      for (let yy = 0; yy < gh; yy++) n += dark[(best[0] + yy) * bw + x];
      col[x] = n / gh;
    }
    const glyphs = [];
    let x = 0;
    while (x < bw) {
      if (col[x] > 0.18) {
        const start = x;
        while (x < bw && col[x] > 0.18) x += 1;
        const gw = x - start;
        const rows = [];
        let span = 0;
        for (let yy = 0; yy < gh; yy++) {
          const row = [];
          let any = 0;
          for (let xx = 0; xx < gw; xx++) {
            const bit = dark[(best[0] + yy) * bw + start + xx];
            row.push(bit);
            any |= bit;
          }
          if (any) span += 1;
          rows.push(row);
        }
        if (span >= gh * 0.6 && gw >= 3) glyphs.push(rows);
      } else x += 1;
    }
    if (glyphs.length !== 7) return null;
    const th = prepared[0].h;
    const tw = prepared[0].w;
    let text = "";
    let worst = 0;
    glyphs.forEach((rows) => {
      const grid = [];
      for (let yy = 0; yy < th; yy++) {
        const sy = goldSample(yy, th, rows.length);
        const row = [];
        for (let xx = 0; xx < tw; xx++) row.push(rows[sy][goldSample(xx, tw, rows[0].length)] ? 1 : 0);
        grid.push(row);
      }
      let bestCh = "";
      let bestErr = 1;
      prepared.forEach((digit) => {
        let diff = 0;
        for (let yy = 0; yy < th; yy++) {
          for (let xx = 0; xx < tw; xx++) if (grid[yy][xx] !== digit.grid[yy][xx]) diff += 1;
        }
        const err = diff / (th * tw);
        if (err < bestErr) {
          bestErr = err;
          bestCh = digit.ch;
        }
      });
      text += bestCh;
      if (bestErr > worst) worst = bestErr;
    });
    if (worst > 0.34 || !/^10\d{5}$/.test(text)) return null;
    const value = Number(text);
    if (value > 1010000) return null;
    const pad = Math.max(2, Math.round(gh * 0.14));
    return {
      score: value,
      text: String(value),
      error: worst,
      band: { x: sx0, y: sy0 + Math.max(0, best[0] - pad), w: bw, h: Math.min(bh, best[1] + pad) - Math.max(0, best[0] - pad) },
      tightAlts: [],
    };
  }

  function readExportScore(rgba, width, height, clip, preparedDigits) {
    if (!clip || !preparedDigits.length) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    const x0 = Math.max(0, clip[0]);
    const x1 = Math.min(width, clip[2]);
    const y0 = Math.max(0, clip[1]);
    const y1 = Math.min(height, clip[3]);
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 24 || bh < 12) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    const dark = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < bw; x += 1) {
        const p = ((y0 + y) * width + (x0 + x)) * 4;
        dark[y * bw + x] = (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3 < 130 ? 1 : 0;
      }
    }
    const proj = new Float64Array(bh);
    for (let y = 0; y < bh; y += 1) {
      let n = 0;
      for (let x = 0; x < bw; x += 1) n += dark[y * bw + x];
      proj[y] = n / bw;
    }
    let band = null;
    let bestSum = -1;
    let y = 0;
    while (y < bh) {
      if (proj[y] > 0.06) {
        const start = y;
        while (y < bh && proj[y] > 0.035) y += 1;
        let sum = 0;
        for (let i = start; i < y; i += 1) sum += proj[i];
        if (y - start >= 7 && sum > bestSum) {
          bestSum = sum;
          band = [start, y];
        }
      } else y += 1;
    }
    if (!band) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    const gh = band[1] - band[0];
    const col = new Float64Array(bw);
    for (let x = 0; x < bw; x += 1) {
      let n = 0;
      for (let yy = 0; yy < gh; yy += 1) n += dark[(band[0] + yy) * bw + x];
      col[x] = n / gh;
    }
    const glyphs = [];
    let x = 0;
    while (x < bw) {
      if (col[x] > 0.16) {
        const start = x;
        while (x < bw && col[x] > 0.1) x += 1;
        const gw = x - start;
        let top = gh;
        let bot = -1;
        const bits = new Uint8Array(gh * gw);
        for (let yy = 0; yy < gh; yy += 1) {
          for (let xx = 0; xx < gw; xx += 1) {
            const bit = dark[(band[0] + yy) * bw + start + xx];
            bits[yy * gw + xx] = bit;
            if (!bit) continue;
            if (yy < top) top = yy;
            if (yy > bot) bot = yy;
          }
        }
        const tall = bot - top + 1;
        if (gw >= 2 && tall >= gh * 0.55 && top < gh * 0.35) glyphs.push({ bits, w: gw, h: gh, tall, at: start });
      } else x += 1;
    }
    if (glyphs.length < 7) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    const gaps = [];
    for (let i = 1; i < glyphs.length; i += 1) {
      gaps.push({ i, w: glyphs[i].at - (glyphs[i - 1].at + glyphs[i - 1].w) });
    }
    const commas = gaps.slice().sort((a, b) => b.w - a.w).slice(0, 2).sort((a, b) => a.i - b.i);
    const rest = gaps.filter((gap) => gap !== commas[0] && gap !== commas[1]);
    const restMax = rest.reduce((max, gap) => Math.max(max, gap.w), 0);
    if (commas.length < 2 || commas[0].w < 4 || commas[1].w < 4 || commas[0].w < restMax + 2) {
      return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    }
    const groups = [
      glyphs.slice(0, commas[0].i),
      glyphs.slice(commas[0].i, commas[1].i),
      glyphs.slice(commas[1].i),
    ];
    const counts = [1, 3, 3];
    const slices = [];
    groups.forEach((group, index) => {
      if (!group.length) return;
      const left = group[0].at;
      const right = group[group.length - 1].at + group[group.length - 1].w;
      const count = counts[index];
      const step = (right - left) / count;
      for (let i = 0; i < count; i += 1) {
        const a = Math.max(0, Math.round(left + i * step));
        const b = Math.min(bw, Math.round(left + (i + 1) * step));
        const gw = Math.max(1, b - a);
        const bits = new Uint8Array(gh * gw);
        for (let yy = 0; yy < gh; yy += 1) {
          for (let xx = 0; xx < gw; xx += 1) bits[yy * gw + xx] = dark[(band[0] + yy) * bw + a + xx] || 0;
        }
        slices.push({ bits, w: gw, h: gh });
      }
    });
    if (slices.length !== 7) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    let text = "";
    let worst = 0;
    slices.forEach((glyph) => {
      const read = classifyGlyph(glyph, preparedDigits);
      text += read.ch;
      if (read.err > worst) worst = read.err;
    });
    if (!/^10\d{5}$/.test(text)) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    const value = Number(text);
    if (value > 1010000) return { score: null, text: "", error: 1, band: null, tightAlts: [] };
    return {
      score: value,
      text: String(value),
      error: worst,
      band: { x: x0, y: y0 + band[0], w: bw, h: gh },
      tightAlts: [],
    };
  }

  function prepareDeepDigits(file) {
    if (!file || !file.digits) return [];
    const th = file.h || 16;
    const tw = file.w || 12;
    return file.digits.map((digit) => ({
      ch: digit.ch,
      h: th,
      w: tw,
      grid: digit.rows.map((row) => row.split("").map((ch) => (ch === "1" ? 1 : 0))),
    }));
  }

  function resizeAverage(glyph, tw, th) {
    const grid = [];
    for (let y = 0; y < th; y += 1) {
      const y0 = Math.floor(y * glyph.h / th);
      const y1 = Math.max(y0 + 1, Math.floor((y + 1) * glyph.h / th));
      const row = [];
      for (let x = 0; x < tw; x += 1) {
        const x0 = Math.floor(x * glyph.w / tw);
        const x1 = Math.max(x0 + 1, Math.floor((x + 1) * glyph.w / tw));
        let sum = 0;
        let n = 0;
        for (let yy = y0; yy < y1; yy += 1) {
          for (let xx = x0; xx < x1; xx += 1) {
            sum += glyph.bits[yy * glyph.w + xx] ? 1 : 0;
            n += 1;
          }
        }
        row.push(n && sum / n >= 0.35 ? 1 : 0);
      }
      grid.push(row);
    }
    return grid;
  }

  function classifyDeep(glyph, library) {
    const grid = resizeAverage(glyph, library[0].w, library[0].h);
    let bestCh = library[0].ch;
    let bestErr = 1;
    const byCh = new Map();
    library.forEach((digit) => {
      let diff = 0;
      const n = grid.length * grid[0].length;
      for (let y = 0; y < grid.length; y += 1) {
        for (let x = 0; x < grid[0].length; x += 1) if (grid[y][x] !== digit.grid[y][x]) diff += 1;
      }
      const err = diff / n;
      if (err < bestErr) {
        bestErr = err;
        bestCh = digit.ch;
      }
      const prev = byCh.get(digit.ch);
      if (prev == null || err < prev) byCh.set(digit.ch, err);
    });
    const ranked = [...byCh.entries()].filter(([ch]) => ch !== bestCh).sort((a, b) => a[1] - b[1]);
    return {
      ch: bestCh,
      err: bestErr,
      second: ranked[0] ? ranked[0][0] : "",
      secondErr: ranked[0] ? ranked[0][1] : 1,
    };
  }

  function decodeGlyphScore(glyphs, classifyFn, normalizeFn) {
    const normalize = normalizeFn || normalizeScore;
    if (!glyphs.length) return null;
    const windows = [];
    if (glyphs.length <= 7) windows.push(glyphs);
    else {
      for (let i = 0; i <= glyphs.length - 7; i++) windows.push(glyphs.slice(i, i + 7));
    }
    let best = null;
    windows.forEach((slice) => {
      const reads = slice.map(classifyFn);
      const chars = reads.map((item) => item.ch).join("");
      const score = normalize(chars);
      const error = Math.max(...reads.map((item) => item.err));
      if (score == null) return;
      if (!best || error < best.error) best = { score, text: String(score), error, reads, chars };
    });
    if (best) return best;
    const reads = glyphs.map(classifyFn);
    return {
      score: null,
      text: reads.map((item) => item.ch).join(""),
      error: Math.max(...reads.map((item) => item.err)),
      reads,
      chars: reads.map((item) => item.ch).join(""),
    };
  }

  function readScore(rgba, width, height, cell, side, preparedDigits, deepLibrary) {
    const found = scoreGlyphs(rgba, width, height, cell, side);
    if (!found.glyphs.length) return { score: null, text: "", error: 1, band: found.band, tightAlts: [] };
    if (cell.chunibot) {
      const shallow = decodeGlyphScore(found.glyphs, (glyph) => classifyGlyph(glyph, preparedDigits), normalizeChunibotScore);
      const deep = deepLibrary && deepLibrary.length
        ? decodeGlyphScore(found.glyphs, (glyph) => classifyDeep(glyph, deepLibrary), normalizeChunibotScore)
        : null;
      const pick = [shallow, deep].filter((item) => item && item.score != null).sort((a, b) => a.error - b.error)[0]
        || shallow || deep;
      const accepted = pick && pick.score != null ? pick.score : null;
      return {
        score: accepted,
        text: accepted == null ? (pick ? pick.chars : "") : String(accepted),
        error: pick ? pick.error : 1,
        band: found.band,
        tightAlts: [],
      };
    }
    const useDeep = cell.scoreClip && deepLibrary && deepLibrary.length;
    const reads = found.glyphs.map((glyph) => (useDeep ? classifyDeep(glyph, deepLibrary) : classifyGlyph(glyph, preparedDigits)));
    const eightNotZero = (item) => useDeep && item.ch === "0" && item.second === "8" && item.secondErr - item.err < 0.012;
    const chars = reads.map((item) => (eightNotZero(item) ? "8" : item.ch));
    const score = normalizeScore(chars.join(""));
    const tightAlts = [];
    reads.forEach((item, index) => {
      if (item.secondErr - item.err > 0.035) return;
      const pair = item.ch + item.second;
      if (pair !== "68" && pair !== "86") return;
      const trial = chars.slice();
      trial[index] = item.second;
      const alt = normalizeScore(trial.join(""));
      if (alt == null || alt === score || Math.abs(alt - score) < 1000) return;
      if (!tightAlts.includes(alt)) tightAlts.push(alt);
    });
    const error = Math.max(...reads.map((item) => item.err));
    const margin = Math.min(...reads.map((item) => {
      const gap = item.secondErr - item.err;
      return eightNotZero(item) ? Math.max(gap, 0.012) : gap;
    }));
    const glyphH = found.glyphs.reduce((max, glyph) => Math.max(max, glyph.h), 0);
    const limit = useDeep && glyphH >= 16 && margin >= 0.012 ? 0.28 : 0.2;
    const accepted = useDeep && error > limit ? null : score;
    return { score: accepted, text: accepted == null ? chars.join("") : String(accepted), error, band: found.band, tightAlts };
  }

function hashCrop(rgba, width, box) {
  const bw = box[2] - box[0];
  const bh = box[3] - box[1];
  const side = Math.min(bw, bh);
  const x0 = box[0];
  const y0 = box[1];
  const inset = Math.max(1, Math.round(side * 0.1));
  const samples = (tw, th) => {
    const out = new Float64Array(tw * th);
    const span = Math.max(1, side - inset * 2);
    const left = x0 + inset;
    const top = y0 + inset;
    for (let y = 0; y < th; y++) {
      const yStart = top + (y * span) / th;
      const yEnd = top + ((y + 1) * span) / th;
      const y0i = Math.max(0, Math.floor(yStart));
      const y1i = Math.min(top + span, Math.ceil(yEnd));
      for (let x = 0; x < tw; x++) {
        const xStart = left + (x * span) / tw;
        const xEnd = left + ((x + 1) * span) / tw;
        const x0i = Math.max(0, Math.floor(xStart));
        const x1i = Math.min(left + span, Math.ceil(xEnd));
        let sum = 0;
        let n = 0;
        for (let yy = y0i; yy < y1i; yy++) {
          for (let xx = x0i; xx < x1i; xx++) {
            sum += luma(rgba, width, xx, yy);
            n += 1;
          }
        }
        out[y * tw + x] = n ? sum / n : 0;
      }
    }
    return out;
  };
    const dpx = samples(9, 8);
    let dhash = 0n;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) dhash = (dhash << 1n) | (dpx[y * 9 + x] > dpx[y * 9 + x + 1] ? 1n : 0n);
    }
    const apx = samples(8, 8);
    let sum = 0;
    for (let i = 0; i < apx.length; i++) sum += apx[i];
    const avg = sum / apx.length;
    let ahash = 0n;
    for (let i = 0; i < apx.length; i++) ahash = (ahash << 1n) | (apx[i] > avg ? 1n : 0n);
    return { dhash, ahash };
  }

  function matchJacket(rgba, width, box, songs) {
    const hash = hashCrop(rgba, width, box);
    const d0 = Number(hash.dhash & 0xffffffffn) >>> 0;
    const d1 = Number(hash.dhash >> 32n) >>> 0;
    const h0 = Number(hash.ahash & 0xffffffffn) >>> 0;
    const h1 = Number(hash.ahash >> 32n) >>> 0;
    const ranked = [];
    for (let i = 0; i < songs.length; i += 1) {
      const song = songs[i];
      const dist = pop32(d0 ^ song.d0) + pop32(d1 ^ song.d1) + pop32(h0 ^ song.h0) + pop32(h1 ^ song.h1);
      let pos = ranked.length;
      while (pos > 0 && dist < ranked[pos - 1].dist) pos -= 1;
      if (pos >= 8) continue;
      ranked.splice(pos, 0, { song, dist });
      if (ranked.length > 8) ranked.pop();
    }
    if (ranked.length > 1 && ranked[1].dist - ranked[0].dist <= 2 && ranked[0].song.w && !ranked[1].song.w) {
      const swap = ranked[0];
      ranked[0] = ranked[1];
      ranked[1] = swap;
    }
    const best = ranked[0] || null;
    const second = ranked[1] || null;
    return {
      song: best ? best.song : null,
      alt: second ? second.song : null,
      dist: best ? best.dist : 99,
      gap: best && second ? second.dist - best.dist : 0,
      cands: ranked.slice(0, 8),
    };
  }

function defaultChart(song) {
  let pick = -1;
  let best = -1;
  (song.c || []).forEach((value, index) => {
    if (value > 0 && value > best) {
      best = value;
      pick = index;
    }
  });
  if (pick >= 0) return pick;
  const levels = song.l || [];
  for (let index = levels.length - 1; index >= 0; index -= 1) {
    if (levels[index]) return index;
  }
  return -1;
}

function confidence(dist, gap, score, scoreError) {
  const jacketGood = dist <= 20 && gap >= 12;
  const jacketOk = dist <= 34;
  const scoreGood = score != null && scoreError < 0.16;
  if (jacketGood && scoreGood) return "high";
  if (jacketOk || jacketGood) return "mid";
  return "low";
}

  function headerDigit(glyph, preparedDigits) {
    let ink = 0;
    const col = new Float64Array(glyph.w);
    for (let i = 0; i < glyph.bits.length; i++) {
      if (!glyph.bits[i]) continue;
      ink += 1;
      col[i % glyph.w] += 1;
    }
    const fill = glyph.bits.length ? ink / glyph.bits.length : 0;
    if (glyph.w / glyph.h < 0.42 && fill > 0.62) return { ch: "1", err: 0.08 };
    let run = 0;
    let stem = 0;
    for (let x = 0; x < glyph.w; x++) {
      if (col[x] / glyph.h >= 0.88) {
        run += 1;
        if (run > stem) stem = run;
      } else run = 0;
    }
    if (stem >= Math.round(glyph.h * 0.12) && stem <= Math.round(glyph.h * 0.4) && stem < glyph.w * 0.55) {
      return { ch: "1", err: 0.08 };
    }
    const read = classifyGlyph(glyph, preparedDigits);
    if (read.ch === "0" && read.second === "6" && read.secondErr - read.err < 0.1) {
      const y0 = Math.round(glyph.h * 0.4);
      const y1 = Math.round(glyph.h * 0.62);
      let mid = 0;
      let n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = 0; x < glyph.w; x++) {
          mid += glyph.bits[y * glyph.w + x] ? 1 : 0;
          n += 1;
        }
      }
      if (n && mid / n > 0.65) return { ch: "6", err: read.secondErr };
    }
    return read;
  }

  function headerInk(rgba, width, x, y) {
    const p = (y * width + x) * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    if (r > 180 && b < 100) return 0;
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    return hi < 165 && hi - lo < 90 ? 1 : 0;
  }

  function colorInk(rgba, width, x, y) {
    const p = (y * width + x) * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    return hi - lo > 40 && (r + g + b) / 3 < 230 ? 1 : 0;
  }

  function glyphInkSpan(glyph) {
    let top = glyph.h;
    let bot = -1;
    for (let i = 0; i < glyph.bits.length; i++) {
      if (!glyph.bits[i]) continue;
      const yy = Math.floor(i / glyph.w);
      if (yy < top) top = yy;
      if (yy > bot) bot = yy;
    }
    return bot < 0 ? 0 : bot - top + 1;
  }

  function scanHeaderRating(rgba, width, height, preparedDigits, box, inkAt, rowEnter, rowKeep, colThr, maxFrac) {
    const x0 = Math.round(width * box[0]);
    const x1 = Math.round(width * box[1]);
    const y0 = Math.round(height * box[2]);
    const y1 = Math.round(height * box[3]);
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 24 || bh < 12) return null;
    const dark = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) dark[y * bw + x] = inkAt(rgba, width, x0 + x, y0 + y);
    }
    const proj = new Float64Array(bh);
    for (let y = 0; y < bh; y++) {
      let n = 0;
      for (let x = 0; x < bw; x++) n += dark[y * bw + x];
      proj[y] = n / bw;
    }
    let best = null;
    let bestH = 0;
    let y = 0;
    while (y < bh) {
      if (proj[y] < rowEnter) {
        y += 1;
        continue;
      }
      const start = y;
      while (y < bh && proj[y] >= rowKeep) y += 1;
      const lineH = y - start;
      if (lineH < 6 || lineH > Math.round(height * maxFrac)) continue;
      const col = new Float64Array(bw);
      for (let x = 0; x < bw; x++) {
        let n = 0;
        for (let yy = start; yy < y; yy++) n += dark[yy * bw + x];
        col[x] = n / lineH;
      }
      const glyphs = [];
      let x = 0;
      while (x < bw) {
        if (col[x] >= colThr) {
          const from = x;
          while (x < bw && col[x] >= colThr) x += 1;
          const gw = x - from;
          if (gw < 1) continue;
          const bits = new Uint8Array(lineH * gw);
          for (let yy = 0; yy < lineH; yy++) bits.set(dark.subarray((start + yy) * bw + from, (start + yy) * bw + x), yy * gw);
          const prev = glyphs[glyphs.length - 1];
          glyphs.push({ bits, w: gw, h: lineH, gap: prev ? from - prev.end : 0, end: x });
        } else x += 1;
      }
      const split = Math.max(6, Math.round(lineH * 0.55));
      const groups = [[]];
      glyphs.forEach((glyph) => {
        if (glyph.gap >= split && glyph.gap < lineH * 4 && groups[groups.length - 1].length) groups.push([]);
        groups[groups.length - 1].push(glyph);
      });
      groups.forEach((group) => {
        if (group.length < 4 || group.length > 6) return;
        const reads = group.map((glyph) => {
          const narrow = glyph.w <= Math.max(2, Math.round(lineH * 0.22));
          const short = glyphInkSpan(glyph) < lineH * 0.45;
          if (narrow || short) return { ch: ".", err: 0 };
          return headerDigit(glyph, preparedDigits);
        });
        let text = reads.map((item) => item.ch).join("");
        if (/^\d{5}$/.test(text)) text = text.slice(0, 2) + "." + text.slice(2);
        const found = text.match(/^(\d{1,2})\.(\d{2,4})$/);
        const digits = reads.filter((item) => item.ch !== ".");
        const err = digits.reduce((sum, item) => sum + item.err, 0);
        if (!found) return;
        const value = Number(found[1] + "." + found[2]);
        const meanErr = digits.length ? err / digits.length : 1;
        if (value < 10 || value > 18.5 || meanErr > 0.55) return;
        if (lineH >= bestH) {
          bestH = lineH;
          best = value;
        }
      });
    }
    return best == null ? null : { value: best, lineH: bestH };
  }

  function readHeaderRating(rgba, width, height, preparedDigits) {
    const left = scanHeaderRating(
      rgba, width, height, preparedDigits,
      [0.02, 0.42, 0.03, 0.16],
      headerInk, 0.16, 0.15, 0.35, 0.045,
    );
    const right = scanHeaderRating(
      rgba, width, height, preparedDigits,
      [0.7, 0.99, 0.08, 0.24],
      colorInk, 0.1, 0.08, 0.12, 0.08,
    );
    if (left && right) return (right.lineH > left.lineH ? right : left).value;
    return (right || left || {}).value || null;
  }

  function resizeBits(bits, sw, sh, tw, th) {
    const out = new Uint8Array(tw * th);
    for (let y = 0; y < th; y++) {
      const sy = nearestIndex(y, th, sh);
      for (let x = 0; x < tw; x++) out[y * tw + x] = bits[sy * sw + nearestIndex(x, tw, sw)] ? 1 : 0;
    }
    return out;
  }

  function constantBits(rgba, width, height, cell, side) {
    const box = cell.box;
    const x1 = box ? box[2] : Math.round(cell.cx + side / 2);
    const y0 = box ? box[1] : Math.round(cell.cy - side / 2);
    const jacketH = Math.max(side, box ? box[3] - box[1] : side);
    const sx0 = x1 + 1;
    const zw = Math.min(width - sx0, Math.round(jacketH * 2.2));
    const zh = Math.min(height - y0, Math.round(jacketH * 1.15));
    if (zw < 16 || zh < 16) return null;
    const dark = new Uint8Array(zw * zh);
    for (let y = 0; y < zh; y++) {
      for (let x = 0; x < zw; x++) dark[y * zw + x] = luma(rgba, width, sx0 + x, y0 + y) < 150 ? 1 : 0;
    }
    const proj = new Float64Array(zh);
    for (let y = 0; y < zh; y++) {
      let n = 0;
      for (let x = 0; x < zw; x++) n += dark[y * zw + x];
      proj[y] = n / zw;
    }
    let band = null;
    for (let y = Math.floor(zh * 0.5); y < zh;) {
      if (proj[y] > 0.05) {
        const start = y;
        while (y < zh && proj[y] > 0.05) y += 1;
        const maxBand = jacketH > 70 ? Math.round(jacketH * 0.16) : 6;
        if (y - start >= 3 && y - start <= maxBand) {
          band = [start, y];
          break;
        }
      } else y += 1;
    }
    if (!band) return null;
    const xStart = Math.floor(jacketH * 0.72);
    const xw = Math.round(jacketH * 0.38);
    if (xStart + 4 >= zw) return null;
    const xEnd = Math.min(zw, xStart + xw);
    const bh = band[1] - band[0];
    const bw = xEnd - xStart;
    let left = 0;
    let right = bw;
    const col = new Uint8Array(bw);
    for (let x = 0; x < bw; x++) {
      for (let y = 0; y < bh; y++) if (dark[(band[0] + y) * zw + xStart + x]) col[x] = 1;
    }
    while (left < bw && !col[left]) left += 1;
    while (right > left && !col[right - 1]) right -= 1;
    if (right - left < 4) return null;
    const trimmed = new Uint8Array(bh * (right - left));
    for (let y = 0; y < bh; y++) {
      for (let x = left; x < right; x++) trimmed[y * (right - left) + (x - left)] = dark[(band[0] + y) * zw + xStart + x];
    }
    return resizeBits(trimmed, right - left, bh, 24, 10);
  }

  function bitsMismatch(a, b) {
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff += 1;
    return diff / a.length;
  }

  function chartMatching(song, readConstant) {
    if (!song || readConstant == null) return -1;
    let pick = -1;
    let best = 0.051;
    (song.c || []).forEach((value, index) => {
      if (!(value > 0)) return;
      const gap = Math.abs(value - readConstant);
      if (gap < best) {
        best = gap;
        pick = index;
      }
    });
    return pick;
  }

  function catalogConstant(cell) {
    if (!cell.song || cell.chart < 0) return null;
    const value = cell.song.c[cell.chart];
    return value > 0 ? value : null;
  }

  function learnConstants(cells) {
    const buckets = new Map();
    cells.forEach((cell) => {
      const constant = catalogConstant(cell);
      if (!cell.constBits || !(constant > 0) || cell.dist > 20 || cell.gap < 12) return;
      const key = constant.toFixed(1);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(cell.constBits);
    });
    const protos = [];
    buckets.forEach((list, key) => {
      const proto = new Uint8Array(list[0].length);
      const sum = new Float64Array(list[0].length);
      list.forEach((bits) => {
        for (let i = 0; i < bits.length; i++) sum[i] += bits[i];
      });
      for (let i = 0; i < proto.length; i++) proto[i] = sum[i] / list.length >= 0.5 ? 1 : 0;
      protos.push({ value: Number(key), proto });
    });
    cells.forEach((cell) => {
      cell.readConstant = null;
      cell.constGap = 0;
      if (!cell.constBits || protos.length < 2) return;
      const ranked = protos.map((item) => ({
        value: item.value,
        gap: bitsMismatch(cell.constBits, item.proto),
      })).sort((a, b) => a.gap - b.gap);
      cell.readConstant = ranked[0].value;
      cell.constGap = ranked.length > 1 ? ranked[1].gap - ranked[0].gap : 1;
    });
  }

  function assignCharts(cells) {
    cells.forEach((cell) => {
      if (cell.colorChart >= 0) {
        cell.chart = cell.colorChart;
        return;
      }
      if (!cell.song) {
        cell.chart = -1;
        return;
      }
      const matched = cell.constGap >= 0.04 ? chartMatching(cell.song, cell.readConstant) : -1;
      cell.chart = matched >= 0 ? matched : defaultChart(cell.song);
    });
  }

  function chartConstant(song, chart) {
    if (!song || chart < 0) return null;
    const value = song.c[chart];
    return value > 0 ? value : null;
  }

  function sectionBreak(cells, index) {
    if (index <= 0) return false;
    const prev = cells[index - 1].section || "";
    const cur = cells[index].section || "";
    return !!(prev && cur && prev !== cur);
  }

  function markScoreSections(cells) {
    if (cells.some((cell) => cell.section)) return;
    if (cells.length < 45 || cells.length > 55) return;
    cells.forEach((cell, index) => {
      cell.section = index < 30 ? "b30" : "n20";
    });
  }

  function repairScores(cells) {
    const candidates = [];
    cells.forEach((cell, index) => {
      if (catalogConstant(cell) && cell.tightAlts && cell.tightAlts.length) candidates.push(index);
    });
    if (candidates.length > 12) candidates.length = 12;
    const base = cells.map((cell) => cell.score);
    function cost(mask) {
      let penalty = 0;
      let flips = 0;
      let prev = null;
      for (let index = 0; index < cells.length; index++) {
        if (sectionBreak(cells, index)) prev = null;
        const bit = candidates.indexOf(index);
        const score = bit >= 0 && (mask & (1 << bit)) ? cells[index].tightAlts[0] : base[index];
        if (bit >= 0 && (mask & (1 << bit))) flips += 1;
        const value = chartRating(score, catalogConstant(cells[index]));
        if (value == null) continue;
        if (prev != null && value > prev + 0.012) penalty += value - prev;
        prev = value;
      }
      return penalty + flips * 0.04;
    }
    let bestMask = 0;
    let bestCost = cost(0);
    const limit = 1 << candidates.length;
    for (let mask = 1; mask < limit; mask++) {
      const value = cost(mask);
      if (value < bestCost - 1e-9) {
        bestCost = value;
        bestMask = mask;
      }
    }
    candidates.forEach((index, bit) => {
      if (!(bestMask & (1 << bit))) return;
      cells[index].score = cells[index].tightAlts[0];
      cells[index].scoreFixed = true;
    });
  }

  function riseSum(cells, useRead) {
    let penalty = 0;
    let prev = null;
    cells.forEach((cell, index) => {
      if (sectionBreak(cells, index)) prev = null;
      const catalog = catalogConstant(cell);
      const printed = cell.readConstant != null && cell.constGap >= 0.03 ? cell.readConstant : null;
      const constant = useRead[index] ? (printed || catalog) : (catalog || (cell.constGap >= 0.04 ? printed : null));
      const value = chartRating(cell.score, constant);
      if (value == null) return;
      if (prev != null && value > prev + 0.012) penalty += value - prev;
      prev = value;
    });
    return penalty;
  }

  function chooseConstants(cells) {
    cells.forEach((cell) => {
      cell.usedConstant = catalogConstant(cell);
      cell.constantFromImage = false;
    });
  }

  function lockByRatingOrder(cells) {
    let prev = null;
    cells.forEach((cell, index) => {
      if (sectionBreak(cells, index)) prev = null;
      const chart = cell.chart;
      const bestDist = cell.cands && cell.cands.length ? cell.cands[0].dist : cell.dist;
      const pool = [];
      const push = (song, dist) => {
        if (!song || pool.some((item) => item.song.id === song.id) || dist > bestDist + 12) return;
        const constant = chartConstant(song, chart);
        pool.push({ song, dist, constant, rating: chartRating(cell.score, constant) });
      };
      (cell.cands || []).forEach((cand) => push(cand.song, cand.dist));
      push(cell.song, cell.dist);
      const rise = (item) => {
        if (item.rating == null || prev == null) return 0;
        return Math.max(0, item.rating - prev - 0.02);
      };
      pool.sort((a, b) => rise(a) - rise(b) || a.dist - b.dist);
      const current = pool.find((item) => cell.song && item.song.id === cell.song.id) || pool[0];
      const better = current && pool.find((item) => item.song.id !== current.song.id && rise(item) + 0.015 < rise(current) && item.dist <= bestDist);
      const pick = better || current;
      if (pick && cell.song && pick.song.id !== cell.song.id) {
        cell.song = pick.song;
        cell.dist = pick.dist;
        cell.retargeted = true;
        cell.alt = null;
        cell.gap = pick.dist;
      }
      cell.picks = pool.slice(0, 4).map((item) => ({
        id: item.song.id,
        dist: item.dist,
        constant: item.constant,
      }));
      const locked = chartRating(cell.score, chartConstant(cell.song, chart));
      if (locked != null) prev = locked;
    });
  }

  function chooseByConstant(cells) {
    cells.forEach((cell) => {
      const chart = cell.chart;
      const want = cell.readConstant;
      const ranked = (cell.cands || []).map((cand) => {
        const constant = chartConstant(cand.song, chart);
        let cost = cand.dist;
        if (want != null && constant != null) cost += Math.abs(constant - want) * 50;
        else if (want != null) cost += 6;
        return { song: cand.song, dist: cand.dist, constant, cost };
      }).sort((a, b) => a.cost - b.cost || a.dist - b.dist);
      const bestDist = cell.cands && cell.cands.length ? cell.cands[0].dist : cell.dist;
      const current = chartConstant(cell.song, chart);
      const gapNow = want != null && current != null ? Math.abs(current - want) : null;
      const pick = ranked.find((item) => gapNow != null && item.song && cell.song && item.song.id !== cell.song.id && item.dist <= bestDist + 12 && item.dist <= 40 && item.constant != null && Math.abs(item.constant - want) + 0.3 < gapNow);
      if (pick) {
        cell.song = pick.song;
        cell.dist = pick.dist;
        cell.retargeted = true;
        cell.alt = null;
        cell.gap = pick.dist;
      }
      const picks = [];
      const seen = new Set();
      function addPick(song, dist, constant) {
        if (!song || seen.has(song.id) || picks.length >= 4) return;
        seen.add(song.id);
        picks.push({ id: song.id, dist, constant });
      }
      if (cell.song) addPick(cell.song, cell.dist, chartConstant(cell.song, chart));
      const bestHash = cell.cands && cell.cands[0];
      if (bestHash) addPick(bestHash.song, bestHash.dist, chartConstant(bestHash.song, chart));
      ranked.forEach((item) => {
        if (item.dist > bestDist + 12) return;
        addPick(item.song, item.dist, item.constant);
      });
      cell.picks = picks;
    });
  }

  function chartNear(song, readConstant, tolerance) {
    if (!song || readConstant == null) return -1;
    let pick = -1;
    let best = tolerance;
    (song.c || []).forEach((value, index) => {
      if (!(value > 0)) return;
      const gap = Math.abs(value - readConstant);
      if (gap <= best) {
        best = gap;
        pick = index;
      }
    });
    return pick;
  }

  function retargetByConstant(cells) {
    cells.forEach((cell) => {
      if (cell.constGap < 0.06 || cell.readConstant == null || cell.dist < 28 || !cell.song) return;
      const current = catalogConstant(cell);
      if (current != null && Math.abs(current - cell.readConstant) < 0.3) return;
      let best = null;
      (cell.cands || []).forEach((cand) => {
        if (!cand.song || cand.dist > cell.dist + 8) return;
        const chart = chartMatching(cand.song, cell.readConstant);
        if (chart < 0) return;
        if (!best || cand.dist < best.dist) best = cand;
      });
      if (!best || best.song.id === cell.song.id) return;
      cell.song = best.song;
      cell.chart = chartMatching(best.song, cell.readConstant);
      cell.dist = best.dist;
      cell.alt = null;
      cell.gap = best.dist;
      cell.retargeted = true;
    });
  }

  function suggestSong(cell) {
    if (!cell.song || cell.dist < 28 || cell.readConstant == null || cell.retargeted) return null;
    const current = catalogConstant(cell);
    if (current != null && Math.abs(current - cell.readConstant) < 0.25) return null;
    let best = null;
    (cell.cands || []).forEach((cand) => {
      if (!cand.song || cand.song.id === cell.song.id || cand.dist > cell.dist + 8) return;
      const chart = chartNear(cand.song, cell.readConstant, 0.15);
      if (chart < 0) return;
      if (!best || cand.dist < best.dist) best = { song: cand.song, dist: cand.dist, chart };
    });
    return best;
  }

  function titleBox(cell, side) {
    const x1 = cell.box[2];
    const y0 = cell.box[1];
    if (cell.menu) {
      const right = cell.buttonX || x1 + side;
      return {
        x: x1 + 2,
        y: y0 - Math.round(side * 0.16),
        w: Math.max(8, Math.round(right - x1 - side * 0.42)),
        h: Math.max(8, Math.round(side * 0.28)),
      };
    }
    if (cell.pastel || cell.chunibot || cell.ori || cell.board) {
      const right = cell.cardRight || x1 + Math.round(side * 1.55);
      return {
        x: x1 + 2,
        y: y0 + Math.round(side * 0.02),
        w: Math.max(8, right - x1 - 6),
        h: Math.max(12, Math.round(side * (cell.chunibot || cell.ori || cell.board ? 0.2 : 0.18))),
      };
    }
    return {
      x: x1 + 2,
      y: y0,
      w: Math.round(side * 1.55),
      h: Math.round(side * 0.34),
    };
  }

  function constantFromRating(score, rating) {
    if (score == null || rating == null) return null;
    if (score >= 1009000) return rating - 2.15;
    if (score >= 1007500) return rating - 2 - (score - 1007500) / 10000;
    if (score >= 1005000) return rating - 1.5 - (score - 1005000) / 5000;
    if (score >= 1000000) return rating - 1 - (score - 1000000) / 10000;
    if (score >= 975000) return rating - (score - 975000) / 25000;
    if (score >= 900000) return rating + 5 - (score - 900000) / 15000;
    if (score > 800000) return 5 + (2 * rating) / ((score - 700000) / 100000);
    if (score > 500000) return 5 + (2 * rating) / ((score - 500000) / 300000);
    return null;
  }

  function ratingBits(rgba, width, height, box) {
    const side = box[2] - box[0];
    const x0 = Math.min(width - 1, box[2] + Math.round(side * 0.48));
    const y0 = Math.max(0, box[1] + Math.round(side * 0.8));
    const bw = Math.max(8, Math.round(side * 0.62));
    const bh = Math.max(4, Math.round(side * 0.16));
    const x1 = Math.min(width, x0 + bw);
    const y1 = Math.min(height, y0 + bh);
    const ww = x1 - x0;
    const hh = y1 - y0;
    if (ww < 8 || hh < 4) return null;
    const mask = new Uint8Array(ww * hh);
    let ink = 0;
    for (let y = 0; y < hh; y++) {
      for (let x = 0; x < ww; x++) {
        const p = ((y0 + y) * width + (x0 + x)) * 4;
        const R = rgba[p];
        const G = rgba[p + 1];
        const B = rgba[p + 2];
        const on = R > 165 && G > 125 && B < 215 && (R + G) / 2 - B > 26 && G < 248;
        if (on) {
          mask[y * ww + x] = 1;
          ink += 1;
        }
      }
    }
    if (ink < 8) return null;
    const tw = 28;
    const th = 8;
    const bits = new Uint8Array(tw * th);
    for (let y = 0; y < th; y++) {
      const sy = Math.min(hh - 1, Math.floor((y * hh) / th));
      for (let x = 0; x < tw; x++) {
        const sx = Math.min(ww - 1, Math.floor((x * ww) / tw));
        bits[y * tw + x] = mask[sy * ww + sx];
      }
    }
    return bits;
  }

  function learnRatings(cells) {
    const buckets = new Map();
    cells.forEach((cell) => {
      const rating = chartRating(cell.score, catalogConstant(cell));
      if (!cell.rateBits || cell.dist > 18 || cell.gap < 8 || rating == null) return;
      const key = gameRating(rating).toFixed(2);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(cell.rateBits);
    });
    const protos = [];
    buckets.forEach((list, key) => {
      const proto = new Uint8Array(list[0].length);
      const sum = new Float64Array(list[0].length);
      list.forEach((bits) => {
        for (let i = 0; i < bits.length; i++) sum[i] += bits[i];
      });
      for (let i = 0; i < proto.length; i++) proto[i] = sum[i] / list.length >= 0.5 ? 1 : 0;
      protos.push({ value: Number(key), proto });
    });
    cells.forEach((cell) => {
      cell.rating = null;
      cell.ratingGap = 0;
      if (!cell.rateBits || protos.length < 3) return;
      const ranked = protos.map((item) => ({
        value: item.value,
        gap: bitsMismatch(cell.rateBits, item.proto),
      })).sort((a, b) => a.gap - b.gap);
      cell.rating = ranked[0].value;
      cell.ratingGap = ranked.length > 1 ? ranked[1].gap - ranked[0].gap : 1;
    });
  }

  function rematchByRating(cells, rgba, width, songs) {
    cells.forEach((cell) => {
      const implied = constantFromRating(cell.score, cell.rating);
      cell.impliedConstant = implied;
      if (implied == null || cell.ratingGap < 0.04 || cell.chart < 0 || !cell.rawBox) return;
      if (implied < 1 || implied > 16.6) return;
      const subset = songs.filter((song) => {
        const value = song.c[cell.chart];
        if (!(value > 0)) return true;
        return Math.abs(value - implied) <= 0.3;
      });
      if (subset.length < 12) return;
      const jacket = matchJacket(rgba, width, cell.rawBox, subset);
      if (!jacket.song) return;
      if (jacket.dist > cell.dist + 8 && cell.dist <= 26) return;
      cell.song = jacket.song;
      cell.alt = jacket.alt;
      cell.cands = jacket.cands;
      cell.dist = jacket.dist;
      cell.gap = jacket.gap;
      cell.ratingFiltered = true;
    });
  }

  function badgeNeutral(rgba, width, height, boxes) {
    const copy = new Uint8Array(rgba);
    boxes.forEach((box) => {
      const x0 = Math.max(0, box[0]);
      const y0 = Math.max(0, box[1]);
      const x1 = Math.min(width, box[2]);
      const y1 = Math.min(height, box[3]);
      const keep = [];
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const p = (y * width + x) * 4;
          const r = copy[p];
          const g = copy[p + 1];
          const b = copy[p + 2];
          if (r > 175 && g > 70 && g < 200 && b < 130 && r > b + 35) continue;
          keep.push((r + g + b) / 3);
        }
      }
      if (!keep.length) return;
      keep.sort((a, b) => a - b);
      const fill = Math.round(keep[Math.floor(keep.length / 2)]);
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const p = (y * width + x) * 4;
          const r = copy[p];
          const g = copy[p + 1];
          const b = copy[p + 2];
          if (r > 175 && g > 70 && g < 200 && b < 130 && r > b + 35) {
            copy[p] = fill;
            copy[p + 1] = fill;
            copy[p + 2] = fill;
          }
        }
      }
    });
    return copy;
  }

  function readMenuRating(rgba, width, height, clip) {
    const band = {
      x: clip[0],
      y: clip[1],
      w: Math.max(0, clip[2] - clip[0]),
      h: Math.max(0, clip[3] - clip[1]),
    };
    const empty = { value: null, band };
    if (band.w < 8 || band.h < 5) return empty;
    const mask = new Uint8Array(band.w * band.h);
    let ink = 0;
    for (let y = 0; y < band.h; y += 1) {
      for (let x = 0; x < band.w; x += 1) {
        const p = ((band.y + y) * width + band.x + x) * 4;
        if (band.x + x >= width || band.y + y >= height) continue;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        if (r > 155 && r > g + 10 && r > b + 14 && g < 236) {
          mask[y * band.w + x] = 1;
          ink += 1;
        }
      }
    }
    if (ink < 12) return empty;
    const glyphs = [];
    let x = 0;
    while (x < band.w) {
      let column = 0;
      for (let y = 0; y < band.h; y += 1) column += mask[y * band.w + x];
      if (column) {
        const start = x;
        while (x < band.w) {
          let next = 0;
          for (let y = 0; y < band.h; y += 1) next += mask[y * band.w + x];
          if (!next) break;
          x += 1;
        }
        let top = band.h;
        let bottom = 0;
        let count = 0;
        for (let yy = 0; yy < band.h; yy += 1) {
          for (let xx = start; xx < x; xx += 1) {
            if (!mask[yy * band.w + xx]) continue;
            count += 1;
            if (yy < top) top = yy;
            if (yy > bottom) bottom = yy;
          }
        }
        const gw = x - start;
        const gh = bottom - top + 1;
        if (count >= 4 && gh >= 4 && gw >= 2) {
          const bits = new Uint8Array(gw * gh);
          for (let yy = 0; yy < gh; yy += 1) {
            for (let xx = 0; xx < gw; xx += 1) bits[yy * gw + xx] = mask[(top + yy) * band.w + start + xx];
          }
          glyphs.push({ bits, w: gw, h: gh, count });
        }
      } else x += 1;
    }
    if (!glyphs.length) return empty;
    const tall = Math.max(...glyphs.map((glyph) => glyph.h));
    const digits = glyphs.filter((glyph) => glyph.h >= tall * 0.62 && glyph.w <= tall * 1.4);
    if (digits.length < 4 || digits.length > 5) return empty;
    const used = digits.slice(0, 4);
    return { value: null, glyphs: used, band };
  }

  function classifyMenuDigits(glyphs, preparedDigits) {
    if (!glyphs || glyphs.length !== 4 || !preparedDigits.length) return null;
    const reads = glyphs.map((glyph) => classifyGlyph(glyph, preparedDigits));
    const worst = Math.max(...reads.map((item) => item.err));
    const text = reads.map((item) => item.ch).join("");
    if (!/^\d{4}$/.test(text) || worst > 0.42) return null;
    const value = Number(text.slice(0, 2) + "." + text.slice(2));
    if (!(value >= 1 && value <= 18.5)) return null;
    return value;
  }

  function readCardPill(rgba, width, height, cell) {
    const box = cell.box;
    if (!box) return -1;
    const x0 = box[0];
    const y0 = box[3] - 2;
    const x1 = Math.min(width, box[0] + 62);
    const y1 = Math.min(height, box[3] + 18);
    if (y1 - y0 < 8 || x1 - x0 < 20) return -1;
    let n = 0;
    let dark = 0;
    let purple = 0;
    for (let y = Math.max(0, y0); y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const p = (y * width + x) * 4;
        const r = rgba[p];
        const g = rgba[p + 1];
        const b = rgba[p + 2];
        const luma = (r + g + b) / 3;
        n += 1;
        if (luma < 80) dark += 1;
        else if (b > r && b > g && b - g > 15 && r > 70) purple += 1;
      }
    }
    if (!n) return -1;
    if (purple / n > 0.35) return 3;
    if (dark / n > 0.35) return 4;
    return -1;
  }

  function refineJacket(rgba, width, height, box, songs, base) {
    if (base && base.dist <= 22) return base;
    let best = base;
    const consider = (hit) => {
      if (!hit || !hit.song || hit.dist > best.dist - 4) return;
      if (hit.dist < best.dist || hit.gap > best.gap) best = hit;
    };
    const span = Math.max(4, Math.min(box[2] - box[0], box[3] - box[1]));
    const step = span > 70 ? 3 : 2;
    const reach = Math.max(4, Math.round(span * 0.16));
    for (let inset = step; inset <= reach; inset += step) {
      const cropped = [box[0] + inset, box[1] + inset, box[2] - inset, box[3] - inset];
      if (cropped[2] - cropped[0] < 24 || cropped[3] - cropped[1] < 24) break;
      consider(matchJacket(rgba, width, cropped, songs));
      if (best.dist <= 16) return best;
    }
    if (best.dist <= 24) return best;
    for (let dy = -reach; dy <= reach; dy += step) {
      for (let dx = -reach; dx <= reach; dx += step) {
        if (!dx && !dy) continue;
        const moved = [box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy];
        if (moved[0] < 0 || moved[1] < 0 || moved[2] > width || moved[3] > height) continue;
        consider(matchJacket(rgba, width, moved, songs));
        if (best.dist <= 16) return best;
      }
    }
    return best;
  }

  function matchBoardJacket(rgba, width, height, box, songs) {
    return refineJacket(rgba, width, height, box, songs, matchJacket(rgba, width, box, songs));
  }

  function recognize(rgba, width, height, songs, digits, goldDigits, deepDigits) {
    const preparedDigits = (digits.digits || digits).map((digit) => ({
      ...digit,
      h: digits.h || 16,
      grid: templateGrid(digit),
    }));
    const preparedGold = prepareGoldDigits(goldDigits);
    const deepLibrary = prepareDeepDigits(deepDigits);
    const imageRating = readHeaderRating(rgba, width, height, preparedDigits);
    let grid = detectGrid(rgba, width, height);
    if ((!grid || grid.cells.length < 25) && !(grid && (grid.chunibot || grid.ori))) {
      const mystic = detectMysticGrid(rgba, width, height);
      if (mystic && (!grid || mystic.cells.length > grid.cells.length)) grid = mystic;
    }
    if (!grid) {
      return { kind: "unknown", columns: 0, rows: 0, imageRating, cells: [] };
    }
    const pixels = grid.menu ? badgeNeutral(rgba, width, height, grid.cells.map((cell) => cell.box)) : rgba;
    const cells = grid.cells.map((cell, index) => {
      const colorChart = grid.export ? (cell.exportChart >= 0 ? cell.exportChart : -1) : grid.board ? readBoardBar(rgba, width, height, cell) : grid.chunibot ? -1 : grid.ori ? readCardPill(rgba, width, height, cell) : (cell.goldChart >= 0 ? cell.goldChart : readTitleColor(rgba, width, height, cell));
      const source = cell.menu ? pixels : rgba;
      let jacket = cell.board ? matchBoardJacket(source, width, height, cell.box, songs) : matchJacket(source, width, cell.box, songs);
      if (!cell.board && jacket.dist > 28) jacket = refineJacket(source, width, height, cell.box, songs, jacket);
      if (cell.menu && jacket.dist > 24) {
        jacket.song = null;
        jacket.alt = null;
        jacket.cands = [];
      }
      const menuRead = cell.menu ? readMenuRating(rgba, width, height, cell.scoreClip) : null;
      const menuValue = menuRead ? classifyMenuDigits(menuRead.glyphs, preparedDigits) : null;
      const plain = cell.menu
        ? { score: null, text: "", error: 1, band: menuRead.band, tightAlts: [] }
        : cell.board
          ? readBoardScore(rgba, width, height, cell.scoreClip)
          : cell.export
            ? readExportScore(rgba, width, height, cell.scoreClip, preparedDigits)
            : cell.ori
              ? readOriScore(rgba, width, height, cell.scoreClip)
              : readScore(rgba, width, height, cell, grid.side, preparedDigits, deepLibrary);
      const goldScore = cell.menu || cell.chunibot || cell.ori || cell.board || cell.export ? null : readGoldScore(rgba, width, height, cell.cardBox, preparedGold);
      const score = (cell.ori || cell.board || cell.export) && plain.score != null
        ? plain
        : (cell.pastel || cell.chunibot) && plain.score != null && plain.error <= 0.2
          ? plain
          : (goldScore || plain);
      return {
        index: index + 1,
        row: cell.row,
        column: cell.column,
        rawBox: cell.box.slice(),
        box: { x: cell.box[0], y: cell.box[1], w: cell.box[2] - cell.box[0], h: cell.box[3] - cell.box[1] },
        titleBox: titleBox(cell, grid.side),
        scoreBox: score.band,
        song: jacket.song,
        alt: jacket.alt,
        cands: jacket.cands,
        dist: jacket.dist,
        gap: jacket.gap,
        score: score.score,
        scoreText: score.text,
        scoreError: score.error,
        tightAlts: score.tightAlts,
        scoreFixed: false,
        section: cell.section || "",
        board: !!cell.board,
        constBits: constantBits(rgba, width, height, cell, grid.side),
        rateBits: ratingBits(rgba, width, height, cell.box),
        colorChart,
        pillLabel: colorChart >= 0 && cell.pillLabel ? cell.pillLabel : "",
        chart: colorChart >= 0 ? colorChart : (jacket.song ? defaultChart(jacket.song) : -1),
        rating: menuValue,
        ratingGap: 0,
        impliedConstant: null,
        ratingFiltered: false,
        readConstant: null,
        constGap: 0,
        usedConstant: null,
        constantFromImage: false,
        picks: [],
        suggest: null,
        retargeted: false,
        edited: false,
      };
    });
    learnConstants(cells);
    assignCharts(cells);
    markScoreSections(cells);
    repairScores(cells);
    lockByRatingOrder(cells);
    chooseConstants(cells);
    const columns = [...new Set(cells.map((cell) => cell.column))].sort((a, b) => a - b);
    const liveColumns = columns.filter((column) => cells.some((cell) => cell.column === column && cell.colorChart >= 0));
    const kept = grid.menu || grid.mystic || grid.chunibot || grid.ori || grid.board
      ? cells
      : (liveColumns.length >= 3 && liveColumns.length < columns.length
        ? cells.filter((cell) => liveColumns.includes(cell.column))
        : cells);
    kept.forEach((cell, index) => {
      cell.index = index + 1;
      let level = confidence(cell.dist, cell.gap, cell.score, cell.scoreError);
      if ((cell.scoreFixed || cell.retargeted) && level === "high") level = "mid";
      if (cell.dist > 32) level = "low";
      cell.confidence = level;
    });
    const columnCount = new Set(kept.map((cell) => cell.column)).size;
    const rowCount = new Set(kept.map((cell) => cell.row)).size;
    let kind = grid.kind;
    if (kept.length >= 25 && kept.length <= 35) kind = "b30";
    else if (kept.length >= 45 && kept.length <= 55) kind = "b50";
    else if (grid.ori && kept.length >= 18 && kept.length <= 24) kind = "b20";
    else if (kept.length !== cells.length) kind = "unknown";
    return {
      kind,
      columns: columnCount,
      rows: rowCount,
      imageRating,
      cells: kept,
    };
  }

  return { recognize, chartRating, gameRating, prepareSongs, defaultChart, detectChunibotGrid, detectOriGrid };
});
