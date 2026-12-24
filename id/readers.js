(function (root) {
  // 五个常规难度共用一个 ID，WE 单独占一个 ID。
  // 难度色按 typeId 顺序：0 绿 / 1 黄 / 2 红 / 3 紫 / 4 黑；5 是 WE。
  const DIFF_COLORS = ["绿", "黄", "红", "紫", "黑"];

  function statusFromTypes(types) {
    const set = new Set((types || []).map(Number).filter((n) => Number.isInteger(n)));
    if (set.has(5)) return "自制WE";
    const colors = DIFF_COLORS.filter((_, index) => set.has(index));
    return colors.length ? "自制" + colors.join("/") : "";
  }

  // Margrete / UMIGURI 的 mgxc `diff` 枚举和 Music.xml 的 typeId 不一样：
  // 0 Basic / 1 Advanced / 2 Expert / 3 Master / 4 World's End / 5 Ultima
  // （来源：PenguinTools UmiguriParserCommon.DifficultyFromValue）
  // 所以 mgxc 里 5 是 Ultima（黑），4 才是 WE，不能和 Music.xml 的 typeId 混用。
  const MGXC_DIFF_NAMES = ["Basic", "Advanced", "Expert", "Master", "World's End", "Ultima"];
  const MGXC_DIFF_STATUS = ["自制绿", "自制黄", "自制红", "自制紫", "自制WE", "自制黑"];

  function statusFromMgxcDiff(diff) {
    return MGXC_DIFF_STATUS[Number(diff)] || "";
  }

  function colorsOfStatus(status) {
    const text = String(status || "").trim();
    if (text === "自制WE") return ["WE"];
    if (!text.startsWith("自制")) return [];
    return text.slice(2).split("/").map((part) => part.trim()).filter((part) => DIFF_COLORS.includes(part));
  }

  function mergeStatus(left, right) {
    if (!left) return right || "";
    if (!right) return left;
    if (left === right) return left;
    if (left === "自制WE" || right === "自制WE") return left === right ? left : "自制WE";
    const set = new Set([...colorsOfStatus(left), ...colorsOfStatus(right)]);
    const colors = DIFF_COLORS.filter((color) => set.has(color));
    return colors.length ? "自制" + colors.join("/") : (left || right);
  }

  function findTag(bytes, tag) {
    const a = tag.charCodeAt(0);
    const b = tag.charCodeAt(1);
    const c = tag.charCodeAt(2);
    const d = tag.charCodeAt(3);
    for (let i = 0; i <= bytes.length - 4; i += 1) {
      if (bytes[i] === a && bytes[i + 1] === b && bytes[i + 2] === c && bytes[i + 3] === d) return i;
    }
    return -1;
  }

  function trimNum(value) {
    return String(Math.round(value * 10) / 10);
  }

  function parseMgxcBytes(bytes, file) {
    const start = findTag(bytes, "titl");
    if (start < 0) return null;
    const text = new TextDecoder("utf-8");
    const fields = {};
    let i = start;
    while (i + 8 <= bytes.length) {
      const tag = text.decode(bytes.subarray(i, i + 4));
      if (!/^[a-z]{4}$/.test(tag)) break;
      const type = bytes[i + 4] | (bytes[i + 5] << 8);
      if (type === 4) {
        const length = bytes[i + 6] | (bytes[i + 7] << 8);
        if (i + 8 + length > bytes.length) break;
        fields[tag] = text.decode(bytes.subarray(i + 8, i + 8 + length));
        i += 8 + length;
      } else if (type === 1) {
        fields[tag] = bytes[i + 6] | (bytes[i + 7] << 8);
        i += 8;
      } else if (type === 3) {
        if (i + 16 > bytes.length) break;
        fields[tag] = new DataView(bytes.buffer, bytes.byteOffset + i + 8, 8).getFloat64(0, true);
        i += 16;
      } else {
        break;
      }
    }
    const id = Number(fields.sgid);
    if (!Number.isInteger(id) || id <= 0) return null;
    const diffName = MGXC_DIFF_NAMES[fields.diff] || "";
    const status = statusFromMgxcDiff(fields.diff);
    const level = typeof fields.cnst === "number" && fields.cnst > 0
      ? trimNum(fields.cnst)
      : (fields.plvl || "");
    const artist = fields.arts || "";
    const levelBit = level && diffName ? `${level} ${diffName}` : (level || diffName);
    return {
      id,
      title: fields.titl || "",
      charter: fields.dsgn || "",
      status,
      chart: "已完成",
      convert: "未完成",
      note: [levelBit, artist].filter(Boolean).join(" / "),
      levelBits: levelBit ? [levelBit] : [],
      artist,
      file: file || "",
      origin: "mgxc",
    };
  }

  function parseRanges(text) {
    const spans = [];
    for (const part of String(text || "").split(/[、；，,]/)) {
      const range = part.match(/(\d+)\s*[-~～]\s*(\d+)/);
      if (range) {
        const a = Number(range[1]);
        const b = Number(range[2]);
        spans.push([Math.min(a, b), Math.max(a, b)]);
        continue;
      }
      const single = part.match(/(\d+)/);
      if (single) spans.push([Number(single[1]), Number(single[1])]);
    }
    return spans;
  }

  root.parseMgxcBytes = parseMgxcBytes;
  root.parseRanges = parseRanges;
  root.ChuniDiff = { colors: DIFF_COLORS, statusFromTypes, statusFromMgxcDiff, colorsOfStatus, mergeStatus, mgxcDiffNames: MGXC_DIFF_NAMES };
})(typeof globalThis !== "undefined" ? globalThis : window);
