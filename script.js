/* =========================================================
   CoreGrit Studio — site config & behaviour
   ---------------------------------------------------------
   Change these two values if your store link or email ever
   changes — every link on the page updates automatically.
   New apps/games appear on Google Play by themselves, so the
   site never needs an update when you publish something new.
   ========================================================= */
const CONFIG = {
  storeUrl: "https://play.google.com/store/apps/dev?id=8961250031611698839",
  email: "contact@coregritstudio.com",
};

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (performance.getEntriesByType?.("navigation")[0]?.type === "reload") {
  window.addEventListener("load", () => requestAnimationFrame(() => window.scrollTo(0, 0)), { once: true });
}

// Popover polyfill only for browsers without native support
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js");
}

/* ---------- Apply config ---------- */
document.querySelectorAll(".js-store").forEach((a) => (a.href = CONFIG.storeUrl));
document.querySelectorAll('a[href^="mailto:"]').forEach((a) => (a.href = `mailto:${CONFIG.email}`));
document.querySelectorAll("[data-copy]").forEach((b) => (b.dataset.copy = CONFIG.email));
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Internationalization (EN / FR / ES) ---------- */
const I18N = window.COREGRIT_I18N || {};
const SUPPORTED_LANGS = ["en", "fr", "es"];
let currentLang = "en";

function getTranslation(lang, key) {
  const dict = I18N[lang] || I18N.en;
  if (!dict) return undefined;
  return key.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
}
function t(key) {
  return getTranslation(currentLang, key) ?? getTranslation("en", key) ?? "";
}
function detectInitialLang() {
  const param = new URLSearchParams(location.search).get("lang")?.toLowerCase().slice(0, 2);
  if (SUPPORTED_LANGS.includes(param)) return param;
  try {
    const saved = localStorage.getItem("coregrit-lang");
    if (SUPPORTED_LANGS.includes(saved)) return saved;
  } catch {}
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language || "en"];
  for (const l of prefs) {
    const code = String(l).toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGS.includes(code)) return code;
  }
  return "en";
}

function splitWords(el) {
  let i = 0;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(part); return; }
      const span = document.createElement("span");
      span.className = "w";
      span.style.setProperty("--wi", i++);
      span.textContent = part;
      frag.append(span);
    });
    node.replaceWith(frag);
  });
}

/* ---------- Responsive navigation (collapses only when links don't fit) ---------- */
const header = document.querySelector(".site-header");
const inner = header.querySelector(".header-inner");
const menu = document.getElementById("site-menu");
const menuBtn = header.querySelector(".menu-button");
const langBtn = document.getElementById("lang-btn");
const langMenu = document.getElementById("lang-menu");
let collapsedWidth = 0;

menu.addEventListener("toggle", (e) => {
  const open = e.newState === "open";
  menuBtn.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
});
if (langMenu && langBtn) {
  langMenu.addEventListener("toggle", (e) => {
    const open = e.newState === "open";
    langBtn.classList.toggle("is-open", open);
    langBtn.setAttribute("aria-expanded", String(open));
  });
}

function syncNav() {
  const width = inner.clientWidth;
  const isWide = header.classList.contains("is-wide");
  if (!isWide && collapsedWidth && width <= collapsedWidth) return;

  const wasOpen = menu.matches(":popover-open");
  header.classList.add("is-measuring", "is-wide");
  menu.removeAttribute("popover");

  if (inner.scrollWidth <= inner.clientWidth) {
    collapsedWidth = 0;
  } else {
    header.classList.remove("is-wide");
    menu.setAttribute("popover", "auto");
    collapsedWidth = width;
    if (wasOpen) menu.showPopover();
  }
  requestAnimationFrame(() => header.classList.remove("is-measuring"));
}
const navObserver = new ResizeObserver(syncNav);
navObserver.observe(header);
navObserver.observe(menu);

menu.addEventListener("click", (e) => {
  if (e.target.closest("a") && menu.hasAttribute("popover") && menu.matches(":popover-open")) menu.hidePopover();
});

