/* =====================================================================
   COURTSIDE KICKS — ADMIN PAGE LOGIC
   Log in, add/edit shoes, drag-and-drop photos.
   Saves to Supabase. Security rules on the server decide who may edit,
   so this page can't be used by strangers even if they find it.
===================================================================== */
{
const C = CONFIG;
const sb = supabase.createClient(C.supabaseUrl, C.supabaseKey);
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const thumb = src => /\/storage\/v1\/object\/public\/photos\/.+\.jpg$/.test(src || "") ? src.replace(/\.jpg$/, "_t.jpg") : src;
const peso = n => "₱" + Number(n || 0).toLocaleString("en-PH");

/* ---------- Small helpers ---------- */
function toast(msg, bad) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = "toast"), bad ? 6000 : 2800);
}
function busy(btn, on, label = "Saving…") {
  btn.disabled = on;
  if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; }
  else if (btn.dataset.label) btn.textContent = btn.dataset.label;
}
function show(screen) {
  ["login-screen", "reset-screen", "wait-screen", "app-screen"].forEach(id => ($(id).hidden = id !== screen));
}

/* ---------- 1. Log in / create account ---------- */
let mode = "login";
function renderMode() {
  const login = mode === "login";
  $("login-title").textContent = login ? "Log in" : "Create your account";
  $("login-btn").textContent = login ? "Log in" : "Create account";
  $("toggle-mode").textContent = login ? "First time? Create your account" : "Already have an account? Log in";
  $("password").autocomplete = login ? "current-password" : "new-password";
}
// Sign-up can be switched off in config.js once everyone has an account.
$("toggle-mode").hidden = C.allowSignup === false;
$("toggle-mode").addEventListener("click", () => { mode = mode === "login" ? "signup" : "login"; $("login-msg").textContent = ""; renderMode(); });

// Password rules: long beats complicated. Blocks the passwords hackers try first.
const COMMON = ["password", "123456", "qwerty", "courtside", "kicks", "iloveyou", "admin", "letmein", "abc123"];
function pwProblem(pw, email = "") {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (COMMON.some(w => pw.toLowerCase().includes(w)) && pw.length < 16) return "That password is too easy to guess. Try a short sentence.";
  if (/^(.)\1+$/.test(pw)) return "Don't use the same letter or number again and again.";
  if (email && pw.toLowerCase().includes(email.split("@")[0].toLowerCase())) return "Don't put your email name in your password.";
  return "";
}
// "Show password" checkboxes
document.querySelectorAll("[data-show-pw]").forEach(box => box.addEventListener("change", () =>
  box.dataset.showPw.split(" ").forEach(id => ($(id).type = box.checked ? "text" : "password"))));

function friendly(m) {
  if (/rate limit|too many/i.test(m)) return "Too many tries. Please wait a few minutes and try again.";
  if (/same.*password|different from the old/i.test(m)) return "The new password must be different from the old one.";
  if (/invalid login/i.test(m)) return "Wrong email or password.";
  if (/not confirmed/i.test(m)) return "Please confirm your email first. Check your inbox (and spam).";
  if (/already registered/i.test(m)) return "This email already has an account. Log in instead.";
  return m;
}

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("email").value.trim(), password = $("password").value;
  const btn = $("login-btn");
  if (mode === "signup") { const p = pwProblem(password, email); if (p) { $("login-msg").textContent = p; return; } }
  busy(btn, true, "Please wait…");
  const { error } = mode === "login"
    ? await sb.auth.signInWithPassword({ email, password })
    : await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
  busy(btn, false);
  if (error) { $("login-msg").textContent = friendly(error.message); return; }
  if (mode === "signup") {
    mode = "login"; renderMode();
    $("login-msg").textContent = "Account created! Open the email we sent you and tap the confirmation link. Then come back here and log in.";
  }
});

document.querySelectorAll("[data-logout]").forEach(b => b.addEventListener("click", () => sb.auth.signOut()));

// Forgot password: we email a link. The message is the same either way, so strangers can't check which emails have accounts.
$("forgot").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) { $("login-msg").textContent = "Type your email above first, then tap Forgot password."; $("email").focus(); return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  $("login-msg").textContent = error && /rate limit/i.test(error.message)
    ? friendly(error.message)
    : "If this email has an account, we sent a link to set a new password. Check your inbox and spam.";
});
// The link in that email opens this page in "recovery" mode: ask for the new password.
let recovering = false;
$("reset-form").addEventListener("submit", async e => {
  e.preventDefault();
  const pw = $("reset-pw").value;
  if (pw !== $("reset-pw2").value) return ($("reset-msg").textContent = "The two passwords are not the same.");
  const p = pwProblem(pw); if (p) return ($("reset-msg").textContent = p);
  busy($("reset-btn"), true);
  const { error } = await sb.auth.updateUser({ password: pw });
  busy($("reset-btn"), false);
  if (error) return ($("reset-msg").textContent = friendly(error.message));
  await sb.auth.signOut({ scope: "others" });   // anyone else logged in with the old password is kicked out
  recovering = false;
  toast("New password saved ✓");
  route((await sb.auth.getSession()).data.session);
});

