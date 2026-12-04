const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./main-DW1DkCw4.js","./main-mWnSXDr9.css"])))=>i.map(i=>d[i]);
true              &&(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
}());

const scriptRel = 'modulepreload';const assetsURL = function(dep, importerUrl) { return new URL(dep, importerUrl).href };const seen = {};const __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (true               && deps && deps.length > 0) {
		const links = document.getElementsByTagName("link");
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises$2) {
			return Promise.all(promises$2.map((p) => Promise.resolve(p).then((value$1) => ({
				status: "fulfilled",
				value: value$1
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		promise = allSettled(deps.map((dep) => {
			dep = assetsURL(dep, importerUrl);
			if (dep in seen) return;
			seen[dep] = true;
			const isCss = dep.endsWith(".css");
			const cssSelector = isCss ? "[rel=\"stylesheet\"]" : "";
			if (!!importerUrl) for (let i$1 = links.length - 1; i$1 >= 0; i$1--) {
				const link$1 = links[i$1];
				if (link$1.href === dep && (!isCss || link$1.rel === "stylesheet")) return;
			}
			else if (document.querySelector(`link[href="${dep}"]${cssSelector}`)) return;
			const link = document.createElement("link");
			link.rel = isCss ? "stylesheet" : scriptRel;
			if (!isCss) link.as = "script";
			link.crossOrigin = "";
			link.href = dep;
			if (cspNonce) link.setAttribute("nonce", cspNonce);
			document.head.appendChild(link);
			if (isCss) return new Promise((res, rej) => {
				link.addEventListener("load", res);
				link.addEventListener("error", () => rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`)));
			});
		}));
	}
	function handlePreloadError(err$2) {
		const e$1 = new Event("vite:preloadError", { cancelable: true });
		e$1.payload = err$2;
		window.dispatchEvent(e$1);
		if (!e$1.defaultPrevented) throw err$2;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};

const panel = document.getElementById("startup");
const status = document.getElementById("startup-status");
const actions = document.getElementById("startup-actions");
const retry = document.getElementById("startup-retry");
const compatible = document.getElementById("startup-compatible");
const details = document.getElementById("startup-details");
const diagnostic = document.getElementById("startup-error");
const address = new URL(location.href);
const LOST_GRACE_MS = 6e3;
let slowTimer = 0;
let lostTimer = 0;
let graphicsLost = false;
let menuRendered = false;
let startupFailed = false;
let switchingCompatibility = false;
function showRecovery(message) {
  window.clearTimeout(slowTimer);
  status.textContent = message;
  actions.hidden = false;
  panel.hidden = false;
}
function errorText(error) {
  if (error instanceof Error) return error.stack || error.message;
  return String(error);
}
function recordError(error) {
  const text = errorText(error);
  console.error("Creation City startup failed", error);
  if (diagnostic) diagnostic.textContent = text.slice(0, 6e3);
  if (details) details.hidden = false;
  return text;
}
function useCompatibility() {
  if (switchingCompatibility || address.searchParams.has("compatibility")) return;
  switchingCompatibility = true;
  window.clearTimeout(slowTimer);
  window.clearTimeout(lostTimer);
  showRecovery("图形初始化未成功，正在自动切换兼容模式…（不会清除存档）");
  address.searchParams.set("compatibility", "1");
  location.replace(address.href);
}
function startupError(error, loadingFiles = false) {
  if (switchingCompatibility) return;
  startupFailed = true;
  const text = recordError(error);
  if (/webgl|gl\.\w+|texImage2D|createTexture|framebuffer|shader|context\s*lost/i.test(text) && !address.searchParams.has("compatibility")) {
    useCompatibility();
    return;
  }
  if (graphicsLost) return;
  showRecovery(loadingFiles ? "游戏文件暂时未能加载，请确认启动窗口仍然开启，然后重新加载。可展开错误详情查看原因。" : "游戏启动遇到问题，请重新加载。可展开错误详情查看原因。");
}
function graphicsLostEvent() {
  if (graphicsLost || switchingCompatibility) return;
  graphicsLost = true;
  showRecovery("图形连接已中断，正在尝试恢复…");
  lostTimer = window.setTimeout(() => {
    lostTimer = 0;
    if (!graphicsLost) return;
    if (!address.searchParams.has("compatibility")) useCompatibility();
    else showRecovery("兼容模式仍未恢复画面，请重新加载；若反复出现，请展开错误详情。");
  }, LOST_GRACE_MS);
}
function graphicsRestoredEvent() {
  if (!graphicsLost || switchingCompatibility) return;
  graphicsLost = false;
  window.clearTimeout(lostTimer);
  lostTimer = 0;
  if (menuRendered && !startupFailed) panel.hidden = true;
  else if (!startupFailed) {
    status.textContent = "图形连接已恢复，正在继续启动游戏…";
    actions.hidden = true;
  } else showRecovery("图形连接已恢复，但启动仍有错误，请重新加载并查看错误详情。");
}
if (location.protocol !== "file:") {
  retry.addEventListener("click", () => location.reload());
  compatible.hidden = address.searchParams.has("compatibility");
  compatible.addEventListener("click", useCompatibility);
  window.addEventListener("creation-city:main-menu-rendered", () => {
    menuRendered = true;
    window.clearTimeout(slowTimer);
    if (!graphicsLost && !startupFailed && !switchingCompatibility) panel.hidden = true;
  }, { once: true });
  window.addEventListener("creation-city:context-lost", graphicsLostEvent);
  window.addEventListener("creation-city:context-restored", graphicsRestoredEvent);
  window.addEventListener("error", (event) => {
    if (event instanceof ErrorEvent && (!menuRendered || graphicsLost)) {
      startupError(event.error ?? event.message);
    }
  });
  window.addEventListener("unhandledrejection", (event) => {
    if (!menuRendered || graphicsLost) startupError(event.reason);
  });
  slowTimer = window.setTimeout(() => {
    if (!menuRendered && !graphicsLost && !startupFailed && !switchingCompatibility) {
      showRecovery("游戏启动时间较长，可以继续等待或重新加载。");
    }
  }, 3e4);
  void __vitePreload(() => import('./main-DW1DkCw4.js'),true              ?__vite__mapDeps([0,1]):void 0,import.meta.url).catch((error) => startupError(error, true));
}
