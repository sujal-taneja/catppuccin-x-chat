// ==UserScript==
// @name         Catppuccin for X Chat
// @namespace    https://github.com/sujal-taneja/catppuccin-x-chat
// @version      1.0.2
// @description  themes x chat with your catppuccin twitter stylus flavor and accent
// @author       sujal-taneja
// @license      MIT
// @homepageURL  https://github.com/sujal-taneja/catppuccin-x-chat
// @supportURL   https://github.com/sujal-taneja/catppuccin-x-chat/issues
// @updateURL    https://raw.githubusercontent.com/sujal-taneja/catppuccin-x-chat/main/catppuccin-x-chat.user.js
// @downloadURL  https://raw.githubusercontent.com/sujal-taneja/catppuccin-x-chat/main/catppuccin-x-chat.user.js
// @match        https://x.com/*
// @match        https://twitter.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  "use strict";

  const STYLE_ID = "ctp-xchat-bridge";
  const trackedRoots = new Set();
  const supportsAdopted =
    typeof CSSStyleSheet === "function" &&
    typeof CSSStyleSheet.prototype.replaceSync === "function" &&
    "adoptedStyleSheets" in ShadowRoot.prototype;
  let sharedSheet = null;
  let appliedSheetCSS = "";
  let lastFingerprint = "";
  let cachedCSS = "";
  let cachedScheme = "";

  function getSharedSheet() {
    if (!supportsAdopted) return null;
    if (!sharedSheet) sharedSheet = new CSSStyleSheet();
    return sharedSheet;
  }

  // Core --x-* token names (needed in Firefox, where getComputedStyle() doesn't
  // enumerate custom properties via numeric indices).
  const SCALES = [
    "blue",
    "green",
    "red",
    "orange",
    "yellow",
    "purple",
    "plum",
    "magenta",
    "teal",
    "neutral",
  ];
  const SCALE_STEPS = [
    "000",
    "050",
    "100",
    "200",
    "300",
    "400",
    "500",
    "600",
    "700",
    "800",
    "900",
    "1000",
    "1100",
  ];
  const ALPHAS = ["black", "white", "fg-alpha", "bg-alpha"];
  const ALPHA_STEPS = [
    "00",
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "07",
    "08",
    "09",
    "10",
    "15",
    "20",
    "30",
    "40",
    "50",
    "60",
    "70",
    "80",
    "85",
    "90",
    "95",
    "100",
  ];
  const KNOWN_TOKENS = [
    "--x-black",
    "--x-white",
    "--x-bg-primary",
    "--x-bg-secondary",
    "--x-bg-tertiary",
    "--x-bg-quaternary",
    "--x-bg-modal",
    "--x-bg-sheets",
    "--x-bg-inputs",
    "--x-bg-destructive",
    "--x-bg-success",
    "--x-bg-info",
    "--x-bg-warning",
    "--x-bg-subscribe",
    "--x-fg-primary",
    "--x-fg-secondary",
    "--x-fg-tertiary",
    "--x-fg-inverted",
    "--x-fg-on-color",
    "--x-fg-on-brand",
    "--x-fg-brand",
    "--x-brand-subtle",
    "--x-brand-wash",
    "--x-fg-destructive",
    "--x-fg-success",
    "--x-fg-warning",
    "--x-fg-subscribe",
    "--x-border-normal",
    "--x-border-divider",
    "--x-border-hover",
    "--x-border-active",
    "--x-border-media",
    "--x-border-elevated",
    "--x-border-destructive",
    "--x-border-destructive-light",
    "--x-btn-primary",
    "--x-btn-primary-hover",
    "--x-btn-primary-pressed",
    "--x-btn-secondary",
    "--x-btn-secondary-hover",
    "--x-btn-secondary-pressed",
    "--x-btn-tertiary",
    "--x-btn-tertiary-hover",
    "--x-btn-tertiary-pressed",
    "--x-btn-tertiary-opaque",
    "--x-btn-tertiary-opaque-hover",
    "--x-btn-tertiary-opaque-pressed",
    "--x-btn-ghost-hover",
    "--x-btn-ghost-pressed",
    "--x-btn-inverted",
    "--x-btn-inverted-hover",
    "--x-btn-inverted-pressed",
    "--x-btn-brand",
    "--x-btn-brand-hover",
    "--x-btn-brand-pressed",
    "--x-btn-destructive",
    "--x-btn-destructive-hover",
    "--x-btn-destructive-pressed",
    "--x-hover-subtle",
    "--x-hover-faint",
    "--x-skeleton-shimmer",
    "--x-overlay-normal",
    "--x-overlay-strong",
    "--x-toast-bg",
    "--x-tooltip-bg",
    "--x-tooltip-fg",
    "--x-segmented-control-thumb",
    "--x-ring",
    "--x-shadow-sm",
    "--x-shadow-md",
    "--x-shadow-lg",
    "--x-shadow-toast",
    "--x-shadow-popup",
    "--x-shadow-focus",
    "--x-shadow-focus-destructive",
    ...SCALES.flatMap((s) => SCALE_STEPS.map((n) => `--x-${s}-${n}`)),
    ...ALPHAS.flatMap((a) => ALPHA_STEPS.map((n) => `--x-${a}-${n}`)),
  ];

  function collectTokenNames(rootStyle) {
    const names = new Set(KNOWN_TOKENS);
    // Chromium enumerates custom properties on CSSStyleDeclaration
    for (let i = 0; i < rootStyle.length; i++) {
      const prop = rootStyle[i];
      if (prop.startsWith("--x-")) names.add(prop);
    }
    // Firefox future-proofing: discover any new --x-* tokens from Stylus stylesheets
    for (const el of document.querySelectorAll('style.stylus, style[id^="stylus-"]')) {
      const text = el.textContent;
      if (!text) continue;
      for (const m of text.matchAll(/--x-[a-zA-Z0-9-]+/g)) {
        names.add(m[0]);
      }
    }
    return names;
  }

  function buildBridgeCSS(force = false) {
    const rootStyle = getComputedStyle(document.documentElement);

    const scheme = rootStyle.colorScheme === "light" ? "light" : rootStyle.colorScheme === "dark" ? "dark" : "";

    // Fast-path: skip reading ~280 tokens if theme, accent & color-scheme haven't changed
    const fingerprint = `${rootStyle.getPropertyValue("--x-bg-primary").trim()}|${rootStyle.getPropertyValue("--x-fg-brand").trim()}|${rootStyle.getPropertyValue("--x-fg-primary").trim()}|${scheme}`;
    if (!force && cachedCSS && fingerprint === lastFingerprint) {
      return cachedCSS;
    }

    const decls = [];
    for (const prop of collectTokenNames(rootStyle)) {
      const val = rootStyle.getPropertyValue(prop).trim();
      if (val) decls.push(`${prop}: ${val};`);
    }

    if (decls.length === 0) {
      lastFingerprint = "";
      cachedCSS = "";
      cachedScheme = "";
      return "";
    }

    cachedScheme = scheme;

    decls.push("--chat-accent-gray: var(--x-fg-tertiary);");
    decls.push("--chat-theme-dark-received-bubble: var(--x-bg-tertiary);");
    decls.push("--chat-theme-light-received-bubble: var(--x-bg-tertiary);");

    lastFingerprint = fingerprint;
    cachedCSS = `
      :host,
      [data-xchat-root],
      [data-xchat-root][data-theme="light"],
      [data-xchat-root][data-theme="dark"],
      [data-xchat-root][data-theme="dim"] {
        ${decls.join("\n        ")}
      }

      /* Fix white text on bright pastel sent bubbles & brand buttons */
      [data-xchat-root] .bg-chat-accent,
      [data-xchat-root] .bg-chat-accent .text-white,
      [data-xchat-root] .bg-chat-accent a,
      [data-xchat-root] .bg-\\(--chat-theme-sent-bubble\\),
      [data-xchat-root] .bg-\\(--chat-theme-sent-bubble\\) .text-white,
      [data-xchat-root] .bg-\\(--chat-theme-sent-bubble\\) a,
      [data-xchat-root] .bg-btn-brand,
      [data-xchat-root] .bg-btn-brand .text-white,
      [data-xchat-root] .bg-blue-500,
      [data-xchat-root] .bg-blue-500 .text-white {
        color: var(--x-fg-on-brand) !important;
      }
    `;
    return cachedCSS;
  }

  function isXChatRoot(sr) {
    try {
      return Boolean(sr && sr.querySelector("[data-xchat-root]"));
    } catch {
      return false;
    }
  }

  function getLiveRoots() {
    const live = [];
    for (const ref of trackedRoots) {
      const sr = ref.deref();
      if (sr && sr.host && sr.host.isConnected && isXChatRoot(sr)) {
        live.push(sr);
      } else {
        trackedRoots.delete(ref);
      }
    }
    return live;
  }

  function trackIfXChat(sr) {
    if (!sr || !isXChatRoot(sr)) return false;
    for (const ref of trackedRoots) {
      if (ref.deref() === sr) return true;
    }
    trackedRoots.add(new WeakRef(sr));
    if (cachedCSS) {
      applyToRoot(sr, cachedCSS);
    } else {
      scheduleSync(0);
    }
    return true;
  }

  function applyToRoot(shadowRoot, css) {
    if (!shadowRoot || !css) return;
    // Sync data-theme with Stylus flavor's color-scheme (fixes Dark Flavor = Latte, etc.)
    if (cachedScheme) {
      const xchatRoot = shadowRoot.querySelector("[data-xchat-root]");
      if (xchatRoot && xchatRoot.getAttribute("data-theme") !== cachedScheme) {
        xchatRoot.setAttribute("data-theme", cachedScheme);
      }
    }

    const sheet = getSharedSheet();
    if (sheet) {
      if (appliedSheetCSS !== css) {
        sheet.replaceSync(css);
        appliedSheetCSS = css;
      }
      const sheets = shadowRoot.adoptedStyleSheets;
      if (sheets[sheets.length - 1] !== sheet) {
        shadowRoot.adoptedStyleSheets = [
          ...sheets.filter((s) => s !== sheet),
          sheet,
        ];
      }
      return;
    }

    let styleEl = shadowRoot.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = STYLE_ID;
      shadowRoot.appendChild(styleEl);
    }
    if (styleEl.textContent !== css) {
      styleEl.textContent = css;
    }
  }

  function removeFromRoot(shadowRoot) {
    if (!shadowRoot) return;
    if (sharedSheet && "adoptedStyleSheets" in shadowRoot) {
      if (shadowRoot.adoptedStyleSheets.includes(sharedSheet)) {
        shadowRoot.adoptedStyleSheets = shadowRoot.adoptedStyleSheets.filter(
          (s) => s !== sharedSheet
        );
      }
    }
    const styleEl = shadowRoot.getElementById(STYLE_ID);
    if (styleEl) styleEl.remove();
  }

  function syncAll(force = false) {
    const live = getLiveRoots();
    if (live.length === 0) return;
    const css = buildBridgeCSS(force);
    if (!css && sharedSheet && appliedSheetCSS) {
      sharedSheet.replaceSync("");
      appliedSheetCSS = "";
    }
    for (const sr of live) {
      if (css) {
        applyToRoot(sr, css);
      } else {
        removeFromRoot(sr);
      }
    }
  }

  let syncTimer = null;
  function scheduleSync(delay = 200) {
    if (syncTimer !== null || trackedRoots.size === 0) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      syncAll();
    }, delay);
  }

  // Hook attachShadow safely; only track roots that actually mount X Chat
  const origAttachShadow = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    const sr = origAttachShadow.call(this, init);
    if (init && init.mode === "open") {
      try {
        queueMicrotask(() => {
          if (!sr.host || !sr.host.isConnected) return;
          if (!trackIfXChat(sr)) {
            setTimeout(() => {
              if (!sr.host || !sr.host.isConnected) return;
              if (!trackIfXChat(sr)) {
                setTimeout(() => {
                  if (sr.host && sr.host.isConnected) trackIfXChat(sr);
                }, 250);
              }
            }, 50);
          }
        });
      } catch {
        // Never break host page attachShadow
      }
    }
    return sr;
  };

  function isStylusNode(node) {
    if (!node || node.nodeType !== 1 || node.tagName !== "STYLE") return false;
    return (
      node.classList.contains("stylus") ||
      (typeof node.id === "string" && node.id.startsWith("stylus-"))
    );
  }

  const watchedStylusNodes = new WeakSet();
  function watchStylusNode(node) {
    if (!isStylusNode(node) || watchedStylusNodes.has(node)) return;
    watchedStylusNodes.add(node);
    const obs = new MutationObserver(() => scheduleSync(150));
    obs.observe(node, { childList: true, characterData: true, subtree: true });
  }

  // Re-sync only when theme attributes or Stylus stylesheets actually change
  function startObservers() {
    for (const el of document.querySelectorAll('style.stylus, style[id^="stylus-"]')) {
      watchStylusNode(el);
    }

    const rootObserver = new MutationObserver((mutations) => {
      let shouldSync = false;
      for (const m of mutations) {
        if (m.type === "attributes") {
          shouldSync = true;
          continue;
        }
        for (const n of m.addedNodes) {
          if (isStylusNode(n)) {
            watchStylusNode(n);
            shouldSync = true;
          }
        }
        for (const n of m.removedNodes) {
          if (isStylusNode(n)) shouldSync = true;
        }
      }
      if (shouldSync) scheduleSync(200);
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
      childList: true,
    });

    if (document.head) {
      const headObserver = new MutationObserver((mutations) => {
        let shouldSync = false;
        for (const m of mutations) {
          for (const n of m.addedNodes) {
            if (isStylusNode(n)) {
              watchStylusNode(n);
              shouldSync = true;
            }
          }
          for (const n of m.removedNodes) {
            if (isStylusNode(n)) shouldSync = true;
          }
        }
        if (shouldSync) scheduleSync(200);
      });
      headObserver.observe(document.head, { childList: true });
    }

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", () => scheduleSync(200));

    // Only scan the DOM if attachShadow missed any pre-existing X Chat roots
    if (trackedRoots.size === 0) {
      for (const el of document.querySelectorAll("div")) {
        if (el.shadowRoot) trackIfXChat(el.shadowRoot);
      }
    }
    scheduleSync(0);
    setTimeout(() => syncAll(), 500);
    window.addEventListener("load", () => syncAll(), { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObservers, {
      once: true,
    });
  } else {
    startObservers();
  }
})();