// My account: change password (checks the current one first)
$("pw-form").addEventListener("submit", async e => {
  e.preventDefault();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return toast("Please log in again.", true);
  const email = session.user.email, oldPw = $("pw-old").value, pw = $("pw-new").value;
  if (pw !== $("pw-new2").value) return toast("The two new passwords are not the same.", true);
  if (pw === oldPw) return toast("The new password must be different from the old one.", true);
  const p = pwProblem(pw, email); if (p) return toast(p, true);
  const btn = $("pw-btn");
  busy(btn, true, "Checking…");
  try {
    const check = await sb.auth.signInWithPassword({ email, password: oldPw });
    if (check.error) throw new Error(/invalid login/i.test(check.error.message) ? "Your current password is wrong." : friendly(check.error.message));
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) throw new Error(friendly(error.message));
    await sb.auth.signOut({ scope: "others" });
    $("pw-form").reset();
    toast("Password changed ✓ Other devices were logged out.");
  } catch (err) { toast(err.message, true); }
  finally { busy(btn, false); }
});
$("logout-all").addEventListener("click", async () => {
  if (!confirm("Log out on every phone and computer, including this one?")) return;
  await sb.auth.signOut({ scope: "global" });
});

// Decide which screen to show whenever the login state changes.
let loaded = false;
async function route(session) {
  if (recovering) { show("reset-screen"); return; }
  if (!session) { loaded = false; show("login-screen"); return; }
  $("acc-email").textContent = session.user.email;
  // Admins can see their own row in the admins table; others see nothing.
  const { data } = await sb.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
  if (!data) {
    $("wait-email").textContent = session.user.email;
    $("wait-id").textContent = session.user.id;
    show("wait-screen");
    return;
  }
  show("app-screen");
  if (!loaded) { loaded = true; loadShoes(); loadGallery(); loadStore(); }
}
// setTimeout: don't call Supabase inside the auth callback itself (it can freeze).
sb.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") recovering = true;
  setTimeout(() => route(session), 0);
});

/* ---------- 2. Tabs ---------- */
document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t === tab));
  document.querySelectorAll(".panel").forEach(p => (p.hidden = p.id !== tab.dataset.panel));
}));

/* ---------- 3. Photos: shrink, upload, remove ---------- */
// Phone photos are big (3–8 MB). Shrink to max 1400px JPG so the shop loads fast.
async function shrink(file, max = 1400, quality = 0.82) {
  if (!file.type.startsWith("image/")) throw new Error("That file is not a photo.");
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!img) throw new Error("Can't read this photo. Try a JPG or PNG.");
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob(b => (b ? ok(b) : fail(new Error("Couldn't process the photo."))), "image/jpeg", quality));
}
// Read a photo's size (to warn about small, blurry photos).
async function photoSize(file) {
  const img = await createImageBitmap(file).catch(() => null);
  return img ? { w: img.width, h: img.height } : null;
}
// Each photo is saved twice: a big one (full view) and a small one "_t" (shoe cards).
// The small one is about 40 KB instead of 250 KB, so the shop loads fast on cheap phones.
// cacheControl: names never repeat, so phones can keep the photo for a year without re-downloading.
async function upload(file, folder) {
  const [big, small] = await Promise.all([shrink(file), shrink(file, 480, 0.75)]);
  const id = `${folder}/${crypto.randomUUID()}`;
  const opts = { contentType: "image/jpeg", cacheControl: "31536000" };
  const a = await sb.storage.from("photos").upload(`${id}.jpg`, big, opts);
  if (a.error) throw a.error;
  const b = await sb.storage.from("photos").upload(`${id}_t.jpg`, small, opts);
  if (b.error) { await sb.storage.from("photos").remove([`${id}.jpg`]); throw b.error; }
  return sb.storage.from("photos").getPublicUrl(`${id}.jpg`).data.publicUrl;
}
// Delete an old photo from storage (only ones we uploaded, not the sample files).
async function removePhoto(url) {
  const mark = "/storage/v1/object/public/photos/";
  const i = (url || "").indexOf(mark);
  if (i < 0) return;
  const path = decodeURIComponent(url.slice(i + mark.length));
  await sb.storage.from("photos").remove([path, path.replace(/\.jpg$/, "_t.jpg")]);   // big + small
}

