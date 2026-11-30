// Page interactions: tabs (programs sentence, prices), mobile menu, active anchor, sticky action bar.
// Everything degrades to static content without JS (all panels visible, menu inline).

type TabApi = { select: (id: string) => void };

function initTabs(list: HTMLElement, onChange?: (tab: HTMLElement) => void): TabApi {
  const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const panelOf = (t: HTMLElement) => document.getElementById(t.getAttribute("aria-controls") || "");

  const activate = (tab: HTMLElement, focus = false) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const p = panelOf(t);
      if (p) p.hidden = !on;
    }
    if (focus) tab.focus();
    onChange?.(tab);
  };

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => activate(t));
    t.addEventListener("keydown", (e: KeyboardEvent) => {
      let n = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = tabs.length - 1;
      if (n >= 0) {
        e.preventDefault();
        activate(tabs[n], true);
      }
    });
  });

  const initial = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
  if (initial) activate(initial);

  return {
    select(id: string) {
      const t = tabs.find((x) => x.id === id);
      if (t) activate(t);
    },
  };
}

// 1. Programs: the sentence switch with a moving underline
const sw = document.querySelector<HTMLElement>(".switch");
const swList = sw?.querySelector<HTMLElement>('[role="tablist"]');
const ink = sw?.querySelector<HTMLElement>(".switch__ink");
let current: HTMLElement | null = null;

const placeInk = () => {
  if (!sw || !ink || !current) return;
  const s = sw.getBoundingClientRect();
  const r = current.getBoundingClientRect();
  ink.style.transform = `translate(${r.left - s.left}px, ${r.bottom - s.top - 4}px) scaleX(${r.width / 100})`;
};

if (sw && swList) {
  initTabs(swList, (tab) => {
    current = tab;
    placeInk();
  });
  const ready = () => {
    placeInk();
    requestAnimationFrame(() => sw.classList.add("is-ready"));
  };
  if (document.fonts?.ready) document.fonts.ready.then(ready);
  else ready();
  new ResizeObserver(placeInk).observe(sw);
}

// 2. Prices: tabs + links from the programs panels open the right tab
const pList = document.querySelector<HTMLElement>(".ptabs");
const prices = pList ? initTabs(pList) : null;
document.querySelectorAll<HTMLElement>("[data-price-tab]").forEach((a) => {
  a.addEventListener("click", () => prices?.select(`ptab-${a.dataset.priceTab}`));
});

// 3. Mobile menu
const burger = document.querySelector<HTMLButtonElement>(".burger");
const nav = document.getElementById("site-nav");
const setMenu = (open: boolean) => {
  if (!burger || !nav) return;
  burger.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
};
burger?.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
nav?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && burger?.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    burger.focus();
  }
});
window.matchMedia("(min-width: 1024px)").addEventListener("change", (m) => m.matches && setMenu(false));

// 4. Active anchor in the header
const links = new Map<string, HTMLAnchorElement>();
document.querySelectorAll<HTMLAnchorElement>(".nav__link").forEach((a) => links.set(a.hash.slice(1), a));
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const a = links.get(e.target.id);
        if (!a) continue;
        if (e.isIntersecting) {
          links.forEach((l) => {
            l.classList.remove("is-active");
            l.removeAttribute("aria-current");
          });
          a.classList.add("is-active");
          a.setAttribute("aria-current", "location");
        }
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  links.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });

  // 5. Sticky action bar on phones: after the first screen, hidden over the final contact block
  const bar = document.querySelector<HTMLElement>(".mbar");
  const hero = document.getElementById("hero");
  const contact = document.getElementById("contact");
  if (bar && hero) {
    const seen = { hero: true, contact: false };
    const update = () => {
      const show = !seen.hero && !seen.contact;
      bar.classList.toggle("is-shown", show);
      bar.inert = !show;
    };
    const bio = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) seen.hero = e.isIntersecting;
        if (e.target === contact) seen.contact = e.isIntersecting;
      }
      update();
    });
    bio.observe(hero);
    if (contact) bio.observe(contact);
    update();
  }
}
