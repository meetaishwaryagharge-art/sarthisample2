/* =====================================================================
   Suketu Sarthi — shared site script
   • mobile menu + active nav link (works on every page)
   • popup consultation form (phone / ONLINE VIDEO CALL / office visit)
   • saves every request to Firebase Firestore  →  dashboard.html
   ===================================================================== */
(function () {
const { COLLECTION, WHATSAPP_NUMBER, isConfigured } = window.SS_CONFIG;
const { getDb, firestoreModule } = window.SSFirebase;

/* ---------- constants ---------- */
const SERVICES = [
  "General Advice", "Life Insurance", "Health Insurance", "Mutual Funds",
  "Retirement Planning", "Vehicle Insurance", "Property Insurance"
];
const PHONE_TIMES = ["Morning (9am – 12pm)", "Afternoon (12pm – 4pm)", "Evening (4pm – 7pm)", "Anytime works for me"];
const PLATFORMS = ["Google Meet", "Zoom", "WhatsApp Video Call"];
const MODES = {
  phone:  { label: "Phone Call",        icon: "📞", sub: "We call you" },
  video:  { label: "Online Video Call", icon: "🎥", sub: "Meet / Zoom / WhatsApp" },
  office: { label: "Visit Our Office",  icon: "🏢", sub: "Thane (West)" }
};

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* =====================================================================
   1. Navigation helpers
   ===================================================================== */
window.toggleMenu = function () {
  const nav = document.getElementById("mobileNav");
  if (nav) nav.classList.toggle("open");
};

function initNav() {
  // close mobile menu when a link/button inside is used
  $$("#mobileNav a, #mobileNav button").forEach(el =>
    el.addEventListener("click", () => $("#mobileNav")?.classList.remove("open")));

  // highlight the correct page (every page used to mark "Home" as active)
  const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  $$(".nav-links a[href]").forEach(a => {
    const target = a.getAttribute("href").split("#")[0].toLowerCase();
    if (!target || a.classList.contains("nav-cta")) return;
    a.classList.toggle("active", target === here);
  });
}

/* =====================================================================
   2. Date / slot helpers
   ===================================================================== */
const pad = n => String(n).padStart(2, "0");
const toISODate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtTime = (h, m) => `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;

/* Office hours: Mon–Fri 9:30–7:00, Sat 10:00–5:00, Sun by appointment */
function slotsFor(iso) {
  if (!iso) return [];
  const d = new Date(iso + "T00:00:00");
  const dow = d.getDay();                       // 0 = Sun
  const first = 10;                             // first slot 10:00
  const last  = dow === 6 ? 16.5 : 18.5;        // last slot start
  const out = [];
  for (let t = first; t <= last; t += 0.5) {
    const h = Math.floor(t), m = (t % 1) * 60;
    // hide slots that have already passed today
    if (iso === toISODate(new Date())) {
      const now = new Date();
      if (h * 60 + m <= now.getHours() * 60 + now.getMinutes() + 60) continue;
    }
    out.push(fmtTime(h, m));
  }
  return out;
}
const prettyDate = iso => iso
  ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
  : "";

/* =====================================================================
   3. Consultation form
   ===================================================================== */
let uid = 0;

function formHTML(id) {
  const today = new Date();
  const max = new Date(); max.setDate(max.getDate() + 60);
  return `
  <form class="ss-form" novalidate autocomplete="on">
    <div class="ss-alert" role="alert"></div>

    <span class="ss-label">How would you like to consult?</span>
    <div class="ss-modes">
      ${Object.entries(MODES).map(([k, m]) => `
        <label class="ss-mode">
          <input type="radio" name="mode-${id}" value="${k}" ${k === "phone" ? "checked" : ""}>
          <span class="ss-mode-card"><span class="ico">${m.icon}</span>${m.label}<small>${m.sub}</small></span>
        </label>`).join("")}
    </div>

    <div class="ss-field">
      <label>I'm interested in</label>
      <select name="service">${SERVICES.map(s => `<option>${s}</option>`).join("")}</select>
    </div>

    <div class="ss-row">
      <div class="ss-field">
        <label>Full Name <span class="req">*</span></label>
        <input type="text" name="name" placeholder="Your full name" maxlength="120" autocomplete="name">
        <div class="ss-err">Please enter your name.</div>
      </div>
      <div class="ss-field">
        <label>Phone / WhatsApp <span class="req">*</span></label>
        <input type="tel" name="phone" placeholder="+91 9X XXXX XXXX" maxlength="20" autocomplete="tel">
        <div class="ss-err">Enter a valid 10-digit Indian mobile number.</div>
      </div>
    </div>

    <div class="ss-field">
      <label>Email Address <span class="req" data-email-req hidden>*</span></label>
      <input type="email" name="email" placeholder="you@example.com" maxlength="120" autocomplete="email">
      <div class="ss-err">Please enter a valid email address.</div>
    </div>

    <!-- Video call extras -->
    <div class="ss-video-box" data-for="video" hidden>
      <div class="ss-video-title">🎥 Online Video Consultation</div>
      <div class="ss-note">Pick a platform and a time that suits you — we'll send the meeting link to your email / WhatsApp after confirming the slot.</div>
      <div class="ss-field">
        <label>Preferred Platform</label>
        <select name="platform">${PLATFORMS.map(p => `<option>${p}</option>`).join("")}</select>
      </div>
      <div class="ss-row">
        <div class="ss-field">
          <label>Preferred Date <span class="req">*</span></label>
          <input type="date" name="date" min="${toISODate(today)}" max="${toISODate(max)}">
          <div class="ss-err">Please choose a date.</div>
        </div>
        <div class="ss-field">
          <label>Time Slot (IST) <span class="req">*</span></label>
          <select name="slot"><option value="">Select a date first</option></select>
          <div class="ss-err">Please choose a time slot.</div>
        </div>
      </div>
    </div>

    <!-- Phone / office extra -->
    <div class="ss-field" data-for="phone office">
      <label data-time-label>Preferred Time to Call</label>
      <select name="time">
        <option value="">Select a preferred time</option>
        ${PHONE_TIMES.map(t => `<option>${t}</option>`).join("")}
      </select>
    </div>

    <div class="ss-field">
      <label>Your Message (optional)</label>
      <textarea name="message" maxlength="2000" placeholder="Tell us a little about your situation — existing cover, goals, or any questions…"></textarea>
    </div>

    <input class="ss-trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">

    <div class="ss-privacy"><span>🔒</span><span>Your information is completely confidential and will never be shared with any third party without your explicit consent.</span></div>
    <button type="submit" class="ss-submit"><span class="lbl">📋 Submit My Request</span></button>
    <div class="ss-promise">We respond within <strong>4 business hours</strong> · No sales pressure, ever</div>
  </form>`;
}

function setupForm(root, opts = {}) {
  const form = $("form.ss-form", root);
  const get = n => form.elements[n];
  const mode = () => form.querySelector('input[type=radio]:checked').value;

  function syncMode() {
    const m = mode();
    $$("[data-for]", form).forEach(el => { el.hidden = !el.dataset.for.split(" ").includes(m); });
    $("[data-email-req]", form).hidden = m !== "video";
    const lbl = $("[data-time-label]", form);
    if (lbl) lbl.textContent = m === "office" ? "Preferred Time to Visit" : "Preferred Time to Call";
    $(".ss-submit .lbl", form).textContent = m === "video" ? "🎥 Request Video Consultation" : "📋 Submit My Request";
  }
  function syncSlots() {
    const sel = get("slot"), prev = sel.value;
    const slots = slotsFor(get("date").value);
    sel.innerHTML = get("date").value
      ? (slots.length ? `<option value="">Select a time slot</option>` + slots.map(s => `<option>${s}</option>`).join("")
                      : `<option value="">No slots left — choose another date</option>`)
      : `<option value="">Select a date first</option>`;
    if (slots.includes(prev)) sel.value = prev;
  }
  form.addEventListener("change", e => {
    if (e.target.type === "radio") syncMode();
    if (e.target.name === "date") syncSlots();
  });
  form.addEventListener("input", e => e.target.closest(".ss-field")?.classList.remove("invalid"));

  if (opts.service && SERVICES.includes(opts.service)) get("service").value = opts.service;
  if (opts.mode && MODES[opts.mode]) form.querySelector(`input[type=radio][value="${opts.mode}"]`).checked = true;
  syncMode();

  form.addEventListener("submit", e => { e.preventDefault(); submit(form, root, opts); });
}

function flag(form, name, bad) {
  const f = form.elements[name]?.closest(".ss-field");
  if (f) f.classList.toggle("invalid", bad);
  return bad;
}

function collect(form) {
  const v = n => (form.elements[n]?.value || "").trim();
  const mode = form.querySelector("input[type=radio]:checked").value;
  return {
    name: v("name"),
    phone: v("phone"),
    email: v("email"),
    service: v("service") || "General Advice",
    mode,
    videoPlatform: mode === "video" ? v("platform") : "",
    preferredDate: mode === "video" ? v("date") : "",
    preferredTime: mode === "video" ? v("slot") : v("time"),
    message: v("message"),
    source: (location.pathname.split("/").pop() || "index.html")
  };
}

function validate(form, d) {
  let bad = false;
  bad = flag(form, "name", d.name.length < 2) || bad;
  const digits = d.phone.replace(/[\s\-()]/g, "");
  bad = flag(form, "phone", !/^(\+?91|0)?[6-9]\d{9}$/.test(digits)) || bad;
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email);
  bad = flag(form, "email", d.mode === "video" ? !emailOk : (d.email !== "" && !emailOk)) || bad;
  if (d.mode === "video") {
    bad = flag(form, "date", !d.preferredDate) || bad;
    bad = flag(form, "slot", !d.preferredTime) || bad;
  }
  return !bad;
}

function waLink(d) {
  const lines = [
    `Hello Suketu Sarthi, I'd like to book a consultation.`,
    `Name: ${d.name}`, `Phone: ${d.phone}`,
    `Interested in: ${d.service}`,
    `Mode: ${MODES[d.mode].label}`
  ];
  if (d.mode === "video") lines.push(`Platform: ${d.videoPlatform}`, `Date/Time: ${prettyDate(d.preferredDate)}, ${d.preferredTime}`);
  else if (d.preferredTime) lines.push(`Preferred time: ${d.preferredTime}`);
  if (d.message) lines.push(`Message: ${d.message}`);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

async function submit(form, root, opts) {
  const alertBox = $(".ss-alert", form);
  alertBox.classList.remove("show");
  const d = collect(form);

  // honeypot — bots fill hidden fields; pretend success
  if (form.elements.website.value) return showSuccess(root, d, "SPAM", opts);
  if (!validate(form, d)) {
    form.querySelector(".invalid input, .invalid select")?.focus();
    return;
  }

  const btn = $(".ss-submit", form);
  const label = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="ss-spin"></span> Sending…`;

  try {
    const db = await getDb();
    const fs = await firestoreModule();
    const ref = await fs.addDoc(fs.collection(db, COLLECTION), {
      ...d,
      status: "new",
      notes: "",
      createdAt: fs.serverTimestamp(),
      createdAtISO: new Date().toISOString()
    });
    showSuccess(root, d, ref.id, opts);
  } catch (err) {
    console.error("[Suketu Sarthi] could not save enquiry:", err);
    btn.disabled = false;
    btn.innerHTML = label;
    alertBox.innerHTML = `We couldn't save your request right now. Please try again, or
      <a href="${waLink(d)}" target="_blank" rel="noopener">send it to us on WhatsApp</a> — it's pre-filled for you.`;
    alertBox.classList.add("show");
    alertBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

function showSuccess(root, d, id, opts) {
  const isVideo = d.mode === "video";
  const rows = [
    ["Name", d.name], ["Service", d.service], ["Consultation", MODES[d.mode].label]
  ];
  if (isVideo) rows.push(["Platform", d.videoPlatform], ["When", `${prettyDate(d.preferredDate)} · ${d.preferredTime}`]);
  else if (d.preferredTime) rows.push(["Preferred time", d.preferredTime]);
  const ref = id && id !== "SPAM" ? `<p style="font-size:12px;color:#7B6EC4">Reference: <strong>${esc(id.slice(0, 8).toUpperCase())}</strong></p>` : "";

  root.innerHTML = `
    <div class="ss-success">
      <div class="tick">✓</div>
      <h3>${isVideo ? "Video Consultation Requested!" : "Request Received!"}</h3>
      <p>${isVideo
        ? "Thank you! We'll confirm your slot and send the meeting link to your email / WhatsApp shortly."
        : "Thank you! We've received your message and will contact you within 4 business hours."}</p>
      <div class="ss-summary">${rows.map(([k, v]) => `<div><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join("")}</div>
      ${ref}
      <div class="ss-actions">
        <a class="ss-btn wa" href="${waLink(d)}" target="_blank" rel="noopener">💬 Chat on WhatsApp</a>
        <button type="button" class="ss-btn ghost" data-ss-again>Book another</button>
        ${opts.modal ? `<button type="button" class="ss-btn ghost" data-ss-close>Close</button>` : ""}
      </div>
    </div>`;
  $("[data-ss-close]", root)?.addEventListener("click", closeModal);
  $("[data-ss-again]", root)?.addEventListener("click", () => mount(root, { ...opts }));
}

function mount(root, opts) {
  root.innerHTML = formHTML(++uid);
  setupForm(root, opts);
}

/* =====================================================================
   4. Modal
   ===================================================================== */
let overlay, bodyEl, lastFocus;

function buildModal() {
  overlay = document.createElement("div");
  overlay.className = "ss-overlay";
  overlay.innerHTML = `
    <div class="ss-dialog" role="dialog" aria-modal="true" aria-labelledby="ssTitle">
      <div class="ss-head">
        <button class="ss-close" aria-label="Close" type="button">×</button>
        <div class="ss-eyebrow">Free Consultation</div>
        <h2 id="ssTitle">Book a Financial Review</h2>
        <p>A free 30-minute, no-obligation session — by phone, <strong>online video call</strong>, or in person at our Thane office.</p>
      </div>
      <div class="ss-body"></div>
    </div>`;
  document.body.appendChild(overlay);
  bodyEl = $(".ss-body", overlay);
  $(".ss-close", overlay).addEventListener("click", closeModal);
  overlay.addEventListener("mousedown", e => { if (e.target === overlay) closeModal(); });
}

function openModal(opts = {}) {
  if (!overlay) buildModal();
  lastFocus = document.activeElement;
  mount(bodyEl, { ...opts, modal: true });
  overlay.classList.add("open");
  document.body.classList.add("ss-lock");
  overlay.scrollTop = 0;
  setTimeout(() => bodyEl.querySelector("input[name=name]")?.focus(), 60);
}

function closeModal() {
  if (!overlay) return;
  overlay.classList.remove("open");
  document.body.classList.remove("ss-lock");
  lastFocus?.focus?.();
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && overlay?.classList.contains("open")) closeModal();
});

/* any element with data-popup opens the form (value = service, data-mode = mode) */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-popup]");
  if (!t) return;
  e.preventDefault();
  openModal({ service: t.dataset.popup || "", mode: t.dataset.mode || "" });
});

window.SuketuSarthi = { openConsultation: openModal, closeConsultation: closeModal };

/* =====================================================================
   5. Boot
   ===================================================================== */
function boot() {
  initNav();
  const inline = document.getElementById("consult-inline");
  if (inline) {
    const p = new URLSearchParams(location.search);
    mount(inline, { service: p.get("service") || "", mode: p.get("mode") || "" });
  }
  if (location.hash === "#book") openModal({});
  if (!isConfigured()) console.info("[Suketu Sarthi] Firebase is not configured yet — edit assets/firebase-config.js");
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