// Make any box a drop zone: drag photos onto it, or tap it to pick photos.
function dropZone(el, onFiles, multiple = false) {
  const input = el.querySelector("input[type=file]");
  el.addEventListener("click", e => { if (e.target !== input) input.click(); });
  el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  input.addEventListener("change", () => { if (input.files.length) onFiles([...input.files]); input.value = ""; });
  ["dragenter", "dragover"].forEach(t => el.addEventListener(t, e => { e.preventDefault(); el.classList.add("over"); }));
  ["dragleave", "drop"].forEach(t => el.addEventListener(t, e => { e.preventDefault(); el.classList.remove("over"); }));
  el.addEventListener("drop", e => {
    const files = [...e.dataTransfer.files].filter(f => f.type.startsWith("image/"));
    if (!files.length) return toast("Please drop a photo (JPG or PNG).", true);
    onFiles(multiple ? files : [files[0]]);
  });
}

/* ---------- 4. Shoes list ---------- */
let shoes = [];
const pairsLeft = s => (s.sizes || []).reduce((n, z) => n + (+z.q || 0), 0);

async function loadShoes() {
  const { data, error } = await sb.from("products").select("*").order("created_at", { ascending: false });
  if (error) return toast("Couldn't load shoes: " + error.message, true);
  shoes = data;
  renderShoes();
}
function renderShoes() {
  const q = $("search").value.trim().toLowerCase();
  const list = shoes.filter(s => !q || `${s.name} ${s.brand}`.toLowerCase().includes(q));
  $("shoe-count").textContent = `${shoes.length} shoes · ${shoes.filter(s => s.status === "available").reduce((n, s) => n + pairsLeft(s), 0)} pairs in stock`;   // pre-order pairs aren't here yet
  $("shoe-list").innerHTML = list.map(s => {
    const n = pairsLeft(s), pre = s.status === "pre-order", noSizes = !pre && s.status === "available" && !(s.sizes || []).length;
    const out = !pre && !noSizes && (s.status === "sold out" || n === 0);
    const onSale = s.sale_price != null && +s.sale_price < +s.price;
    return `<button type="button" class="row" data-id="${s.id}">
      <img src="${esc(thumb(s.photo_url || ""))}" alt="" loading="lazy">
      <span class="row-main">
        <strong>${esc(s.name)}${s.is_example ? ` <em class="ex-pill">Example</em>` : ""}</strong>
        <span class="muted">${esc(s.brand)}, ${onSale ? `<s>${peso(s.price)}</s> ${peso(s.sale_price)} sale` : peso(s.price)}${(s.photos || []).length > 1 ? `, ${s.photos.length} photos` : ""}</span>
        <span class="row-sizes">${(s.sizes || []).map(z => `<i class="${+z.q ? "" : "zero"}">${esc(z.s)}<b>×${+z.q || 0}</b></i>`).join("")}</span>
      </span>
      <span class="pill${noSizes ? " warn" : out ? " out" : pre ? " pre" : ""}">${noSizes ? "Add sizes" : out ? "Sold out" : pre ? "Pre-order" : n + " left"}</span>
    </button>`;
  }).join("") || `<p class="muted">No shoes yet. Tap "+ Add shoe".</p>`;
  $("ex-bar").hidden = !shoes.some(s => s.is_example);
  $("del-all").hidden = !shoes.length;
}
// Start over: removes every shoe and its photos. Asks twice because it can't be undone.
$("del-all").addEventListener("click", async () => {
  const n = shoes.length;
  if (prompt(`This deletes ALL ${n} shoes and their photos. It can't be undone.\n\nType DELETE to continue.`) !== "DELETE") return toast("Nothing deleted.");
  const all = [...shoes];
  const { data: gone, error } = await sb.from("products").delete().in("id", all.map(s => s.id)).select("id");
  if (error || !gone?.length) return toast("Not deleted: " + (error?.message || "you may be logged out. Log in again and retry."), true);
  const goneIds = new Set(gone.map(g => g.id));
  all.filter(s => goneIds.has(s.id)).forEach(s => photosOf(s).forEach(removePhoto));
  toast(`Deleted ${gone.length} shoes ✓`);
  loadShoes();
});
// Example shoes: one button removes them all. Their photos are site files, so nothing to clean up in storage.
$("ex-delete").addEventListener("click", async () => {
  const n = shoes.filter(s => s.is_example).length;
  if (!confirm(`Delete the ${n} example shoes? Your own shoes stay.`)) return;
  const { data: gone, error } = await sb.from("products").delete().eq("is_example", true).select("id");
  if (error || !gone?.length) return toast("Not deleted: " + (error?.message || "you may be logged out. Log in again and retry."), true);
  toast("Examples deleted ✓");
  loadShoes();
});
$("search").addEventListener("input", renderShoes);
$("shoe-list").addEventListener("click", e => { const r = e.target.closest(".row"); if (r) openEditor(shoes.find(s => s.id === r.dataset.id)); });
$("add-shoe").addEventListener("click", () => openEditor(null));

