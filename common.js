// Capa de datos compartida por index.html (calendario) y admin.html (panel).
// Con Supabase configurado en config.js usa la base de datos real;
// si no, funciona en modo demo guardando todo en este navegador.
(function () {
  const C = window.ADVIENTO_CONFIG || {};
  const DEMO = !C.SUPABASE_URL || !C.SUPABASE_PUBLISHABLE_KEY;
  const BUCKET = C.BUCKET || "adviento";
  const SB_SRC = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js";
  const DEMO_KEY = "adviento-demo-v1";
  const DAY_MS = 86400000;

  // ---------- Hora (corregida con la hora del servidor) ----------
  let serverOffset = 0;
  const now = () => Date.now() + serverOffset;
  function setServerNow(iso) {
    const t = Date.parse(iso);
    if (!isNaN(t)) serverOffset = t - Date.now();
  }
  function tzOffsetMinutes() {
    const m = /^([+-])(\d{2}):(\d{2})$/.exec(C.TZ_OFFSET || "-05:00");
    if (!m) return -300;
    const v = +m[2] * 60 + +m[3];
    return m[1] === "-" ? -v : v;
  }
  // ISO → "AAAA-MM-DDTHH:MM" en la zona del calendario (para <input type="datetime-local">)
  function toLocalInput(iso) {
    const t = Date.parse(iso);
    if (isNaN(t)) return "";
    return new Date(t + tzOffsetMinutes() * 60000).toISOString().slice(0, 16);
  }
  function fromLocalInput(v) {
    if (!v) return null;
    const t = Date.parse(v + ":00" + (C.TZ_OFFSET || "-05:00"));
    return isNaN(t) ? null : new Date(t).toISOString();
  }
  function defaultUnlock(day) {
    const y = C.YEAR || new Date().getFullYear();
    return fromLocalInput(`${y}-12-${String(day).padStart(2, "0")}T00:00`);
  }
  function makeFmt(opts) {
    try { return new Intl.DateTimeFormat("es-CO", { timeZone: C.TIMEZONE || "America/Bogota", ...opts }); }
    catch (e) { return new Intl.DateTimeFormat("es-CO", opts); }
  }
  const fDate = makeFmt({ day: "numeric", month: "long" });
  const fDateTime = makeFmt({ day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const formatDate = (iso) => fDate.format(new Date(iso));
  const formatDateTime = (iso) => fDateTime.format(new Date(iso));
  function formatCountdown(ms) {
    if (ms <= 0) return "unos segundos";
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (d > 0) return `${d} ${d === 1 ? "día" : "días"} y ${h} h`;
    if (h > 0) return `${h} h ${m} min`;
    if (m > 0) return `${m} min ${sec} s`;
    return `${sec} s`;
  }

  // ---------- Utilidades ----------
  const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeLink = (u) => (/^https:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "");
  const isVideo = (src) => /^data:video\//.test(src || "") || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src || "");
  function uuid() {
    if (window.crypto?.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  // ---------- Imágenes de ejemplo (modo demo) ----------
  const DEMO_HUES = [
    ["#2b1440", "#a3304a"], ["#10352f", "#3f8f6c"], ["#1b2550", "#5d74c4"], ["#4a220e", "#d0893a"],
    ["#3c1036", "#c55a8c"], ["#0e2f3d", "#3c9fa6"], ["#33140f", "#b8473a"], ["#1f1f45", "#8a6fd1"]
  ];
  const artCache = {};
  function demoArt(n) {
    if (artCache[n]) return artCache[n];
    const [a, b] = DEMO_HUES[(n - 1) % DEMO_HUES.length];
    let seed = n * 7919 + 13;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let dots = "";
    for (let i = 0; i < 26; i++) {
      const r = 24 + rnd() * 120, x = rnd() * 1080, y = rnd() * 1000;
      dots += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="${rnd() > 0.35 ? "#ffd977" : "#ffffff"}" opacity="${(0.08 + rnd() * 0.3).toFixed(2)}"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><filter id="f"><feGaussianBlur stdDeviation="10"/></filter></defs><rect width="1080" height="1350" fill="url(#g)"/><g filter="url(#f)">${dots}</g><path d="M0 1130 Q270 1040 540 1100 T1080 1080 V1350 H0Z" fill="#f7f1ea" opacity=".92"/><g transform="translate(540 760)"><rect x="-36" y="-250" width="72" height="56" rx="10" fill="#e9c46a"/><circle r="210" fill="#ffffff" opacity=".16"/><circle r="190" fill="none" stroke="#ffffff" stroke-width="6" opacity=".6"/></g><text x="540" y="1250" text-anchor="middle" font-family="Arial,sans-serif" font-size="44" fill="#6e1220">Foto de ejemplo ${n}</text></svg>`;
    return (artCache[n] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  }

  function mediaUrl(src) {
    if (!src) return "";
    if (/^(data:|blob:)/.test(src)) return src;
    if (src.startsWith("demo:")) return demoArt(+src.slice(5) || 1);
    return `${C.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${encodeURIComponent(BUCKET)}/${src.split("/").map(encodeURIComponent).join("/")}`;
  }

  // ---------- Modo demo ----------
  const DEMO_CONTENT = {
    1: { title: "Empieza la cuenta", message: "Veinticinco ventanas, veinticinco cosas pequeñas.\nEsta es la primera. Mañana se enciende otra luz.", images: ["demo:1"] },
    2: { title: "Una canción para hoy", message: "Ponla mientras te preparas el café de la mañana.", images: ["demo:2"], link_url: "https://open.spotify.com/", link_label: "Escuchar la canción" },
    3: { title: "Un recuerdo", message: "¿Te acuerdas de este día? Desliza para ver la otra foto.", images: ["demo:3", "demo:4"] },
    4: { title: "Vale por un chocolate caliente", message: "Canjeable cualquier tarde fría de diciembre.\nNo tiene fecha de vencimiento.", images: ["demo:5"] },
    5: { title: "Tres fotos, una tarde", message: "Desliza para ver las tres.", images: ["demo:6", "demo:7", "demo:8"] },
    6: { title: "Hoy toca película", message: "Tú eliges la película, yo llevo las crispetas.", images: ["demo:2"] }
  };
  function demoBase() {
    const today = toLocalInput(new Date(now()).toISOString()).slice(0, 10);
    return Date.parse(fromLocalInput(today + "T00:00")) - 5 * DAY_MS; // el día 6 abre hoy
  }
  function demoDays() {
    const saved = store.get(DEMO_KEY, {});
    const base = demoBase();
    const out = [];
    for (let d = 1; d <= 25; d++) {
      const def = DEMO_CONTENT[d] || {};
      const row = {
        day: d,
        unlock_at: new Date(base + (d - 1) * DAY_MS).toISOString(),
        title: def.title || "", message: def.message || "", images: def.images || [],
        link_url: def.link_url || "", link_label: def.link_label || ""
      };
      out.push({ ...row, ...(saved[d] || {}) });
    }
    return out;
  }
  function demoSave(day, fields) {
    const saved = store.get(DEMO_KEY, {});
    saved[day] = { ...(saved[day] || {}), ...fields };
    if (!store.set(DEMO_KEY, saved)) throw new Error("El navegador no tiene espacio para guardar esto en la demo. Prueba con una foto más pequeña.");
    return demoDays().find((r) => r.day === day);
  }

  // ---------- Supabase ----------
  let clientPromise = null;
  function getClient() {
    if (DEMO) return Promise.resolve(null);
    if (!clientPromise) {
      clientPromise = new Promise((resolve, reject) => {
        const make = () => window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_PUBLISHABLE_KEY, {
          auth: { persistSession: true, storageKey: "adviento-auth" }
        });
        if (window.supabase?.createClient) return resolve(make());
        const s = document.createElement("script");
        s.src = SB_SRC;
        s.onload = () => (window.supabase?.createClient ? resolve(make()) : reject(new Error("No se pudo iniciar Supabase.")));
        s.onerror = () => { clientPromise = null; reject(new Error("No se pudo cargar Supabase. Revisa tu conexión.")); };
        document.head.appendChild(s);
      });
    }
    return clientPromise;
  }
  const norm = (r) => ({
    day: +r.day, unlock_at: r.unlock_at, is_open: r.is_open,
    title: r.title || "", message: r.message || "", images: Array.isArray(r.images) ? r.images : [],
    link_url: r.link_url || "", link_label: r.link_label || ""
  });

  // Calendario público: el servidor solo entrega el contenido de los días ya abiertos.
  async function fetchCalendar() {
    if (DEMO) {
      const t = now();
      return demoDays().map((r) => {
        const open = Date.parse(r.unlock_at) <= t;
        return open ? { ...r, is_open: true } : { day: r.day, unlock_at: r.unlock_at, is_open: false, title: "", message: "", images: [], link_url: "", link_label: "" };
      });
    }
    const sb = await getClient();
    const { data, error } = await sb.rpc("get_advent_calendar");
    if (error) throw new Error(error.message || "No se pudo cargar el calendario.");
    if (data && data[0]) setServerNow(data[0].server_now);
    return (data || []).map(norm).sort((a, b) => a.day - b.day);
  }

  // ---------- Panel de admin ----------
  async function getSession() {
    if (DEMO) return { demo: true };
    const sb = await getClient();
    const { data } = await sb.auth.getSession();
    return data.session;
  }
  async function signIn(email, password) {
    const sb = await getClient();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(/invalid/i.test(error.message) ? "Correo o contraseña incorrectos." : error.message);
  }
  async function signOut() {
    if (DEMO) return;
    const sb = await getClient();
    await sb.auth.signOut();
  }
  async function isAdmin() {
    if (DEMO) return true;
    const sb = await getClient();
    const { data, error } = await sb.rpc("is_advent_admin");
    if (error) throw new Error(error.message);
    return !!data;
  }
  async function fetchAllDays() {
    if (DEMO) return demoDays();
    const sb = await getClient();
    const { data, error } = await sb.from("advent_days").select("*").order("day");
    if (error) throw new Error(error.message);
    return data.map(norm);
  }
  async function saveDay(day, fields) {
    if (DEMO) return demoSave(day, fields);
    const sb = await getClient();
    const { data, error } = await sb.from("advent_days").update({ ...fields, updated_at: new Date().toISOString() }).eq("day", day).select().single();
    if (error) throw new Error(error.message);
    return norm(data);
  }

  // Reduce las fotos antes de subirlas para que carguen rápido en el celular.
  function decodeImage(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => decodeWithImg(file));
    }
    return decodeWithImg(file);
  }
  function decodeWithImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`No se pudo leer "${file.name}". Si es HEIC, expórtala como JPG.`)); };
      img.src = url;
    });
  }
  async function prepareMedia(file, maxSide, quality) {
    const type = file.type || "";
    if (type.startsWith("video/")) {
      const ext = (/\.(mp4|webm|mov|m4v)$/i.exec(file.name) || [, type.includes("webm") ? "webm" : type.includes("quicktime") ? "mov" : "mp4"])[1].toLowerCase();
      return { blob: file, ext, type: type || "video/mp4" };
    }
    if (type === "image/gif") return { blob: file, ext: "gif", type };
    if (!type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) throw new Error(`"${file.name}" no es una foto ni un video.`);
    const src = await decodeImage(file);
    const w = src.width, h = src.height;
    const k = Math.min(1, maxSide / Math.max(w, h));
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(src, 0, 0, cv.width, cv.height);
    if (src.close) src.close();
    const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", quality));
    if (!blob) throw new Error(`No se pudo procesar "${file.name}".`);
    return { blob, ext: "jpg", type: "image/jpeg" };
  }
  const blobToDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

  async function uploadMedia(day, file) {
    if (DEMO) {
      if ((file.type || "").startsWith("video/") && file.size > 2.5e6) throw new Error("En la demo solo caben videos de menos de 2,5 MB. Con Supabase puedes subir hasta 50 MB.");
      const p = await prepareMedia(file, 900, 0.72);
      return blobToDataUrl(p.blob);
    }
    if (file.size > 50 * 1024 * 1024) throw new Error(`"${file.name}" pesa más de 50 MB.`);
    const p = await prepareMedia(file, 1800, 0.86);
    const path = `dia-${String(day).padStart(2, "0")}/${uuid()}.${p.ext}`;
    const sb = await getClient();
    const { error } = await sb.storage.from(BUCKET).upload(path, p.blob, { contentType: p.type, cacheControl: "31536000", upsert: false });
    if (error) throw new Error(error.message);
    return path;
  }
  async function deleteMedia(path) {
    if (DEMO || /^(data:|demo:|blob:)/.test(path)) return;
    const sb = await getClient();
    const { error } = await sb.storage.from(BUCKET).remove([path]);
    if (error) throw new Error(error.message);
  }

  window.Adviento = {
    C, DEMO, now, setServerNow, toLocalInput, fromLocalInput, defaultUnlock,
    formatDate, formatDateTime, formatCountdown, escapeHtml, safeLink, isVideo, mediaUrl, store,
    fetchCalendar, getSession, signIn, signOut, isAdmin, fetchAllDays, saveDay, uploadMedia, deleteMedia,
    resetDemo: () => { try { localStorage.removeItem(DEMO_KEY); } catch (e) {} }
  };
})();
