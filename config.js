// =====================================================================
//  CONFIGURACIÓN DEL CALENDARIO — este es el único archivo que editas
// =====================================================================
//  Mientras SUPABASE_URL esté vacío, la página funciona en "modo demo"
//  (contenido de ejemplo guardado solo en tu navegador).
//  Cuando pegues tus datos de Supabase, pasa a funcionar de verdad.
// =====================================================================

window.ADVIENTO_CONFIG = {
  // Supabase → botón "Connect" de tu proyecto → Project URL
  SUPABASE_URL: "https://nnrmckrfgbuxyylcqlwg.supabase.co",

  // Supabase → botón "Connect" o Settings → API Keys → Publishable key
  // (empieza por sb_publishable_; en proyectos viejos sirve la "anon" key).
  // Es pública por diseño: la protegen las reglas del SQL.
  // NUNCA pongas aquí la llave secreta (sb_secret_ o service_role).
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_4tif-2ygCFDKDer2LCHXrw_4TThbUq4",

  // Nombre del bucket de Storage (debe coincidir con el SQL)
  BUCKET: "adviento",

  // Textos de la portada
  TITLE: "Jhoismar's 🦈 Christmas Calendar 🎄✨ ",
  RECIPIENT: "Para ti, una ventana cada día llena de sorpresas que te generen una sonrisa :)",

  // Zona horaria en la que escribes las fechas de apertura
  TIMEZONE: "America/Bogota",
  TZ_OFFSET: "-05:00",
  YEAR: 2026
};