/* ---------- 5. Add / edit a shoe ---------- */
const editor = $("editor");
let editing = null, sizeRows = [];
// Photos in the editor: saved ones have a url, new ones have a file (uploaded on Save).
let photoItems = [];
const MAX_PHOTOS = 8;
const photosOf = s => (s?.photos?.length ? s.photos : s?.photo_url ? [s.photo_url] : []);

function renderPhotos() {
  const box = $("ed-photos");
  box.innerHTML = photoItems.map((p, i) => `
    <div class="ph-item${i === 0 ? " cover" : ""}" data-i="${i}">
      <img src="${esc(p.preview)}" alt="Photo ${i + 1}">
      ${i === 0 ? `<span class="cover-tag">Cover</span>` : `<button type="button" class="make-cover" data-act="cover">Make cover</button>`}
      <div class="ph-tools">
        <button type="button" data-act="left" aria-label="Move photo ${i + 1} left" ${i === 0 ? "disabled" : ""}>‹</button>
        <button type="button" data-act="right" aria-label="Move photo ${i + 1} right" ${i === photoItems.length - 1 ? "disabled" : ""}>›</button>
        <button type="button" data-act="remove" aria-label="Remove photo ${i + 1}">✕</button>
      </div>
    </div>`).join("") +
    (photoItems.length < MAX_PHOTOS
      ? `<div class="drop ph-add" role="button" tabindex="0" aria-label="Add photos">
           <strong>+ Add photos</strong><span>Drag here or tap</span>
           <input type="file" accept="image/*" multiple hidden>
         </div>`
      : "");
  const add = box.querySelector(".ph-add");
  if (add) dropZone(add, addPhotos, true);
}
async function addPhotos(files) {
  const room = MAX_PHOTOS - photoItems.length;
  if (files.length > room) toast(`Only ${MAX_PHOTOS} photos per shoe. Added the first ${room}.`, true);
  let small = 0;
  for (const file of files.slice(0, room)) {
    const size = await photoSize(file);
    if (!size) { toast(`${file.name}: can't read this photo. Try a JPG or PNG.`, true); continue; }
    if (Math.min(size.w, size.h) < 600) small++;
    photoItems.push({ file, preview: URL.createObjectURL(file) });
  }
  if (small) toast(`${small} photo${small === 1 ? " is" : "s are"} small and may look blurry. Bigger photos look better.`, true);
  renderPhotos();
}
$("ed-photos").addEventListener("click", e => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const i = +b.closest(".ph-item").dataset.i;
  const move = (from, to) => photoItems.splice(to, 0, photoItems.splice(from, 1)[0]);
  if (b.dataset.act === "left") move(i, i - 1);
  if (b.dataset.act === "right") move(i, i + 1);
  if (b.dataset.act === "cover") move(i, 0);
  if (b.dataset.act === "remove") photoItems.splice(i, 1);
  renderPhotos();
});
function openEditor(shoe) {
  editing = shoe;
  $("ed-title").textContent = shoe ? "Edit shoe" : "Add shoe";
  $("ed-name").value = shoe?.name || "";
  $("ed-brand").value = shoe?.brand || "";
  $("ed-price").value = shoe ? Number(shoe.price) : "";
  $("ed-sale").value = shoe?.sale_price != null ? Number(shoe.sale_price) : "";
  $("ed-tag").value = shoe?.tag || "";
  $("ed-status").value = shoe?.status || "available";
  $("ed-note").value = shoe?.note || "";
  sizeRows = (shoe?.sizes || []).map(z => ({ s: String(z.s), q: +z.q || 0 }));
  $("ed-delete").hidden = !shoe;
  const brands = [];   // the usual brands + ones he typed before (same name in different capitals counts once)
  [...BRANDS, ...shoes.filter(s => !s.is_example).map(s => s.brand)].forEach(x => {
    if (x && x !== "Other" && !brands.some(y => y.toLowerCase() === x.toLowerCase())) brands.push(x);
  });
  $("brand-chips").innerHTML = brands.map(b => `<button type="button" data-v="${esc(b)}">${esc(b)}</button>`).join("");
  $("tag-chips").innerHTML = TAGS.map(t => `<button type="button" data-v="${esc(t)}">${t || "None"}</button>`).join("");
  $("size-chips").innerHTML = SIZES.map(z => `<button type="button" data-v="${z}">${z}</button>`).join("");
  markChips();
  photoItems = photosOf(shoe).map(url => ({ url, preview: url }));
  renderPhotos();
  renderSizes();
  editor.showModal();
}