function applyLang(lang, { persist = false, initial = false } = {}) {
  if (!SUPPORTED_LANGS.includes(lang)) lang = "en";
  currentLang = lang;
  document.documentElement.lang = lang;
  if (persist) {
    try { localStorage.setItem("coregrit-lang", lang); } catch {}
  }

  const title = t("meta.title");
  const desc = t("meta.description");
  if (title) {
    document.title = title;
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", title);
  }
  if (desc) {
    document.querySelector('meta[name="description"]')?.setAttribute("content", desc);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", desc);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", desc);
  }

  const langIdx = SUPPORTED_LANGS.indexOf(lang);
  document.querySelectorAll(".lang-code").forEach((el) => (el.textContent = lang.toUpperCase()));
  document.querySelectorAll(".menu-lang, #lang-menu").forEach((el) => el.style.setProperty("--li", String(langIdx)));
  document.querySelectorAll('#lang-menu [data-lang]').forEach((btn) =>
    btn.setAttribute("aria-checked", String(btn.dataset.lang === lang))
  );
  document.querySelectorAll('.menu-lang [data-lang]').forEach((btn) => {
    const on = btn.dataset.lang === lang;
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", String(on));
  });

  const updatePageText = () => {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = t(el.dataset.i18n);
      if (!val) return;
      el.textContent = val;
      if (!initial && (el.classList.contains("split") || el.classList.contains("split-p"))) splitWords(el);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const val = t(el.dataset.i18nHtml);
      if (!val) return;
      el.innerHTML = val;
      if (!initial && (el.classList.contains("split") || el.classList.contains("split-p"))) splitWords(el);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const val = t(el.dataset.i18nAria);
      if (val) el.setAttribute("aria-label", val);
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const val = t(el.dataset.i18nTitle);
      if (val) el.setAttribute("title", val);
    });

    // Refresh any currently visible form validation error in the active language
    const contactForm = document.getElementById("contact-form");
    if (contactForm && !initial) {
      contactForm.querySelectorAll('[aria-invalid="true"]').forEach((field) => {
        const error = document.getElementById(`${field.id}-error`);
        if (error) error.textContent = getFieldError(field.name);
      });
    }

    if (!initial && header.classList.contains("is-wide")) {
      collapsedWidth = 0;
      syncNav();
    }
  };

  if (initial) {
    updatePageText();
  } else {
    // Update visible header/menu links immediately, defer heavy offscreen word-splitting to next frame so droplet starts at 120fps
    header.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = t(el.dataset.i18n);
      if (val) el.textContent = val;
    });
    requestAnimationFrame(updatePageText);
  }
}

let langCloseTimer = 0;
document.querySelectorAll("[data-lang]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = btn.dataset.lang;
    const changed = next !== currentLang;
    const inSiteMenu = Boolean(btn.closest(".menu-lang"));
    const inLangMenu = Boolean(btn.closest("#lang-menu"));
    const menuLangEl = document.querySelector(".menu-lang");

    clearTimeout(langCloseTimer);

    // Trigger Liquid Glass jelly droplet morph + prismatic menu refraction wave
    if (changed && !reduceMotion) {
      if (inSiteMenu && menuLangEl) {
        menuLangEl.classList.remove("is-morphing");
        menu.classList.remove("is-lang-wave");
        void menuLangEl.offsetWidth;
        menuLangEl.classList.add("is-morphing");
        menu.classList.add("is-lang-wave");
        setTimeout(() => {
          menuLangEl.classList.remove("is-morphing");
          menu.classList.remove("is-lang-wave");
        }, 680);
      }
      if (inLangMenu && langMenu) {
        langMenu.classList.remove("is-morphing");
        void langMenu.offsetWidth;
        langMenu.classList.add("is-morphing");
        setTimeout(() => langMenu.classList.remove("is-morphing"), 540);
      }
    }

    applyLang(next, { persist: true });

    // Inside mobile #site-menu: keep it open so the user enjoys the full Liquid Glass droplet glide & live translation
    // Inside header #lang-menu dropdown: let the vertical Liquid Glass slider finish smoothly before closing
    if (inLangMenu && langMenu?.matches(":popover-open")) {
      const closeDelay = changed && !reduceMotion ? 680 : 140;
      langCloseTimer = setTimeout(() => {
        if (langMenu.matches(":popover-open")) langMenu.hidePopover();
      }, closeDelay);
    }
  });
});

// Apply initial language BEFORE splitting heading words so no flash of English occurs
applyLang(detectInitialLang(), { initial: true });

/* ---------- Header state + scroll spy + scroll-bar fallback ---------- */
const navLinks = [...menu.querySelectorAll('a[href^="#"]')];
const navSections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));
const scrollBar = document.querySelector(".scroll-bar");
const nativeScrollTimeline = CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
let ticking = false;
function onScroll() {
  header.classList.toggle("is-scrolled", window.scrollY > 8);
  if (scrollBar && !nativeScrollTimeline) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollBar.style.setProperty("--scroll-p", max > 0 ? (window.scrollY / max).toFixed(4) : "0");
  }
  const line = window.innerHeight * 0.4;
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  let current = -1;
  navSections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) current = i; });
  if (atBottom) current = navSections.length - 1;
  navLinks.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  ticking = false;
}
onScroll();
window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

