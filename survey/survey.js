const form = document.querySelector("#survey");
const done = document.querySelector("#done");
const status = document.querySelector("#form-status");
const progressLabel = document.querySelector("#progress-label");
const progressFill = document.querySelector("#progress-fill");
const receipt = document.querySelector("#receipt");
const required = [...form.querySelectorAll("fieldset[data-need]")];

const LIKERT = [
  ["q18a", "团队里“谁的名字在前”会影响合作"],
  ["q18b", "用了 AI 之后，产出更快了"],
  ["q18c", "用了 AI 之后，作品更像“标准品”，不太像我"],
  ["q18d", "数据不好时，我会先怀疑内容本身"],
  ["q18e", "我愿意为了数据调整选题"],
];

form.addEventListener("change", event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  exclusiveChoice(input);
  toggleOther(input.closest("fieldset.q"));
  const question = input.closest("fieldset.q");
  if (question && isAnswered(question)) markMissing(question, false);
  updateProgress();
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const missing = required.filter(question => !isAnswered(question));
  required.forEach(question => markMissing(question, missing.includes(question)));
  if (missing.length) {
    status.textContent = `还有 ${missing.length} 题没答`;
    missing[0].scrollIntoView({ block: "center" });
    missing[0].querySelector("input")?.focus();
    return;
  }
  status.textContent = "";
  submitAnswers(collectAnswers());
});

document.querySelector("#review").addEventListener("click", () => {
  done.hidden = true;
  form.hidden = false;
  updateProgress();
});

function exclusiveChoice(input) {
  if (input.type !== "checkbox") return;
  const question = input.closest("fieldset");
  const boxes = [...question.querySelectorAll('input[type="checkbox"]')];
  const alone = boxes.find(box => box.dataset.exclusive === "true");
  if (!alone || !input.checked) return;
  if (input === alone) boxes.forEach(box => { if (box !== alone) box.checked = false; });
  else alone.checked = false;
}

function toggleOther(question) {
  if (!question) return;
  const note = question.querySelector(".other");
  if (!note) return;
  const other = [...question.querySelectorAll("input")].find(input => input.value === "其他");
  const open = Boolean(other && other.checked);
  note.hidden = !open;
  if (!open) note.querySelector("input").value = "";
}

function isAnswered(question) {
  if (question.dataset.kind === "matrix") {
    return LIKERT.every(([name]) => question.querySelector(`input[name="${name}"]:checked`));
  }
  return Boolean(question.querySelector("input:checked"));
}

function markMissing(question, missing) {
  question.classList.toggle("is-miss", missing);
  const note = question.querySelector(":scope > .miss");
  if (note) note.hidden = !missing;
  if (question.dataset.kind === "matrix") {
    question.querySelectorAll(".scale-row").forEach(row => {
      row.classList.toggle("is-miss", missing && !row.querySelector("input:checked"));
    });
  }
}

function updateProgress() {
  const doneCount = required.filter(isAnswered).length;
  progressLabel.textContent = `已答 ${doneCount} / ${required.length}`;
  progressFill.style.width = `${(doneCount / required.length) * 100}%`;
}

function checked(name) {
  return [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(input => input.value);
}

function collectAnswers() {
  return {
    questionnaire: "team-creation-flow",
    version: 1,
    answers: {
      q1: checked("q1")[0] || "",
      q2: checked("q2"),
      q2Note: value("q2Note"),
      q3: checked("q3")[0] || "",
      q3Note: value("q3Note"),
      q4: checked("q4")[0] || "",
      q5: checked("q5"),
      q6: checked("q6")[0] || "",
      q7: checked("q7")[0] || "",
      q8: checked("q8"),
      q9: checked("q9"),
      q10: checked("q10")[0] || "",
      q11: checked("q11")[0] || "",
      q12: checked("q12"),
      q13: checked("q13")[0] || "",
      q14: checked("q14")[0] || "",
      q15: checked("q15")[0] || "",
      q16: checked("q16"),
      q17: checked("q17")[0] || "",
      q18: Object.fromEntries(LIKERT.map(([name]) => [name, Number(checked(name)[0])])),
      q19: value("q19"),
    },
  };
}

function value(name) {
  const field = form.elements.namedItem(name);
  return field && "value" in field ? field.value.trim() : "";
}

let sending = false;

async function submitAnswers(payload) {
  if (sending) return;
  sending = true;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  status.textContent = "正在交卷…";
  try {
    const base = window.SURVEY_API_BASE || "";
    const response = await fetch(`${base}/api/survey`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "交卷没有送到，答案还在这页上。");
    window.__surveyPayload = payload;
    renderReceipt(payload);
    form.hidden = true;
    done.hidden = false;
    done.scrollIntoView({ block: "start" });
    document.querySelector("#review").focus();
  } catch (error) {
    status.textContent = error.message || "交卷没有送到，答案还在这页上。";
    button.disabled = false;
    sending = false;
  }
}

function renderReceipt(payload) {
  const answers = payload.answers;
  const lines = [
    ["1", answers.q1],
    ["2", joinNote(answers.q2, answers.q2Note)],
    ["3", joinNote([answers.q3], answers.q3Note)],
    ["4", answers.q4],
    ["5", answers.q5.join("、")],
    ["6", answers.q6],
    ["7", answers.q7],
    ["8", answers.q8.join("、")],
    ["9", answers.q9.join("、")],
    ["10", answers.q10],
    ["11", answers.q11],
    ["12", answers.q12.join("、")],
    ["13", answers.q13],
    ["14", answers.q14],
    ["15", answers.q15],
    ["16", answers.q16.join("、")],
    ["17", answers.q17],
    ["18", LIKERT.map(([name]) => answers.q18[name]).join(" / ")],
    ["19", answers.q19 || "跳过"],
  ];
  receipt.replaceChildren(...lines.map(([number, text]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = number;
    detail.textContent = text;
    row.append(term, detail);
    return row;
  }));
}

function joinNote(items, note) {
  const text = items.join("、");
  return note ? `${text}（${note}）` : text;
}

updateProgress();
