(() => {
  const dialog = document.getElementById("suggest");
  if (!dialog) return;
  const openBtn = document.getElementById("suggest-open");
  const form = document.getElementById("suggest-form");
  const msg = document.getElementById("suggest-msg");
  const go = document.getElementById("suggest-go");
  const cancel = document.getElementById("suggest-cancel");
  const base = String(window.COLLECT_API_BASE || "").replace(/\/+$/, "");
  let sending = false;

  function setMsg(text, kind) {
    msg.textContent = text || "";
    msg.className = "suggest-msg" + (kind ? " " + kind : "");
  }

  function resetForm() {
    form.reset();
    sending = false;
    go.disabled = false;
    go.textContent = "提交推荐";
    setMsg("", "");
  }

  function openDialog() {
    resetForm();
    dialog.showModal();
    setTimeout(() => form.elements.url.focus(), 30);
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  openBtn?.addEventListener("click", openDialog);
  dialog.querySelector(".x")?.addEventListener("click", closeDialog);
  cancel?.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("close", resetForm);
  // 别让对话框里打字触发页面的单键快捷键（page.js 的 r / Esc）
  dialog.addEventListener("keydown", (event) => event.stopPropagation());

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const data = new FormData(form);
    const payload = {
      url: String(data.get("url") || "").trim(),
      name: String(data.get("name") || "").trim(),
      description: String(data.get("description") || "").trim(),
      category: String(data.get("category") || "").trim(),
      contact: String(data.get("contact") || "").trim(),
      website: String(data.get("website") || ""),
    };
    sending = true;
    go.disabled = true;
    go.textContent = "提交中…";
    setMsg("", "");
    try {
      const response = await fetch(base + "/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let body = {};
      try { body = await response.json(); } catch {}
      if (!response.ok || !body.ok) throw new Error(body.error || "没提交上，过会儿再试。");
      go.textContent = "已提交 ✓";
      go.disabled = true;
      setMsg("收到啦！站主会看看，合适就收进收集站。", "ok");
    } catch (error) {
      sending = false;
      go.disabled = false;
      go.textContent = "提交推荐";
      setMsg(error && error.message ? error.message : "没连上收件箱，过会儿再试。", "err");
    }
  });
})();
