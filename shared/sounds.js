(() => {
  const sound = window.stageSound;
  if (!sound) return;
  const key = 'moortneli4.subsiteSound';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'site-sound';
  toggle.style.cssText = 'display:inline-grid;place-items:center;vertical-align:middle;flex:none;width:30px;height:30px;min-width:0;min-height:0;margin:0 0 0 5px;padding:0;border:2px solid #251e29;border-radius:50%;background:#fff8e8;color:#271e2c;box-shadow:0 2px #251e29;cursor:pointer';
  toggle.setAttribute('aria-label','交互音效');
  const host = document.querySelector('.bill .play,.heading,.top h1,.mast h1');
  host?.append(toggle);
  let enabled = true, active = false;
  function sync(on) {
    enabled = on;
    sound.setEnabled(on);
    toggle.title = on ? '关闭交互音效' : '开启交互音效';
    toggle.setAttribute('aria-pressed',String(on));
    toggle.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="' +
      (on ? 'M16 9q2 3 0 6M19 6q5 6 0 12' : 'M16 10l5 5m0-5-5 5') + '"/></svg>';
  }
  function load() {
    try { sync(localStorage.getItem(key) !== 'off'); } catch { sync(true); }
  }
  load();
  window.addEventListener('pageshow',load);
  window.addEventListener('storage',e => { if (e.key === key) load(); });
  function unlock() {
    if (!enabled) return;
    try { active = !!sound.init(); } catch { active = false; }
  }
  function play(name) {
    if (active && enabled) sound.cue(name);
  }
  toggle.onclick = () => {
    sync(!enabled);
    try { localStorage.setItem(key,enabled ? 'on' : 'off'); } catch {}
    if (enabled) { unlock(); play('filter'); }
  };
  document.addEventListener('pointerdown',unlock,true);
  document.addEventListener('keydown',e => { if (!e.repeat && ['Enter',' '].includes(e.key)) unlock(); },true);

  // Classify before the page handlers replace the clicked node or change its state.
  const targets = 'button,a[href],[role=button],summary,tr[data-id],input[type=file]';
  function kind(b) {
    if (b.matches('.doll,.cucumber,[data-clip]')) return b.matches('.cucumber') ? 'pat2' : 'pat1';
    if (b.matches('.x,.back,.return,#close,#stop,#clear,#resetBtn,#undo,[data-close],[data-modal-cancel],[data-act=cancel]')) return 'close';
    if (b.matches('[data-song],#pack-all,[data-group]')) {
      if (b.matches('.is-missing')) return 'warn';
      return b.matches('.is-in,#pack-all.is-on') || b.textContent.trim().startsWith('移出') ? 'unpack' : 'pack';
    }
    if (b.matches('[data-drop],[data-act=delete]')) return 'unpack';
    if (b.matches('#download,#export,#exportBtn,#export-sheet,#export-csv,[download],[data-export]')) return 'downloads';
    if (b.matches('[type=submit],#import-go,[data-modal-ok],[data-take],#merge-sheets,#add-score')) return 'stamp';
    if (b.matches('[data-tab],[data-page],[data-sheet],[data-flip],[data-paint],#more,#range-go,#sort-now')) return 'page';
    if (b.matches('[aria-expanded],summary')) return b.matches('[aria-expanded=true],details[open] > summary') ? 'close' : 'book';
    if (b.matches('tr[data-id],.owner,#drawer-tab,[data-act=edit],[type=file],#importBtn')) return 'book';
    if (b.matches('[aria-pressed],[data-filter],[data-pick],[data-mode],[data-genre],[data-bpm],[data-fill],[data-trust]')) return b.matches('[aria-pressed=true],.is-on') ? 'off' : 'filter';
    return b.matches('a') ? 'link' : 'button';
  }
  document.addEventListener('click',e => {
    const b = e.target.closest(targets);
    if (!b || b === toggle || b.matches(':disabled,[aria-disabled=true]') || (!e.isTrusted && b.matches('a,input'))) return;
    if (e.isTrusted && !active) unlock();
    play(kind(b));
  },true);
  document.addEventListener('change',e => {
    const el = e.target;
    if (el.matches('input[type=checkbox],input[type=radio]')) play(el.checked ? 'filter' : 'off');
    else if (el.matches('select,input[type=range]')) play('seek');
    else if (el.matches('input[type=file]') && el.files.length) play('stamp');
  },true);
  document.addEventListener('invalid',()=>play('warn'),true);
  document.addEventListener('pointerover',e => {
    if (!active || e.pointerType !== 'mouse' || e.buttons) return;
    const b = e.target.closest('.ticket,[data-page],[data-tab],.cue,.flip-btn,.doll,.cucumber,.tab');
    if (b && !b.contains(e.relatedTarget) && !b.disabled) play('hover');
  });
  // Ignore progress updates, initial data loads and individual keystrokes.
  for (const el of document.querySelectorAll('#form-msg,#import-msg,#pack-msg,#modal-title,#error')) {
    new MutationObserver(() => {
      const text = el.textContent.trim();
      if (!text || el.hidden) return;
      if (/^(已写入|新写入|已按你的选择写入|已打包|识图完毕)/.test(text)) play('done');
      else if (el.id === 'error' || /没打成|没载入|没写上|不能空着|失败|没盖上|先看一眼/.test(text)) play('warn');
    }).observe(el,{childList:true,subtree:true,characterData:true});
  }
})();
