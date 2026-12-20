/* =====================================================================
   COURTSIDE KICKS — SETTINGS
   This is the only file you normally edit. The design lives in
   css/styles.css and the page logic in js/app.js.

   To replace a sample photo: put the real photo in the same folder
   (e.g. assets/proof/dti.jpg) and change the path below.
   An empty list hides its section and its menu link.
===================================================================== */

// ---------- 1. Store info ----------
const CONFIG = {
  store: "Courtside Kicks",
  tagline: "Good vibes only · No fakes · You're safe here",
  logo: "assets/logo.jpg",                   // the store logo (from the Facebook page)
  pageId: "61581673587414",                  // Facebook page ID, used for Messenger links
  fbUrl: "https://www.facebook.com/profile.php?id=61581673587414",
  phone: "+639154523418",
  phoneShown: "0915 452 3418",
  where: "Cabiao, Nueva Ecija",
  payment: "GCash or cash on delivery (COD). Ask us for other options.",          // ← confirm with tito
  shipping: "Nationwide via J&T or LBC. Meet-ups around Cabiao. Ask for the rate.", // ← confirm with tito
  // Supabase = where the admin page saves shoes and photos (admin.html).
  // The publishable key is safe to show: security rules block strangers from changing anything.
  supabaseUrl: "https://wennujgdpwvlxjjrxjox.supabase.co",
  supabaseKey: "sb_publishable_RLJXxgvkbi_PHe7RiBvj3A__CJAQaSj",
  sheetCsvUrl: "",                           // old option: Google Sheet CSV link (used only if supabaseUrl is empty)
  allowSignup: true,                         // set to false after you and tito both have accounts (also switch off sign-ups in Supabase)
  isDraft: false,                            // true shows a "draft" banner and reminders for empty social links
  sampleNote: ""
};

// ---------- 1b. Social media accounts ----------
// Paste tito's real links. Empty links are hidden on the live site
// (in draft mode they show as grey "add link" reminders).
// icon: facebook, messenger, tiktok, instagram, youtube, shop
const SOCIALS = [
  { name: "Facebook",  icon: "facebook",  url: "https://www.facebook.com/profile.php?id=61581673587414" },
  { name: "Messenger", icon: "messenger", url: "https://m.me/61581673587414" },
  { name: "TikTok",    icon: "tiktok",    url: "" },   // ← ask tito
  { name: "Instagram", icon: "instagram", url: "" },   // ← ask tito
  { name: "YouTube",   icon: "youtube",   url: "" },   // ← ask tito
  { name: "Shopee",    icon: "shop",      url: "" }    // ← if he sells there too
];

// ---------- 2. Starting content ----------
// The owner changes all of this on the admin page (admin.html → Store info).
// These are only used until the first save there.
const BADGES = [
  { title: "100% authentic",       text: "No fakes, ever" },
  { title: "DTI & BIR registered", text: "A real, legal business" },
  { title: "Meta Verified",        text: "Our only FB account" },
  { title: "74K followers",        text: "and counting on Facebook" }
];

// Page sections, in order. The owner can hide, rename and move them on the admin page.
// "shop" is always shown.
const SECTIONS = [
  { id: "shop",      name: "Shoes",           show: true, title: "In stock now", text: "" },
  { id: "legit",     name: "Legit check",     show: true, title: "Registered, verified, and here to stay", text: "Courtside Kicks is a real business with papers to show. Tap any photo to see it bigger." },
  { id: "customers", name: "Customer photos", show: true, title: "Happy customers", text: "From buyers all over the Philippines" },
  { id: "how",       name: "How to order",    show: true, title: "How to order", text: "" },
  { id: "faq",       name: "FAQ",             show: true, title: "Questions", text: "" }
];

// ---------- 3. Backup lists (used only if the database can't be reached, or with no database) ----------
// Shoes, legit-check photos and customer photos are added on the admin page, so these start empty.
const PRODUCTS = [];
const PROOF = [];
const CUSTOMERS = [];

// ---------- 6. Questions (FAQ) ----------
const FAQ = [
  { q: "Are all the shoes original?", a: "Yes. Every pair is authentic and checked before it ships. No fakes here." },
  { q: "How do I know my size?",      a: "Sizes are in US. Message us your usual size and the brand you wear, and we'll help you pick." },
  { q: "Can I pay cash on delivery?",                a: "Yes, COD is available. GCash is also accepted." },
  { q: "How long is shipping?",       a: "Usually 2–5 days in Luzon and 5–8 days for Visayas and Mindanao, depending on the courier." },
  { q: "Can I reserve a pair?", a: "Message us on Messenger. We can hold a pair for a short time with a down payment." }
];