// One-tap buttons. Tapping replaces the text, so there's no need to delete it first.
const BRANDS = ["Nike", "Jordan", "Adidas", "Li-Ning", "Anta", "Peak", "361°", "Under Armour", "Puma", "New Balance"];
const TAGS = ["", "New", "Hot", "Restock", "Sale", "Limited", "Best seller"];
const SIZES = ["7", "7.5", "8", "8.5", "9", "9.5", "10", "10.5", "11", "11.5", "12", "13"];
function markChips() {
  ["brand-chips", "tag-chips"].forEach(id => {
    const val = $($(id).dataset.for).value.trim().toLowerCase();
    $(id).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v.toLowerCase() === val));
  });
  $("size-chips").querySelectorAll("button").forEach(b => {
    const row = sizeRows.find(z => z.s === b.dataset.v);
    b.setAttribute("aria-pressed", !!row);
    b.textContent = row ? `${b.dataset.v} ×${row.q}` : b.dataset.v;
  });
}
["brand-chips", "tag-chips"].forEach(id => $(id).addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  $($(id).dataset.for).value = b.dataset.v;
  markChips();
}));
["ed-brand", "ed-tag"].forEach(id => $(id).addEventListener("input", markChips));
$("size-chips").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const row = sizeRows.find(z => z.s === b.dataset.v);
  if (row) row.q++;
  else {   // keep sizes in order: 7, 7.5, 8...
    sizeRows.push({ s: b.dataset.v, q: 1 });
    sizeRows.sort((a, c) => (isNaN(a.s) || isNaN(c.s)) ? 0 : a.s - c.s);
  }
  renderSizes();
});

function renderSizes() {
  setTimeout(markChips);
  $("ed-sizes").innerHTML = sizeRows.map((z, i) => `
    <div class="size-row" data-i="${i}">
      <label>Size <input class="sz-in" maxlength="12" value="${esc(z.s)}" aria-label="Size"></label>
      <div class="stepper">
        <button type="button" data-act="minus" aria-label="One less pair">−</button>
        <output aria-label="Pairs left">${z.q}</output>
        <button type="button" data-act="plus" aria-label="One more pair">+</button>
      </div>
      <button type="button" class="icon-del" data-act="del" aria-label="Remove this size">✕</button>
    </div>`).join("") || `<p class="muted">No sizes yet. Tap "+ Add size".</p>`;
}
$("ed-sizes").addEventListener("click", e => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const i = +b.closest(".size-row").dataset.i;
  if (b.dataset.act === "plus") sizeRows[i].q++;
  if (b.dataset.act === "minus") sizeRows[i].q = Math.max(0, sizeRows[i].q - 1);
  if (b.dataset.act === "del") sizeRows.splice(i, 1);
  renderSizes();
});
$("ed-sizes").addEventListener("input", e => {
  if (e.target.classList.contains("sz-in")) sizeRows[+e.target.closest(".size-row").dataset.i].s = e.target.value.trim();
});
$("add-size").addEventListener("click", () => {
  const last = parseFloat(sizeRows.at(-1)?.s);
  sizeRows.push({ s: isNaN(last) ? "8" : String(last + 0.5), q: 1 });
  renderSizes();
  $("ed-sizes").querySelector(".size-row:last-child .sz-in")?.focus();
});

$("ed-form").addEventListener("submit", async e => {
  e.preventDefault();
  const sizes = sizeRows.filter(z => z.s).map(z => ({ s: z.s, q: z.q }));
  const dup = sizes.map(z => z.s).find((s, i, a) => a.indexOf(s) !== i);
  if (dup) return toast(`Size ${dup} is listed twice.`, true);
  const row = {
    name: $("ed-name").value.trim(),
    brand: $("ed-brand").value.trim() || "Other",
    price: Math.max(0, Number($("ed-price").value) || 0),
    sale_price: $("ed-sale").value === "" ? null : Math.max(0, Number($("ed-sale").value) || 0),
    tag: $("ed-tag").value.trim(),
    note: $("ed-note").value.trim(),
    sizes,
    status: $("ed-status").value
  };
  if (row.sale_price !== null && row.sale_price >= row.price) { $("ed-sale").focus(); return toast("The sale price should be lower than the normal price.", true); }
  if (!row.name) { $("ed-name").focus(); return toast("Please type the shoe name.", true); }
  if (!photoItems.length) return toast("Please add at least one photo of the shoe.", true);
  if (row.status === "available" && !sizes.some(z => z.q > 0) &&
      !confirm("No pairs added yet, so the shop will show this shoe as \"Sold out\".\n\nTap Cancel, then tap a size below to add pairs. Or tap OK to save anyway.")) {
    $("size-chips").scrollIntoView({ block: "center" });
    return;
  }

  const btn = $("ed-save");
  busy(btn, true);
  const uploaded = [];
  try {
    // Upload the new photos in order, keep the saved ones as they are.
    const total = photoItems.filter(p => p.file).length;
    const urls = [];
    for (const p of photoItems) {
      if (p.file) {
        btn.textContent = `Uploading photo ${uploaded.length + 1} of ${total}…`;
        const url = await upload(p.file, "products");
        uploaded.push(url);
        urls.push(url);
      } else urls.push(p.url);
    }
    btn.textContent = "Saving…";
    row.photos = urls;
    row.photo_url = urls[0];   // the cover
    // .select() returns the saved row. If the server quietly blocked the change, nothing comes back.
    const { data: saved, error } = editing
      ? await sb.from("products").update(row).eq("id", editing.id).select("id")
      : await sb.from("products").insert(row).select("id");
    if (error) throw error;
    if (!saved?.length) throw new Error("you may be logged out. Log in again and retry.");
    // Clean up photos that were removed from this shoe.
    photosOf(editing).filter(u => !urls.includes(u)).forEach(removePhoto);
    editor.close();
    toast("Saved ✓ The shop shows it now.");
    loadShoes();
  } catch (err) {
    uploaded.forEach(removePhoto);   // don't leave unused uploads behind
    toast("Not saved: " + (err.message || err), true);
  } finally {
    busy(btn, false);
  }
});
$("ed-delete").addEventListener("click", async () => {
  if (!confirm(`Delete "${editing.name}"? This can't be undone.`)) return;
  const { data: gone, error } = await sb.from("products").delete().eq("id", editing.id).select("id");
  if (error || !gone?.length) return toast("Not deleted: " + (error?.message || "you may be logged out. Log in again and retry."), true);
  photosOf(editing).forEach(removePhoto);
  editor.close();
  toast("Deleted");
  loadShoes();
});
$("ed-cancel").addEventListener("click", () => editor.close());

