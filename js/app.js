/* =====================================================================
   COURTSIDE KICKS — PAGE LOGIC
   Reads the settings from js/config.js and builds the page.
   You normally don't need to edit this file.
===================================================================== */
{
const C = CONFIG;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const peso = n => "₱" + Number(n || 0).toLocaleString("en-PH");
// Small version of an uploaded photo (made by the admin page). Sample files have none, so they stay as they are.
const thumb = src => /\/storage\/v1\/object\/public\/photos\/.+\.jpg$/.test(src || "") ? src.replace(/\.jpg$/, "_t.jpg") : src;
// If a small version is missing, quietly use the big one.
document.addEventListener("error", e => {
  const img = e.target;
  if (img.tagName === "IMG" && img.dataset.full && img.src !== img.dataset.full) img.src = img.dataset.full;
}, true);
// Square photos don't need the blurred background, so skip it (saves work on cheap phones).
document.addEventListener("load", e => {
  const img = e.target;
  if (img.classList?.contains("fit-img") && Math.abs(img.naturalWidth / img.naturalHeight - 1) < 0.08) img.parentNode.classList.add("sq");
}, true);
// Show a whole photo of any size: the shoe fits inside the box (nothing cut off),
// and a soft blurred copy of the same photo fills the empty space.
// small = true uses the small version (shoe cards); the order popup and full view use the big one.
const fit = (src, extra = "", small = false) => {
  const s = small ? thumb(src) : src;
  return `<span class="fit ${extra}"><img class="fit-bg" src="${esc(s)}" data-full="${esc(src)}" alt="" aria-hidden="true" loading="lazy" decoding="async"><img class="fit-img" src="${esc(s)}" data-full="${esc(src)}" alt="" loading="lazy" decoding="async"></span>`;
};
// Computers with a mouse show the 2nd photo when pointing at a card. Phones can't, so they don't download it.
const canHover = matchMedia("(hover: hover)").matches;
const mm = text => `https://m.me/${encodeURIComponent(C.pageId)}${text ? "?text=" + encodeURIComponent(text) : ""}`;

// A section is hidden when the owner switched it off, or when it has nothing to show.
// Its menu link and any button pointing to it hide too.
const off = {}, empty = {};
function refreshSection(id) {
  const hide = !!(off[id] || empty[id]);
  $(id).hidden = hide;
  document.querySelectorAll(`a[href="#${id}"]`).forEach(a => (a.hidden = hide));
  return hide;
}
function hideIfEmpty(list, id) { empty[id] = !(list && list.length); return refreshSection(id); }

// Put the sections in the owner's order, with the owner's titles.
function applySections(list) {
  const saved = list.filter(s => SECTIONS.some(d => d.id === s.id));
  const all = [...saved, ...SECTIONS.filter(d => !saved.some(s => s.id === d.id))];
  const main = document.querySelector("main"), nav = document.querySelector(".links");
  all.forEach(s => {
    const el = $(s.id); if (!el) return;
    main.append(el);                                    // moving it to the end, one by one, sets the order
    const link = nav.querySelector(`a[href="#${s.id}"]`); if (link) nav.append(link);
    if (s.title) el.querySelector(".sec-title").textContent = s.title;
    const t = el.querySelector(".sec-text");
    if (t && "text" in s) { t.textContent = s.text; t.hidden = !s.text; }
    off[s.id] = s.id !== "shop" && s.show === false;
    refreshSection(s.id);
  });
}

/* ---------- 1. Store info ---------- */
document.title = `${C.store} · ${C.where}`;
document.querySelectorAll("[data-logo]").forEach(el => {
  el.innerHTML = C.logo ? `<img src="${esc(C.logo)}" alt="${el.closest("a") ? "" : esc(C.store) + " logo"}">` : "";
});
$("draft").hidden = !C.isDraft;
$("pay").textContent = C.payment;
$("ship").textContent = C.shipping;
$("where").textContent = C.where;
$("foot-tel").textContent = C.phoneShown;
$("foot-tel").href = "tel:" + C.phone;
$("foot-mm").href = $("float-mm").href = $("top-mm").href = mm("");
$("sample-note").textContent = C.isDraft ? C.sampleNote : "";
$("year").textContent = new Date().getFullYear();

// Store info saved on the admin page (Store info tab) replaces the defaults above.
function applyStore(s) {
  const txt = (id, v) => { if (v) $(id).textContent = v; };
  txt("pay", s.payment); txt("ship", s.shipping); txt("where", s.where);
  if (s.phone) { $("foot-tel").textContent = s.phone; $("foot-tel").href = "tel:+63" + s.phone.replace(/\D/g, "").replace(/^(63|0)/, ""); }
  // Banner: shown only when the owner adds one. No banner = the shoes come first.
  $("hero").hidden = !s.hero_photo;
  if (s.hero_photo) $("hero-img").src = s.hero_photo;
  // Optional banner link: a web link (https://…) or a part of this page (#shop).
  const link = /^(https:\/\/|#)/i.test(s.hero_link || "") ? s.hero_link : "";
  if (link) { $("hero-link").href = link; if (link[0] !== "#") { $("hero-link").target = "_blank"; $("hero-link").rel = "noopener"; } }
  else $("hero-link").removeAttribute("href");
  if (Array.isArray(s.badges)) { badges = s.badges; renderBadges(); }
  if (Array.isArray(s.sections)) applySections(s.sections);
  if (s.socials) {
    SOCIALS.forEach(x => { if (x.name in s.socials) x.url = s.socials[x.name]; });
    renderSocials("socials-legit"); renderSocials("socials-foot");
  }
  if (Array.isArray(s.faq)) renderFaq(s.faq);
}

/* ---------- 1a. Preview mode: add ?demo to the address to see an example sale
   banner and example social buttons. Real visitors never see these. ---------- */
const DEMO = new URLSearchParams(location.search).has("demo");
function showDemo(s) {
  const home = { TikTok: "https://www.tiktok.com/", Instagram: "https://www.instagram.com/", YouTube: "https://www.youtube.com/", Shopee: "https://shopee.ph/" };
  applyStore({
    hero_photo: s.hero_photo || "assets/demo-banner.jpg",
    hero_link: s.hero_link || "#shop",
    socials: Object.fromEntries(SOCIALS.map(x => [x.name, x.url || home[x.name] || ""]))
  });
}

// 100 example shoes for the preview, made in the browser only (never saved, nothing to delete).
function demoShoes() {
  const brands = ["Li-Ning", "Anta", "361°", "Peak", "Nike", "Adidas", "Puma", "New Balance", "Under Armour", "Way of Wade"];
  const pics = ["ex1-a", "ex1-b", "ex1-c", "ex1-d", "ex1-e", "ex2", "ex3"].map(n => `assets/examples/${n}.jpg`);
  return Array.from({ length: 100 }, (_, i) => {
    const price = 3500 + (i * 370) % 6000;
    const kind = i % 9;                 // mix of normal, sale, low stock, sold out, pre-order
    return {
      name: `Example shoe ${i + 1}`, brand: brands[i % brands.length],
      price, sale_price: kind === 1 || kind === 5 ? Math.round(price * 0.8 / 100) * 100 : null,
      photos: [pics[i % pics.length], pics[(i + 3) % pics.length]],
      sizes: [8, 8.5, 9, 9.5, 10, 11].map((s, j) => ({ s: String(s), q: kind === 3 ? (j === 2 ? 1 : 0) : kind === 7 ? 0 : (i + j) % 4 })),
      status: kind === 7 ? "sold out" : kind === 8 ? "pre-order" : "available",
      tag: i % 10 === 0 ? "New" : ""
    };
  });
}

/* ---------- 1b. Social media links ---------- */
const ICONS = {
  facebook:  '<path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V10H7v4h2.5v8h4v-8H17l.6-4h-4.1V8.7c0-.4.2-.7.5-.7z"/>',
  messenger: '<path fill="currentColor" d="M12 2C6.4 2 2 6.1 2 11.4c0 2.9 1.4 5.4 3.6 7.1V22l3.3-1.8c1 .3 2 .4 3.1.4 5.6 0 10-4.1 10-9.4S17.6 2 12 2zm1 12.6-2.5-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7-5.5 5.8z"/>',
  tiktok:    '<path fill="currentColor" d="M16.3 3c.3 2.3 1.7 3.9 4 4.2v3.3c-1.5 0-2.9-.4-4-1.2v6.5a5.6 5.6 0 1 1-5.6-5.6l.9.1v3.4a2.3 2.3 0 1 0 1.5 2.1V3h3.2z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/>',
  youtube:   '<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="currentColor"/><path d="M10 9v6l5-3z" fill="#fff"/>',
  shop:      '<path d="M5 8h14l-1 12H6L5 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
function renderSocials(id) {
  SOCIALS.forEach(s => { if (s.url && !/^https:\/\//i.test(s.url)) s.url = ""; });   // only real web links
  const list = SOCIALS.filter(s => s.url || C.isDraft);
  $(id).innerHTML = list.map(s => {
    const svg = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${ICONS[s.icon] || ICONS.shop}</svg>`;
    return s.url
      ? `<a class="social" href="${esc(s.url)}" target="_blank" rel="noopener">${svg}<span>${esc(s.name)}</span></a>`
      : `<span class="social todo" title="Add this link in js/config.js">${svg}<span>${esc(s.name)} · add link</span></span>`;
  }).join("");
}
renderSocials("socials-legit");
renderSocials("socials-foot");

/* ---------- 2. Trust: badges, proof photos, customer photos, FAQ ---------- */
// Stickers under the headline (edited on the admin page).
let badges = BADGES;
function renderBadges() {
  const list = badges.filter(b => b.title);
  $("badges").hidden = !list.length;
  $("badges").innerHTML = list.map(b => `<li><strong>${esc(b.title)}</strong>${b.text ? `<span>${esc(b.text)}</span>` : ""}</li>`).join("");
}
renderBadges();
applySections(SECTIONS);

let proof = PROOF, customers = CUSTOMERS, custShown = 8;
function renderGallery() {
if (!hideIfEmpty(proof, "legit")) {
  $("proof").innerHTML = proof.map((p, i) => `
    <button type="button" class="proof-card" data-view="proof" data-i="${i}">
      <img loading="lazy" decoding="async" src="${esc(thumb(p.photo))}" data-full="${esc(p.photo)}" alt="${esc(p.title)}">
      <strong>${esc(p.title)}</strong><span>${esc(p.text)}</span>
    </button>`).join("");
}
if (!hideIfEmpty(customers, "customers")) {
  $("customer-grid").innerHTML = customers.slice(0, custShown).map((p, i) => `
    <button type="button" class="cust" data-view="customers" data-i="${i}">
      <img loading="lazy" decoding="async" src="${esc(thumb(p.photo))}" data-full="${esc(p.photo)}" alt="${esc(p.caption)}">
      ${p.caption ? `<span>${esc(p.caption)}</span>` : ""}
    </button>`).join("");
  const rest = customers.length - custShown;
  $("more-customers").hidden = rest <= 0;
  $("more-customers").textContent = `Show more photos (${rest} more)`;
}
}
$("more-customers").addEventListener("click", () => { custShown += 8; renderGallery(); });
renderGallery();
function renderFaq(list) {
  hideIfEmpty(list, "faq");
  $("faq-list").innerHTML = list.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
}
renderFaq(FAQ);

/* ---------- 3. Load stock (Supabase, Google Sheet, or the backup lists) ---------- */
// Read a Supabase table through its REST API (read-only, public).
async function fromSupabase(table, query) {
  const r = await fetch(`${C.supabaseUrl}/rest/v1/${table}?${query}`, { headers: { apikey: C.supabaseKey } });
  if (!r.ok) throw new Error(table + " " + r.status);
  return r.json();
}

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(c => c.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}

// Turn one sheet row into a clean shoe object.
// "8:2, 9:0, 10" -> sizes with counts (null = in stock, count not given)
function clean(p, i) {
  const all = Array.isArray(p.sizes)
    ? p.sizes.map(z => ({ s: String(z.s), q: z.q == null || z.q === "" ? null : Math.max(0, parseInt(z.q, 10) || 0) }))
    : String(p.sizes || "").split(/[,/]/).map(x => x.trim()).filter(Boolean).map(x => {
        const [s, q] = x.split(":").map(y => y.trim());
        return { s, q: q === undefined || q === "" ? null : Math.max(0, parseInt(q, 10) || 0) };
      });
  const sizes = all.filter(z => z.q !== 0).map(z => z.s);
  const known = all.filter(z => z.q !== null);
  const left = known.length === all.length ? known.reduce((n, z) => n + z.q, 0) : null;
  const pre = /pre/i.test(p.status || "");             // pre-order: every listed size can be reserved
  const sold = !pre && (/sold/i.test(p.status || "") || !sizes.length);
  const price = Number(String(p.price).replace(/[^\d.]/g, "")) || 0;
  const sale = Number(p.sale_price) || 0;
  const onSale = sale > 0 && sale < price;
  const photos = (Array.isArray(p.photos) && p.photos.length ? p.photos : [p.photo || p.photo_url]).filter(Boolean);
  return { i, name: p.name || "Unnamed shoe", brand: p.brand || "Other",
           price: onSale ? sale : price,          // what the customer pays
           was: onSale ? price : 0,               // the old price, crossed out
           all: pre ? all.map(z => ({ ...z, q: null })) : all,
           sizes: pre ? all.map(z => z.s) : sizes,
           left: pre ? null : left, pre, note: p.note || "",
           photos, photo: photos[0] || "", sold, tag: p.tag || "" };
}

let items = [], loadFailed = false;
async function loadStock() {
  let raw = PRODUCTS;
  if (C.supabaseUrl) {
    try {
      const [shoes, photos, settings] = await Promise.all([
        fromSupabase("products", "select=*&order=created_at.desc"),
        fromSupabase("gallery", "select=*&order=sort.asc,created_at.asc"),
        fromSupabase("site_settings", "select=data&id=eq.1")
      ]);
      if (settings[0]) applyStore(settings[0].data);
      if (DEMO) showDemo(settings[0]?.data || {});
      raw = DEMO ? [...shoes, ...demoShoes()] : shoes;
      proof = photos.filter(g => g.kind === "proof").map(g => ({ photo: g.photo_url, title: g.title, text: g.caption }));
      customers = photos.filter(g => g.kind === "customer").map(g => ({ photo: g.photo_url, caption: g.caption }));
      renderGallery();
    } catch (e) { loadFailed = true; console.warn("Supabase not reachable, showing backup lists.", e); }
  } else if (C.sheetCsvUrl) {
    try { raw = parseCSV(await (await fetch(C.sheetCsvUrl, { cache: "no-store" })).text()); }
    catch { $("count").textContent = "Couldn't load the stock list. Showing samples."; }
  }
  items = raw.map(clean);
  buildFilters();
  renderGrid();
}

/* ---------- 4. Filters and shoe grid ---------- */
let brand = "", size = "", sort = "new";
// Big catalogs load 12 shoes at a time, so cheap phones don't have to draw 200 cards at once.
const PAGE = 12;
let shown = PAGE;

function buildFilters() {
  const brands = [...new Set(items.map(p => p.brand))].sort();
  $("brands").innerHTML = ["", ...brands].map(b =>
    `<button type="button" class="chip" aria-pressed="${b === brand}" data-b="${esc(b)}">${esc(b || "All")}</button>`).join("");
  const sizes = [...new Set(items.flatMap(p => p.sizes))].sort((a, b) => parseFloat(a) - parseFloat(b));
  $("size").innerHTML = `<option value="">All sizes</option>` + sizes.map(s => `<option value="${esc(s)}">${/^\d/.test(s) ? "US " : ""}${esc(s)}</option>`).join("");
  $("size").value = size;
}

function cardTag(p) {
  if (p.sold) return `<span class="tag out">Sold out</span>`;
  if (p.pre) return `<span class="tag pre">Pre-order</span>`;
  if (p.left !== null && p.left <= 2) return `<span class="tag low">${p.left === 1 ? "Last pair!" : "Only 2 left"}</span>`;
  if (p.tag) return `<span class="tag">${esc(p.tag)}</span>`;
  return p.was ? `<span class="tag">Sale</span>` : "";
}

function renderGrid() {
  let list = items.filter(p => (!brand || p.brand === brand) && (!size || p.sizes.includes(size)));
  if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
  if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
  list = [...list.filter(p => !p.sold), ...list.filter(p => p.sold)];   // sold out goes last
  const n = list.filter(p => !p.sold).length;
  $("count").textContent = `${n} available${list.length > n ? ` · ${list.length - n} sold out` : ""}`;
  // Empty shop: a friendly message instead of empty filters.
  const noStock = !items.length;
  document.querySelector("#shop .tools").hidden = noStock;
  $("brands").hidden = noStock;
  if (noStock) $("count").textContent = "";
  $("empty").textContent = noStock && loadFailed && !PRODUCTS.length
    ? "Can't load the shoes right now. Please refresh, or message us on Messenger to ask what's in stock."
    : noStock ? "New stock coming soon! Message us on Messenger to ask what's available."
    : "No shoes match that size or brand right now. Try another filter, or message us and we'll check for you.";
  $("empty").hidden = list.length > 0;
  const rest = list.length - shown;
  $("more-shoes").hidden = rest <= 0;
  $("more-shoes").textContent = `Show more shoes (${rest} more)`;
  list = list.slice(0, shown);
  // Each card ends in a "shoebox label": brand, name, price, pairs left, and the size run.
  $("grid").innerHTML = list.map(p => `
    <button type="button" class="card${p.sold ? " sold" : ""}" data-i="${p.i}" aria-label="${esc(p.name)}, ${peso(p.price)}${p.sold ? ", sold out" : ""}">
      <div class="ph">
        ${p.photo ? fit(p.photo, "", true) : ""}
        ${canHover && p.photos[1] ? fit(p.photos[1], "alt", true) : ""}
        ${cardTag(p)}
        ${p.photos.length > 1 ? `<span class="ph-count">${p.photos.length} photos</span>` : ""}
      </div>
      <div class="label">
        <p class="c-brand">${esc(p.brand)}</p>
        <p class="c-name">${esc(p.name)}</p>
        <div class="c-row">
          <span class="c-price">${p.was ? `<s>${peso(p.was)}</s> ` : ""}${peso(p.price)}</span>
          ${!p.sold && p.left !== null ? `<span class="c-left">${p.left} ${p.left === 1 ? "pair" : "pairs"} left</span>` : ""}
        </div>
        ${p.note ? `<p class="c-note">${esc(p.note)}</p>` : ""}
        ${p.all.length ? `<ul class="c-sizes" aria-label="Sizes">${p.all.map(z => `<li class="${z.q === 0 ? "out" : ""}">${esc(z.s)}</li>`).join("")}</ul>` : ""}
      </div>
    </button>`).join("");
}

$("brands").addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  brand = b.dataset.b; shown = PAGE;
  document.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c === b));
  renderGrid();
  $("shop").scrollIntoView();   // the brand buttons sit in the header, so jump to the shoes
});
$("size").addEventListener("change", e => { size = e.target.value; shown = PAGE; renderGrid(); });
$("sort").addEventListener("change", e => { sort = e.target.value; shown = PAGE; renderGrid(); });
$("more-shoes").addEventListener("click", () => { shown += PAGE; renderGrid(); });
$("grid").addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openOrder(items[+c.dataset.i]); });

/* ---------- 5. Order popup: pick a size, then add to cart ---------- */
const pop = $("pop");
// pick = { s: "9", pre: true/false, custom: true/false }
let cur = null, pick = null;
const sizeLabel = s => /^\d/.test(s) ? "US " + s : s;   // "10" -> "US 10", "EU 42" stays

function openOrder(p) {
  cur = p;
  const open = p.all.filter(z => z.q !== 0);
  pick = open.length === 1 && !p.sold ? { s: open[0].s, pre: p.pre, custom: false } : null;
  // Photo gallery: swipe on phones, arrows or thumbnails on computers.
  const many = p.photos.length > 1;
  $("p-track").innerHTML = p.photos.map((src, i) =>
    `<div class="gal-slide" role="group" aria-label="Photo ${i + 1} of ${p.photos.length}">${fit(src)}</div>`).join("");
  $("p-track").querySelectorAll(".fit-img").forEach((img, i) => (img.alt = `${p.name}, photo ${i + 1}`));
  $("p-thumbs").innerHTML = many ? p.photos.map((src, i) =>
    `<button type="button" data-g="${i}" aria-label="Show photo ${i + 1}" aria-current="${i === 0}"><img src="${esc(thumb(src))}" data-full="${esc(src)}" alt=""></button>`).join("") : "";
  $("p-thumbs").hidden = $("p-prev").hidden = $("p-next").hidden = !many;
  $("p-track").scrollLeft = 0;
  $("p-brand").textContent = p.brand;
  $("p-name").textContent = p.name;
  $("p-price").innerHTML = (p.was ? `<s>${peso(p.was)}</s> ` : "") + peso(p.price) + (p.sold ? " · Sold out, pre-order open" : p.pre ? " · Pre-order" : "");
  $("p-note-shoe").textContent = p.note;
  $("p-note-shoe").hidden = !p.note;
  // In stock: shows pairs left. Sold out: can still be picked as a pre-order. "Other size": any size.
  $("p-sizes").innerHTML = p.all.map(z => {
    const pre = p.pre || p.sold || z.q === 0;
    const small = pre ? "Pre-order" : z.q !== null ? (z.q === 1 ? "Last pair" : z.q + " left") : "";
    return `<button type="button" class="sz${pre ? " pre" : ""}" role="radio" aria-checked="${pick?.s === z.s}" data-s="${esc(z.s)}" data-pre="${pre}"><span>${esc(z.s)}</span>${small ? `<small>${small}</small>` : ""}</button>`;
  }).join("") + `<button type="button" class="sz other pre" role="radio" aria-checked="false" data-other="1"><span>Other size</span><small>Pre-order</small></button>`;
  $("p-custom").value = "";
  $("p-custom-box").hidden = true;
  $("p-err").hidden = true;
  showPick();
  pop.showModal();
}
function showPick() {
  $("p-pre-note").hidden = !pick?.pre;
  $("p-add").textContent = pick?.pre ? "Add pre-order to cart" : "Add to cart";
}
function readPick() {
  if (pick?.custom) {
    const v = $("p-custom").value.trim();
    if (!v) { $("p-custom").focus(); return null; }
    return { ...pick, s: v };
  }
  return pick;
}
// Gallery controls
const track = $("p-track");
const slideIndex = () => Math.round(track.scrollLeft / track.clientWidth);
const goTo = i => {
  const n = track.children.length;
  track.scrollTo({ left: ((i + n) % n) * track.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};
$("p-prev").addEventListener("click", () => goTo(slideIndex() - 1));
$("p-next").addEventListener("click", () => goTo(slideIndex() + 1));
$("p-thumbs").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b) goTo(+b.dataset.g); });
track.addEventListener("scroll", () => {
  const i = slideIndex();
  $("p-thumbs").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-current", j === i));
}, { passive: true });
track.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") { e.preventDefault(); goTo(slideIndex() + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); goTo(slideIndex() - 1); }
});

$("p-sizes").addEventListener("click", e => {
  const b = e.target.closest(".sz"); if (!b) return;
  document.querySelectorAll("#p-sizes .sz").forEach(x => x.setAttribute("aria-checked", x === b));
  pick = b.dataset.other ? { s: "", pre: true, custom: true } : { s: b.dataset.s, pre: b.dataset.pre === "true", custom: false };
  $("p-custom-box").hidden = !pick.custom;
  if (pick.custom) $("p-custom").focus();
  $("p-err").hidden = true;
  showPick();
});
function addCurrent() {
  const pk = readPick();
  if (!pk) { $("p-err").textContent = pick?.custom ? "Type your size first." : "Choose your size first."; $("p-err").hidden = false; return false; }
  addToCart(cur, pk);
  return true;
}
$("p-add").addEventListener("click", () => {
  if (!addCurrent()) return;
  pop.close();
  toast(`Added to cart`, true);
});
$("p-buy").addEventListener("click", () => { if (addCurrent()) { pop.close(); openCart(); } });

/* ---------- 5b. Cart + delivery details (one standard form for every buyer) ---------- */
// The cart is kept on the buyer's own phone only (localStorage). Nothing is sent anywhere until they tap Send.
const CART_KEY = "ck-cart", ME_KEY = "ck-buyer";
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { cart = []; }
const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {} renderCartCount(); };

function addToCart(p, pk) {
  const key = `${p.name}|${p.brand}|${pk.s}|${pk.pre}`;
  const have = cart.find(x => x.key === key);
  if (have) have.qty++;
  else cart.push({ key, name: p.name, brand: p.brand, price: p.price, size: pk.s, pre: pk.pre, custom: pk.custom, photo: p.photo, qty: 1 });
  saveCart();
}
function renderCartCount() {
  const n = cart.reduce((t, x) => t + x.qty, 0);
  $("cart-count").textContent = n;
  $("cart-count").hidden = !n;
  $("cart-btn").setAttribute("aria-label", `Cart, ${n} ${n === 1 ? "item" : "items"}`);
}
function renderCart() {
  $("cart-list").innerHTML = cart.map((x, i) => `
    <li>
      ${x.photo ? `<img src="${esc(thumb(x.photo))}" alt="">` : "<span></span>"}
      <div>
        <strong>${esc(x.name)}</strong>
        <span class="muted">${esc(x.brand)} · Size ${esc(sizeLabel(x.size))}${x.pre ? '<span class="pre-tag">Pre-order</span>' : ""}</span>
        <span class="muted">${peso(x.price)}</span>
        <div class="qty"><button type="button" data-q="-1" data-i="${i}" aria-label="One less">−</button><span>${x.qty}</span><button type="button" data-q="1" data-i="${i}" aria-label="One more">+</button></div>
      </div>
      <button type="button" class="rm" data-rm="${i}" aria-label="Remove ${esc(x.name)}">×</button>
    </li>`).join("");
  const total = cart.reduce((t, x) => t + x.price * x.qty, 0);
  const hasPre = cart.some(x => x.pre);
  $("cart-total").innerHTML = cart.length ? `Total: ${peso(total)}${hasPre ? "<small>Pre-order prices are confirmed on Messenger. Shipping fee not included.</small>" : "<small>Shipping fee not included.</small>"}` : "";
  $("cart-empty").hidden = cart.length > 0;
  $("ship-form").hidden = !cart.length;
  updateOrderMsg();
}
function openCart() { renderCart(); $("cart").showModal(); }
$("cart-btn").addEventListener("click", openCart);
$("cart-list").addEventListener("click", e => {
  const q = e.target.closest("[data-q]"), rm = e.target.closest("[data-rm]");
  if (q) { const x = cart[+q.dataset.i]; x.qty = Math.max(1, Math.min(9, x.qty + +q.dataset.q)); }
  else if (rm) cart.splice(+rm.dataset.rm, 1);
  else return;
  saveCart(); renderCart();
});
$("cart-clear").addEventListener("click", () => { if (confirm("Remove everything from your cart?")) { cart = []; saveCart(); renderCart(); } });

// Delivery form
const F = ["method", "pay", "name", "phone", "street", "brgy", "city", "prov", "zip", "notes"];
const val = k => $("f-" + k).value.trim();
const isShip = () => val("method") === "ship";
function syncMethod() {
  $("f-addr").hidden = !isShip();
  ["street", "brgy", "city", "prov"].forEach(k => ($("f-" + k).required = isShip()));
}
try {   // details saved earlier on this phone (only if the buyer ticked "Remember")
  const me = JSON.parse(localStorage.getItem(ME_KEY) || "null");
  if (me) { F.forEach(k => { if (me[k] != null) $("f-" + k).value = me[k]; }); $("f-remember").checked = true; }
} catch {}
syncMethod();

function orderMessage() {
  const lines = [`Hi ${C.store}! I'd like to order:`, ""];
  cart.forEach((x, i) => {
    lines.push(`${i + 1}. ${x.name} (${x.brand})${x.pre ? " - PRE-ORDER" : ""}`);
    lines.push(`   Size: ${sizeLabel(x.size)}${x.custom ? " (size not listed)" : ""}`);
    lines.push(`   Price: ${peso(x.price)}${x.qty > 1 ? ` x ${x.qty}` : ""}`);
  });
  const total = cart.reduce((t, x) => t + x.price * x.qty, 0);
  lines.push("", `Total: ${peso(total)} (plus shipping)${cart.some(x => x.pre) ? "\nFor pre-orders: please confirm the price and arrival date." : ""}`);
  lines.push("", "DELIVERY DETAILS");
  lines.push(`Name: ${val("name")}`, `Mobile: ${val("phone")}`);
  if (isShip()) {
    lines.push("Delivery: Ship to my address");
    lines.push(`Address: ${[val("street"), "Brgy. " + val("brgy"), val("city"), val("prov") + (val("zip") ? " " + val("zip") : "")].join(", ")}`);
  } else lines.push("Delivery: Meet-up around Cabiao");
  if (val("notes")) lines.push(`Landmark / notes: ${val("notes")}`);
  lines.push(`Payment: ${val("pay")}`);
  return lines.join("\n");
}
function updateOrderMsg() {
  const t = orderMessage();
  $("f-msg").textContent = t;
  $("f-sms").href = `sms:${C.phone}?&body=${encodeURIComponent(t)}`;
}
function checkForm() {
  let first = null;
  F.forEach(k => {
    const el = $("f-" + k);
    let bad = el.required && !el.value.trim();
    if (k === "phone" && el.value.trim() && el.value.replace(/\D/g, "").length < 10) bad = true;
    el.setAttribute("aria-invalid", bad);
    if (bad && !first) first = el;
  });
  $("f-err").textContent = first ? (first.id === "f-phone" && first.value ? "Check your mobile number (11 digits, like 0917 123 4567)." : "Please fill in the boxes marked in red.") : "";
  $("f-err").hidden = !first;
  if (first) first.focus();
  return !first;
}
$("ship-form").addEventListener("input", e => { if (e.target.id === "f-method") syncMethod(); e.target.removeAttribute("aria-invalid"); updateOrderMsg(); });
$("ship-form").addEventListener("change", e => { if (e.target.id === "f-method") { syncMethod(); updateOrderMsg(); } });
function remember() {
  try {
    if ($("f-remember").checked) localStorage.setItem(ME_KEY, JSON.stringify(Object.fromEntries(F.map(k => [k, $("f-" + k).value]))));
    else localStorage.removeItem(ME_KEY);
  } catch {}
}
$("ship-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!checkForm()) return;
  remember();
  const t = orderMessage();
  try { navigator.clipboard.writeText(t).then(() => { $("f-note").textContent = "Message copied. If Messenger opens empty, just paste it."; }, () => {}); } catch {}
  window.open(mm(t), "_blank", "noopener");
});
$("f-sms").addEventListener("click", e => { if (!checkForm()) e.preventDefault(); else remember(); });

// Small message at the bottom after adding to the cart
let toastTimer;
function toast(text, withCart) {
  const t = $("toast");
  t.innerHTML = esc(text) + (withCart ? ' <button type="button">View cart</button>' : "");
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3500);
}
$("toast").addEventListener("click", e => { if (e.target.closest("button")) { $("toast").hidden = true; openCart(); } });
renderCartCount();

/* ---------- 6. Full view (big photo with zoom, for everyone who needs a closer look) ---------- */
const viewer = $("viewer"), stage = $("v-stage"), vImg = $("v-img");
let vList = [], vAt = 0, zoom = 1;
const ZOOMS = [1, 2, 3];   // 1 = whole photo fits the screen

function setZoom(z, x = 0.5, y = 0.5) {   // x, y = which part of the photo to keep in view (0–1)
  zoom = Math.max(ZOOMS[0], Math.min(ZOOMS.at(-1), z));
  stage.classList.toggle("zoomed", zoom > 1);
  vImg.style.width = zoom > 1 ? stage.clientWidth * zoom + "px" : "";
  $("v-in").disabled = zoom === ZOOMS.at(-1);
  $("v-out").disabled = zoom === 1;
  if (zoom > 1) {   // scroll so the chosen spot is in the middle of the screen
    stage.scrollLeft = vImg.offsetWidth * x - stage.clientWidth / 2;
    stage.scrollTop = vImg.offsetHeight * y - stage.clientHeight / 2;
  }
}
function showPhoto(i) {
  vAt = (i + vList.length) % vList.length;
  const p = vList[vAt];
  vImg.src = p.src; vImg.alt = p.alt || "";
  $("v-cap").textContent = p.cap || "";
  $("v-count").textContent = vList.length > 1 ? `Photo ${vAt + 1} of ${vList.length}` : "";
  $("v-prev").hidden = $("v-next").hidden = vList.length < 2;
  setZoom(1);
}
function openViewer(list, i = 0) { vList = list; showPhoto(i); viewer.showModal(); }

$("v-prev").addEventListener("click", () => showPhoto(vAt - 1));
$("v-next").addEventListener("click", () => showPhoto(vAt + 1));
// + and − keep the middle of what you're looking at in the middle.
function centerSpot() {
  if (zoom === 1) return [0.5, 0.5];
  return [(stage.scrollLeft + stage.clientWidth / 2) / vImg.offsetWidth, (stage.scrollTop + stage.clientHeight / 2) / vImg.offsetHeight];
}
$("v-in").addEventListener("click", () => setZoom(ZOOMS[ZOOMS.indexOf(zoom) + 1], ...centerSpot()));
$("v-out").addEventListener("click", () => setZoom(ZOOMS[ZOOMS.indexOf(zoom) - 1], ...centerSpot()));
// Tap the photo: zoom in on that spot. Tap again: back to the whole photo.
vImg.addEventListener("click", e => {
  const r = vImg.getBoundingClientRect();
  zoom > 1 ? setZoom(1) : setZoom(2, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});
viewer.addEventListener("keydown", e => {
  if (e.key === "ArrowRight" && zoom === 1) showPhoto(vAt + 1);
  if (e.key === "ArrowLeft" && zoom === 1) showPhoto(vAt - 1);
  if (e.key === "+" || e.key === "=") setZoom(ZOOMS[ZOOMS.indexOf(zoom) + 1] || zoom);
  if (e.key === "-") setZoom(ZOOMS[ZOOMS.indexOf(zoom) - 1] || zoom);
});

// Proof and customer photos
document.addEventListener("click", e => {
  const b = e.target.closest("[data-view]"); if (!b) return;
  const list = (b.dataset.view === "proof" ? proof : customers).map(p => ({
    src: p.photo, alt: p.title || p.caption || "", cap: [p.title, p.text || p.caption].filter(Boolean).join(" · ") }));
  openViewer(list, +b.dataset.i);
});
// Shoe photos: the "Full view" button, or tap the photo
const shoeViewer = () => openViewer(cur.photos.map((src, i) => ({ src, alt: `${cur.name}, photo ${i + 1}`, cap: cur.name })), slideIndex());
$("p-full").addEventListener("click", shoeViewer);
$("p-track").addEventListener("click", e => { if (e.target.closest(".gal-slide")) shoeViewer(); });

/* ---------- 7. Menu: highlight the section you are looking at ---------- */
const navLinks = [...document.querySelectorAll(".links a")];
const spy = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) navLinks.forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + en.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
navLinks.forEach(a => { const s = document.querySelector(a.getAttribute("href")); if (s) spy.observe(s); });

// Phones: the menu button opens and closes the section links.
const menuBtn = $("menu-btn");
const setMenu = open => { document.body.classList.toggle("menu-open", open); menuBtn.setAttribute("aria-expanded", open); };
menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
document.querySelector(".links").addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

// Close buttons and tapping outside close any popup.
document.querySelectorAll("dialog").forEach(d => {
  d.querySelector(".x").addEventListener("click", () => d.close());
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
});

loadStock();
}