/* ---------- Word-by-word blur reveal for headings & paragraphs ---------- */
document.querySelectorAll(".split, .split-p").forEach(splitWords);

const inView = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); inView.unobserve(e.target); } }),
  { rootMargin: "0px 0px -2% 0px" }
);
// Index children of staggered groups so CSS can delay each one
document.querySelectorAll("[data-stagger], [data-pop]").forEach((group) =>
  [...group.children].forEach((child, i) => child.style.setProperty("--si", i))
);
document.querySelectorAll(".split, .split-p, .fade-in, [data-stagger], [data-pop], .bento-card, [data-band]").forEach((el) => inView.observe(el));
if (!nativeScrollTimeline) {
  document.querySelectorAll(".reveal").forEach((el) => inView.observe(el));
}

/* ---------- Featured banner carousel ---------- */
const banner = document.querySelector(".banner");
if (banner) {
  const slides = [...banner.querySelectorAll(".slide")];
  const dots = [...banner.querySelectorAll(".banner-dots span")];
  let index = 0;
  let timer = null;
  const go = (n) => {
    index = (n + slides.length) % slides.length;
    slides.forEach((s, i) => { s.classList.toggle("is-active", i === index); s.inert = i !== index; });
    dots.forEach((d, i) => d.classList.toggle("is-active", i === index));
  };
  const play = () => { if (!reduceMotion) { clearInterval(timer); timer = setInterval(() => go(index + 1), 6000); } };
  const pause = () => clearInterval(timer);
  banner.querySelectorAll("[data-banner]").forEach((b) => b.addEventListener("click", () => { go(index + Number(b.dataset.banner)); play(); }));
  banner.addEventListener("pointerenter", pause);
  banner.addEventListener("pointerleave", play);
  banner.addEventListener("focusin", pause);
  banner.addEventListener("focusout", play);
  go(0);
  play();
}

/* ---------- Wavy rows of app icons ---------- */
const tilesA = [
  ["apps/lucia.webp"], ["apps/sandrop.webp"], ["apps/thabat.webp"], ["apps/lumina.webp"], ["apps/arrowout.webp"],
  ["apps/docreader.webp"], ["apps/bussort.webp"], ["apps/fontmaker.webp"], ["apps/filerecovery.webp"],
];
const tilesB = [
  ["apps/fontmaker.webp"], ["apps/bussort.webp"], ["apps/filerecovery.webp"], ["apps/lucia.webp"], ["apps/docreader.webp"],
  ["apps/thabat.webp"], ["apps/arrowout.webp"], ["apps/sandrop.webp"], ["apps/lumina.webp"],
];
document.querySelectorAll("[data-wave]").forEach((track) => {
  const list = track.dataset.wave === "a" ? tilesA : tilesB;
  const phase = track.dataset.wave === "a" ? 0 : Math.PI;
  // 4 copies: each half of the track is wider than the screen, so the loop is seamless
  [...list, ...list, ...list, ...list].forEach(([src, pos], i) => {
    const tile = document.createElement("div");
    tile.className = "wave-tile";
    tile.style.setProperty("--si", i % 12);
    tile.style.setProperty("--y", `${Math.round(Math.sin((i * 2 * Math.PI) / list.length + phase) * 26)}px`);
    if (pos) tile.style.setProperty("--pos", pos);
    const img = document.createElement("img");
    img.src = `assets/${src}`;
    img.alt = "";
    img.loading = "lazy";
    img.width = 160;
    img.height = 160;
    tile.append(img);
    track.append(tile);
  });
});

/* ---------- Dock magnification ---------- */
const dock = document.querySelector(".dock");
if (dock && !reduceMotion && matchMedia("(hover: hover)").matches) {
  const items = [...dock.children];
  dock.addEventListener("pointermove", (e) => {
    items.forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      el.style.setProperty("--m", (1 + Math.max(0, 1 - d / 130) * 0.55).toFixed(3));
    });
  });
  dock.addEventListener("pointerleave", () => items.forEach((el) => el.style.removeProperty("--m")));
}

/* ---------- Liquid Glass specular cursor tracking & 3D card tilt ---------- */
if (!reduceMotion && matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".btn, .circle-btn, .menu-button, .social, .lg-orb, .spotlight").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--gx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--gx");
      el.style.removeProperty("--gy");
    });
  });

  document.querySelectorAll("[data-tilt]").forEach((card) => {
    const max = card.classList.contains("spotlight") ? 7 : 5;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--rx", `${(-py * max * 2).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(px * max * 2).toFixed(2)}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
    });
  });
}