/* ---------- 6. Legit check and customer photos ---------- */
let gallery = [];
const folderOf = kind => (kind === "proof" ? "proof" : "customers");

async function loadGallery() {
  const { data, error } = await sb.from("gallery").select("*").order("sort").order("created_at");
  if (error) return toast("Couldn't load photos: " + error.message, true);
  gallery = data;
  renderGallery("proof");
  renderGallery("customer");
}
function renderGallery(kind) {
  const box = $(`${kind}-list`);
  const list = gallery.filter(g => g.kind === kind);
  box.innerHTML = list.map(g => `
    <div class="g-item" data-id="${g.id}">
      <div class="g-photo" role="button" tabindex="0" aria-label="Replace this photo">
        <img src="${esc(g.photo_url)}" alt=""><span>Tap or drop to replace</span>
        <input type="file" accept="image/*" hidden>
      </div>
      ${kind === "proof" ? `<input class="g-title" value="${esc(g.title)}" placeholder="Title (e.g. DTI registered)" maxlength="80" aria-label="Title">` : ""}
      <input class="g-cap" value="${esc(g.caption)}" placeholder="${kind === "proof" ? "Short note" : "Caption (optional)"}" maxlength="160" aria-label="Caption">
      <button type="button" class="link danger g-del">Delete photo</button>
    </div>`).join("") || `<p class="muted">No photos yet.</p>`;
  box.querySelectorAll(".g-item").forEach(item => {
    const g = gallery.find(x => x.id === item.dataset.id);
    dropZone(item.querySelector(".g-photo"), ([file]) => replacePhoto(g, file));
  });
}
async function replacePhoto(g, file) {
  try {
    toast("Uploading…");
    const url = await upload(file, folderOf(g.kind));
    const { data: saved, error } = await sb.from("gallery").update({ photo_url: url }).eq("id", g.id).select("id");
    if (error) throw error;
    if (!saved?.length) throw new Error("you may be logged out. Log in again and retry.");
    removePhoto(g.photo_url);
    toast("Photo replaced ✓");
    loadGallery();
  } catch (err) { toast("Not saved: " + (err.message || err), true); }
}

