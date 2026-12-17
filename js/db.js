//CONFIGURACIÓN DE CREDENCIALES 
const IMGBB_API_KEY = "69b07bd41218b11ee0b1133cda11e543";
const SUPABASE_URL = "https://supabase.co";
const SUPABASE_KEY = "sb_publishable_awGqPTLb7tuRvcV7oyH6oA_-IT_OWZK";
const SUPABASE_BUCKET = "respaldos-sgg";

let SQL = null;
let db = null;

// -----------------------------------
window.obtenerDB = () => db;

// 1. Inicializar sql.js 
async function inicializarBaseDeDatos() {
  if (db) return db;

  SQL = await initSqlJs({
    locateFile: (file) => `https://cloudflare.com{file}`
  });

  const binarioOPFS = await leerArchivoOPFS("sgg.sqlite");

  if (binarioOPFS && binarioOPFS.byteLength > 0) {
    db = new SQL.Database(new Uint8Array(binarioOPFS));
  } else {
    db = new SQL.Database();
    crearEsquemaTablas();
    await guardarEnOPFS();
  }

  crearEsquemaTablas();
  insertarUsuariosIniciales();
  await guardarEnOPFS();

  return db;
}

function crearEsquemaTablas() {
  db.run(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      fecha_nacimiento TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS movimientos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email_usuario TEXT NOT NULL,
      tipo_movimiento TEXT NOT NULL CHECK (tipo_movimiento IN ('ingreso', 'egreso')),
      monto REAL NOT NULL CHECK (monto > 0),
      fecha TEXT NOT NULL,
      categoria TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      url_comprobante TEXT,
      activo INTEGER DEFAULT 1
    );
  `);
}

function insertarUsuariosIniciales() {
  const res = db.exec("SELECT COUNT(*) FROM usuarios");
  const total = res[0]?.values[0][0] || 0;
  if (total === 0) {
    db.run(
      "INSERT INTO usuarios (nombre, apellido, fecha_nacimiento, email, password) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)",
      ["Admin", "Sistema", "2000-01-01", "admin@sgg.com", "Admin123!", "Lucas", "Estudiante", "2008-05-10", "estudiante@sgg.com", "Gastos2026!"]
    );
  }
}

async function leerArchivoOPFS(nombreArchivo) {
  try {
    const root = await navigator.storage.getDirectory();
    const fileHandle = await root.getFileHandle(nombreArchivo);
    const file = await fileHandle.getFile();
    return await file.arrayBuffer();
  } catch (e) {
    return null;
  }
}

async function guardarEnOPFS() {
  if (!db) return;
  const data = db.export();
  const root = await navigator.storage.getDirectory();
  const fileHandle = await root.getFileHandle("sgg.sqlite", { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(data);
  await writable.close();
}

async function subirRespaldoSupabase(emailUsuario) {
  if (!db || !SUPABASE_KEY || SUPABASE_KEY.includes("PEGA_AQUI")) return;
  try {
    const data = db.export();
    const blob = new Blob([data], { type: "application/x-sqlite3" });
    const nombreRemoto = `${emailUsuario.replace(/[^a-zA-Z0-9]/g, "_")}.sqlite`;

    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${nombreRemoto}`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/x-sqlite3",
        "x-upsert": "true"
      },
      body: blob
    });
    return res.ok;
  } catch (err) {
    console.warn("Respaldo en nube pendiente (modo offline):", err);
    return false;
  }
}

async function descargarRespaldoSupabase(emailUsuario) {
  if (!SUPABASE_KEY || SUPABASE_KEY.includes("PEGA_AQUI")) return false;
  try {
    const nombreRemoto = `${emailUsuario.replace(/[^a-zA-Z0-9]/g, "_")}.sqlite`;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${nombreRemoto}?t=${Date.now()}`);
    if (!res.ok) return false;

    const buffer = await res.arrayBuffer();
    if (buffer && buffer.byteLength > 0) {
      db = new SQL.Database(new Uint8Array(buffer));
      await guardarEnOPFS();
      return true;
    }
    return false;
  } catch (err) {
    console.warn("Sin respaldo remoto previo o sin conexión:", err);
    return false;
  }
}

async function subirComprobanteImgBB(archivoImagen) {
  if (!archivoImagen) return { url: null, error: null };
  if (!IMGBB_API_KEY || IMGBB_API_KEY.includes("PEGA_AQUI")) {
    return { url: null, error: "API Key de ImgBB no configurada; se guardará sin comprobante." };
  }

  try {
    const formData = new FormData();
    formData.append("image", archivoImagen);

    const respuesta = await fetch(`https://imgbb.com{IMGBB_API_KEY}`, {
      method: "POST",
      body: formData
    });

    const json = await respuesta.json();
    if (!respuesta.ok || !json.success) {
      throw new Error(json.error?.message || "Error al subir imagen a ImgBB");
    }

    return { url: json.data.url, error: null };
  } catch (error) {
    console.error("Falla en API ImgBB:", error);
    return { url: null, error: "No se pudo subir el comprobante (falla de red/API). El movimiento se guardará con comprobante en NULL." };
  }
}