/* ---------- One-click copy email ---------- */
document.querySelectorAll(".copy-btn").forEach((btn) => {
  let resetTimer = 0;
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy || CONFIG.email;
    const toast = btn.parentElement.querySelector(".copy-toast");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    btn.classList.add("is-copied");
    if (toast) {
      toast.textContent = t("contact.copied") || "Copied!";
      toast.classList.add("is-shown");
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      btn.classList.remove("is-copied");
      if (toast) toast.classList.remove("is-shown");
    }, 2200);
  });
});

/* ---------- Contact form → opens the visitor's email app ---------- */
const form = document.getElementById("contact-form");
const statusEl = form.querySelector(".form-status");
function getFieldError(name) {
  const map = { name: "contact.errName", email: "contact.errEmail", message: "contact.errMsg" };
  return t(map[name] || "contact.errName");
}
function showError(field) {
  const error = document.getElementById(`${field.id}-error`);
  const invalid = !field.checkValidity();
  field.setAttribute("aria-invalid", String(invalid));
  error.textContent = invalid ? getFieldError(field.name) : "";
  return invalid;
}
form.querySelectorAll("input, textarea").forEach((field) => {
  let edited = false;
  field.addEventListener("input", () => {
    edited = true;
    if (field.getAttribute("aria-invalid") === "true" && field.checkValidity()) showError(field);
  });
  field.addEventListener("blur", () => edited && showError(field));
});
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const invalid = [...form.querySelectorAll("input, textarea")].filter((f) => showError(f));
  if (invalid.length) { invalid[0].focus(); return; }
  const data = new FormData(form);
  const subject = `${t("contact.mailSubject") || "Website message from"} ${data.get("name")}`;
  const body = `${data.get("message")}\n\n— ${data.get("name")} (${data.get("email")})`;
  window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  statusEl.textContent = (t("contact.mailStatus") || "Opening your email app… If nothing happens, write to us at {email}.").replace("{email}", CONFIG.email);
});

/* ---------- Lime band: interactive physics + responsive resize ---------- */
function runPhysics(band) {
  const pile = band.querySelector(".pile");
  const els = [...pile.children].filter((el) => getComputedStyle(el).display !== "none");
  if (!els.length) return;
  pile.classList.add("physics");

  let W = pile.clientWidth;
  let H = pile.clientHeight - 16;
  let r = els[0].offsetWidth / 2;
  const G = 0.55;
  const bodies = els.map((el, i) => ({
    el,
    x: r + 8 + Math.random() * W * 0.18,
    y: -r - 10,
    vx: 1.5 + Math.random() * (W / 110),
    vy: Math.random() * 2,
    a: Math.random() * 6,
    t: i * 110,
    on: false,
  }));
  const draw = (b) => (b.el.style.transform = `translate(${b.x - r}px, ${b.y - r}px) rotate(${b.a}rad)`);
  bodies.forEach((b) => { b.el.style.opacity = "0"; draw(b); });

  const start = performance.now();
  let last = start;
  let calm = 0;
  let running = true;

  function wake() {
    calm = 0;
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(step);
    }
  }

  // Keep icons cleanly bounded if the viewport resizes or rotates
  new ResizeObserver(() => {
    const nw = pile.clientWidth;
    const nh = pile.clientHeight - 16;
    if (!nw || !nh) return;
    W = nw;
    H = nh;
    r = els[0].offsetWidth / 2 || r;
    bodies.forEach((b) => {
      b.x = Math.max(r, Math.min(W - r, b.x));
      b.y = Math.min(H - r, b.y);
      if (b.on) draw(b);
    });
    wake();
  }).observe(pile);

  // Interactive cursor nudge & playful click bounce
  let prevX = null;
  let prevY = null;
  band.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const rect = pile.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const mvx = prevX == null ? 0 : Math.max(-14, Math.min(14, (mx - prevX) * 0.45));
    const mvy = prevY == null ? 0 : Math.max(-14, Math.min(14, (my - prevY) * 0.45));
    prevX = mx;
    prevY = my;
    let touched = false;
    bodies.forEach((b) => {
      if (!b.on) return;
      const dx = b.x - mx;
      const dy = b.y - my;
      const d = Math.hypot(dx, dy);
      if (d < r * 2.2 && d > 0.1) {
        const force = (1 - d / (r * 2.2)) * 2.4;
        b.vx += (dx / d) * force + mvx * 0.35;
        b.vy += (dy / d) * force - 1.2 + mvy * 0.35;
        touched = true;
      }
    });
    if (touched) wake();
  });
  band.addEventListener("pointerleave", () => { prevX = prevY = null; });
  band.addEventListener("pointerdown", (e) => {
    const rect = pile.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    bodies.forEach((b) => {
      if (!b.on) return;
      const dx = b.x - mx;
      const dy = b.y - my;
      const d = Math.hypot(dx, dy) || 1;
      if (d < r * 4.5) {
        const boost = (1 - d / (r * 4.5)) * 12;
        b.vx += (dx / d) * boost * 0.7;
        b.vy -= Math.max(5, boost);
      }
    });
    wake();
  });

  function step(now) {
    const dt = Math.min(32, now - last) / 16.67;
    last = now;
    const live = bodies.filter((b) => b.on || (now - start >= b.t && (b.on = true) && (b.el.style.opacity = "1")));

    live.forEach((b) => {
      b.vy += G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > H - r) { b.y = H - r; b.vy *= -0.42; b.vx *= 0.92; if (Math.abs(b.vy) < 0.7) b.vy = 0; }
      if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy) * 0.4; }
      if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * 0.55; }
      if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx) * 0.55; }
    });

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < live.length; i++) {
        for (let j = i + 1; j < live.length; j++) {
          const p = live[i], q = live[j];
          const dx = q.x - p.x, dy = q.y - p.y;
          const d = Math.hypot(dx, dy) || 0.01;
          if (d >= 2 * r) continue;
          const nx = dx / d, ny = dy / d, push = (2 * r - d) / 2;
          p.x -= nx * push; p.y -= ny * push;
          q.x += nx * push; q.y += ny * push;
          const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          if (vn < 0) {
            const jImp = (-(1 + 0.3) * vn) / 2;
            p.vx -= jImp * nx; p.vy -= jImp * ny;
            q.vx += jImp * nx; q.vy += jImp * ny;
          }
        }
      }
    }

    let energy = 0;
    live.forEach((b) => {
      if (b.y >= H - r - 0.5) b.vx *= 0.96;
      b.a += (b.vx * dt) / r;
      energy += Math.abs(b.vx) + Math.abs(b.vy);
      draw(b);
    });

    calm = live.length === bodies.length && energy < 0.14 * bodies.length ? calm + 1 : 0;
    if (calm < 30) {
      requestAnimationFrame(step);
    } else {
      running = false;
    }
  }
  requestAnimationFrame(step);
}