["proof", "customer"].forEach(kind => {
  const box = $(`${kind}-list`);
  // Typing a title or caption saves when you leave the box.
  box.addEventListener("change", async e => {
    const field = e.target.classList.contains("g-title") ? "title" : e.target.classList.contains("g-cap") ? "caption" : null;
    if (!field) return;
    const id = e.target.closest(".g-item").dataset.id, value = e.target.value.trim();
    const { data: saved, error } = await sb.from("gallery").update({ [field]: value }).eq("id", id).select("id");
    if (error || !saved?.length) return toast("Not saved: " + (error?.message || "you may be logged out. Log in again and retry."), true);
    gallery.find(g => g.id === id)[field] = value;
    toast("Saved ✓");
  });
  box.addEventListener("click", async e => {
    if (!e.target.classList.contains("g-del")) return;
    const g = gallery.find(x => x.id === e.target.closest(".g-item").dataset.id);
    if (!confirm("Delete this photo? This can't be undone.")) return;
    const { data: gone, error } = await sb.from("gallery").delete().eq("id", g.id).select("id");
    if (error || !gone?.length) return toast("Not deleted: " + (error?.message || "you may be logged out. Log in again and retry."), true);
    removePhoto(g.photo_url);
    toast("Deleted");
    loadGallery();
  });
  // The big drop zone adds new photos (several at once).
  const zone = $(`${kind}-drop`);
  dropZone(zone, async files => {
    let added = 0;
    const start = gallery.filter(g => g.kind === kind).reduce((m, g) => Math.max(m, g.sort), 0);
    zone.classList.add("busy");
    for (const [i, file] of files.entries()) {
      zone.dataset.msg = `Uploading ${i + 1} of ${files.length}…`;
      try {
        const url = await upload(file, folderOf(kind));
        const { error } = await sb.from("gallery").insert({ kind, photo_url: url, sort: start + i + 1 });
        if (error) throw error;
        added++;
      } catch (err) { toast(`${file.name}: ${err.message || err}`, true); }
    }
    zone.classList.remove("busy");
    if (added) toast(`${added} photo${added > 1 ? "s" : ""} added ✓`);
    loadGallery();
  }, true);
});

/* ---------- 7. Store info (headline, top photo, followers, contact) ---------- */
const ST_FIELDS = ["headline", "subtext", "hero_link", "phone", "where", "payment", "shipping"];
let store = {}, heroFile = null, heroRemoved = false;
function showHero(src) {
  $("st-img").src = src || ""; $("st-img").hidden = !src;
  $("st-none").hidden = !!src; $("st-remove").hidden = !src;
}
async function loadStore() {
  const { data, error } = await sb.from("site_settings").select("data").eq("id", 1).single();
  if (error) return toast("Couldn't load store info: " + error.message, true);
  store = data.data || {};
  ST_FIELDS.forEach(k => ($("st-" + k).value = store[k] || ""));
  heroFile = null; heroRemoved = false;
  showHero(store.hero_photo);
  // Social links and FAQ: use the saved ones, or the starting ones from config.js.
  const links = store.socials || Object.fromEntries(SOCIALS.map(s => [s.name, s.url]));
  $("st-socials").innerHTML = SOCIALS.map((s, i) => `
    <label>${esc(s.name)} <input type="url" inputmode="url" data-soc="${esc(s.name)}" value="${esc(links[s.name] || "")}" placeholder="https://…"></label>`).join("");
  faqRows = (store.faq || FAQ).map(f => ({ q: f.q, a: f.a }));
  renderFaq();
  badgeRows = (store.badges || BADGES).map(b => ({ title: b.title, text: b.text }));
  renderBadgeRows();
  // Saved order first; any section missing from the save is added at the end.
  const saved = (store.sections || []).filter(s => SECTIONS.some(d => d.id === s.id));
  secRows = [...saved, ...SECTIONS.filter(d => !saved.some(s => s.id === d.id))]
    .map(s => ({ ...SECTIONS.find(d => d.id === s.id), ...s }));
  renderSections();
}

/* Stickers under the headline */
let badgeRows = [];
function renderBadgeRows() {
  $("st-badges").innerHTML = badgeRows.map((b, i) => `
    <div class="faq-row" data-i="${i}">
      <input data-f="title" maxlength="30" value="${esc(b.title)}" placeholder="Big text, e.g. 74K followers" aria-label="Sticker ${i + 1} big text">
      <input data-f="text" maxlength="40" value="${esc(b.text)}" placeholder="Small text, e.g. and counting on Facebook" aria-label="Sticker ${i + 1} small text">
      <button type="button" class="link danger" data-del>Remove sticker</button>
    </div>`).join("") || `<p class="muted">No stickers.</p>`;
  $("st-add-badge").hidden = badgeRows.length >= 6;
}
$("st-badges").addEventListener("input", e => {
  const row = e.target.closest(".faq-row"); if (row) badgeRows[+row.dataset.i][e.target.dataset.f] = e.target.value;
});
$("st-badges").addEventListener("click", e => {
  if (!e.target.matches("[data-del]")) return;
  badgeRows.splice(+e.target.closest(".faq-row").dataset.i, 1); renderBadgeRows();
});
$("st-add-badge").addEventListener("click", () => {
  badgeRows.push({ title: "", text: "" }); renderBadgeRows();
  $("st-badges").querySelector(".faq-row:last-child input").focus();
});