const bandEl = document.querySelector("[data-band]");
if (bandEl && !reduceMotion) {
  const bandObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) { bandObserver.disconnect(); runPhysics(bandEl); }
    },
    { threshold: 0.45 }
  );
  bandObserver.observe(bandEl);
}

/* ---------- Smooth inertia scrolling (mouse wheel only, yields immediately to scrollbar/keys/trackpad) ---------- */
if (!reduceMotion && matchMedia("(pointer: fine)").matches) {
  const root = document.documentElement;
  root.style.scrollBehavior = "auto";
  let target = window.scrollY;
  let current = window.scrollY;
  let raf = 0;
  const maxScroll = () => root.scrollHeight - window.innerHeight;
  const clamp = (v) => Math.max(0, Math.min(maxScroll(), v));
  const stop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    target = current = window.scrollY;
  };

  const tick = () => {
    current += (target - current) * 0.14;
    if (Math.abs(target - current) < 0.5) current = target;
    window.scrollTo(0, current);
    raf = current === target ? 0 : requestAnimationFrame(tick);
  };
  const scrollToY = (y) => {
    target = clamp(y);
    if (!raf) { current = window.scrollY; raf = requestAnimationFrame(tick); }
  };

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if ((menu.hasAttribute("popover") && menu.contains(e.target)) || e.target.closest("textarea")) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (!raf) target = window.scrollY;
      scrollToY(target + e.deltaY * unit);
    },
    { passive: false }
  );
  // Yield immediately if the user grabs the scrollbar, touches, or scrolls by keyboard
  window.addEventListener("pointerdown", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) stop();
  });
  window.addEventListener("scroll", () => { if (!raf) target = current = window.scrollY; }, { passive: true });

  // Smoothly glide to in-page anchors
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented) return;
    const id = link.getAttribute("href");
    const el = id === "#" ? null : document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const offset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    scrollToY(el.getBoundingClientRect().top + window.scrollY - offset);
    history.pushState(null, "", id);
    el.setAttribute("tabindex", el.getAttribute("tabindex") ?? "-1");
    el.focus({ preventScroll: true });
  });
}