/* Page sections: show/hide, title, short text, order */
let secRows = [];
function renderSections() {
  $("st-sections").innerHTML = secRows.map((s, i) => `
    <div class="faq-row sec-row${s.show === false ? " off" : ""}" data-i="${i}">
      <div class="sec-top">
        <strong>${esc(s.name)}</strong>
        <label class="check"><input type="checkbox" data-f="show" ${s.show !== false ? "checked" : ""} ${s.id === "shop" ? "disabled" : ""}> Show</label>
        <button type="button" class="mini" data-act="up" aria-label="Move ${esc(s.name)} up" ${i === 0 ? "disabled" : ""}>↑</button>
        <button type="button" class="mini" data-act="down" aria-label="Move ${esc(s.name)} down" ${i === secRows.length - 1 ? "disabled" : ""}>↓</button>
      </div>
      <input data-f="title" maxlength="60" value="${esc(s.title)}" placeholder="Title" aria-label="${esc(s.name)} title">
      <input data-f="text" maxlength="160" value="${esc(s.text)}" placeholder="Short text under the title (optional)" aria-label="${esc(s.name)} short text">
    </div>`).join("");
}
$("st-sections").addEventListener("input", e => {
  const row = e.target.closest(".sec-row"); if (!row) return;
  const s = secRows[+row.dataset.i];
  if (e.target.dataset.f === "show") { s.show = e.target.checked; row.classList.toggle("off", !s.show); }
  else s[e.target.dataset.f] = e.target.value;
});
$("st-sections").addEventListener("click", e => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const i = +b.closest(".sec-row").dataset.i, j = b.dataset.act === "up" ? i - 1 : i + 1;
  [secRows[i], secRows[j]] = [secRows[j], secRows[i]];
  renderSections();
});
let faqRows = [];
function renderFaq() {
  $("st-faq").innerHTML = faqRows.map((f, i) => `
    <div class="faq-row" data-i="${i}">
      <input class="fq" maxlength="120" value="${esc(f.q)}" placeholder="Question" aria-label="Question ${i + 1}">
      <textarea class="fa" rows="2" maxlength="400" placeholder="Answer" aria-label="Answer ${i + 1}">${esc(f.a)}</textarea>
      <button type="button" class="link danger" data-del>Remove question</button>
    </div>`).join("") || `<p class="muted">No questions. The FAQ is hidden on the shop.</p>`;
}
$("st-faq").addEventListener("input", e => {
  const row = e.target.closest(".faq-row"); if (!row) return;
  faqRows[+row.dataset.i][e.target.classList.contains("fq") ? "q" : "a"] = e.target.value;
});
$("st-faq").addEventListener("click", e => {
  if (!e.target.matches("[data-del]")) return;
  faqRows.splice(+e.target.closest(".faq-row").dataset.i, 1);
  renderFaq();
});
$("st-add-faq").addEventListener("click", () => {
  faqRows.push({ q: "", a: "" }); renderFaq();
  $("st-faq").querySelector(".faq-row:last-child .fq").focus();
});
dropZone($("st-drop"), ([file]) => { heroFile = file; heroRemoved = false; showHero(URL.createObjectURL(file)); });
$("st-remove").addEventListener("click", () => { heroFile = null; heroRemoved = true; showHero(""); toast("Banner removed. Tap Save to keep the change."); });
$("st-form").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("st-save");
  busy(btn, true);
  let uploaded = null;
  try {
    const next = { ...store };
    ST_FIELDS.forEach(k => (next[k] = $("st-" + k).value.trim()));
    next.socials = Object.fromEntries([...document.querySelectorAll("[data-soc]")].map(el => [el.dataset.soc, el.value.trim()]));
    const bad = Object.entries(next.socials).find(([, url]) => url && !/^https:\/\//i.test(url));
    if (bad) throw new Error(`the ${bad[0]} link should start with https://`);
    if (next.hero_link && !/^(https:\/\/|#)/i.test(next.hero_link)) throw new Error("the banner link should start with https://");
    next.faq = faqRows.map(f => ({ q: f.q.trim(), a: f.a.trim() })).filter(f => f.q && f.a);
    next.badges = badgeRows.map(b => ({ title: b.title.trim(), text: b.text.trim() })).filter(b => b.title);
    next.sections = secRows.map(s => ({ id: s.id, show: s.id === "shop" || s.show !== false, title: s.title.trim(), text: s.text.trim() }));
    delete next.followers;   // old setting, now part of the stickers
    if (heroFile) { btn.textContent = "Uploading photo…"; uploaded = await upload(heroFile, "site"); next.hero_photo = uploaded; }
    else if (heroRemoved) next.hero_photo = "";
    const { data: saved, error } = await sb.from("site_settings").update({ data: next, updated_at: new Date().toISOString() }).eq("id", 1).select("id");
    if (error) throw error;
    if (!saved?.length) throw new Error("you may be logged out. Log in again and retry.");
    if (store.hero_photo !== next.hero_photo) removePhoto(store.hero_photo);
    toast("Saved ✓ The shop shows it now.");
    loadStore();
  } catch (err) {
    if (uploaded) removePhoto(uploaded);
    toast("Not saved: " + (err.message || err), true);
  } finally { busy(btn, false); }
});
}
