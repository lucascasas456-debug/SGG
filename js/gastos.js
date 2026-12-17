const sesionRaw = sessionStorage.getItem("sgg_usuario_actual");
if (!sesionRaw) {
  window.location.href = "index.html";
}
const sesionActiva = JSON.parse(sesionRaw);

const userGreeting = document.getElementById("user-greeting");
const btnLogout = document.getElementById("btn-logout");
const btnSync = document.getElementById("btn-sync");
const movForm = document.getElementById("movimiento-form");
const formHeading = document.getElementById("form-heading");
const tipoInput = document.getElementById("mov-tipo");
const montoInput = document.getElementById("mov-monto");
const fechaInput = document.getElementById("mov-fecha");
const categoriaInput = document.getElementById("mov-categoria");
const descripcionInput = document.getElementById("mov-descripcion");
const comprobanteInput = document.getElementById("mov-comprobante");
const btnGuardar = document.getElementById("btn-guardar-mov");
const btnCancelarEdicion = document.getElementById("btn-cancelar-edicion");
const tablaBody = document.getElementById("tabla-movimientos-body");
const balanceGeneralEl = document.getElementById("balance-general");
const resumenDetalleEl = document.getElementById("resumen-detalle");

const modalConfirmar = document.getElementById("modal-confirmar");
const btnConfirmarBaja = document.getElementById("btn-confirmar-baja");
const btnCancelarBaja = document.getElementById("btn-cancelar-baja");

let idEditando = null;
let idPendienteBaja = null;
let chartCategorias = null;
let chartBalance = null;

userGreeting.textContent = `Usuario activo: ${sesionActiva.nombre} ${sesionActiva.apellido} (${sesionActiva.email})`;

btnLogout.addEventListener("click", () => {
  sessionStorage.removeItem("sgg_usuario_actual");
  window.location.href = "index.html";
});

btnSync.addEventListener("click", async () => {
  mostrarMensaje("Sincronizando base SQLite con Supabase...", "success");
  const ok = await subirRespaldoSupabase(sesionActiva.email);
  mostrarMensaje(
    ok ? "Respaldo .sqlite guardado en la nube con éxito." : "No se pudo conectar con Supabase (modo offline activo).",
    ok ? "success" : "error"
  );
});

function renderizarDashboard() {
  const email = sesionActiva.email.toLowerCase();

  // 1. Consulta SQL SELECT de movimientos activos
  const stmt = db.prepare("SELECT id, tipo_movimiento, monto, fecha, categoria, descripcion, url_comprobante FROM movimientos WHERE LOWER(email_usuario) = ? AND activo = 1 ORDER BY fecha DESC, id DESC");
  stmt.bind([email]);

  tablaBody.innerHTML = "";
  let totalIngresos = 0;
  let totalEgresos = 0;
  let hayFilas = false;

  while (stmt.step()) {
    hayFilas = true;
    const m = stmt.getAsObject();
    if (m.tipo_movimiento === "ingreso") {
      totalIngresos += Number(m.monto);
    } else {
      totalEgresos += Number(m.monto);
    }

    const linkComprobante = m.url_comprobante
      ? `<a href="${m.url_comprobante}" target="_blank" rel="noopener noreferrer">Ver imagen</a>`
      : "Sin adjunto";

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${m.fecha}</td>
      <td>${m.tipo_movimiento === "ingreso" ? "Ingreso (+)" : "Egreso (-)"}</td>
      <td>${m.categoria}</td>
      <td>${m.descripcion}</td>
      <td>$ ${Number(m.monto).toFixed(2)}</td>
      <td>${linkComprobante}</td>
      <td>
        <div class="action-btns">
          <button type="button" class="btn-edit" data-id="${m.id}">Editar</button>
          <button type="button" class="btn-delete" data-id="${m.id}">Eliminar</button>
        </div>
      </td>
    `;
    tablaBody.appendChild(fila);
  }
  stmt.free();

  if (!hayFilas) {
    tablaBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No tienes movimientos activos registrados en SQLite.</td></tr>`;
  }

  const balance = totalIngresos - totalEgresos;
  balanceGeneralEl.textContent = `$ ${balance.toFixed(2)}`;
  resumenDetalleEl.textContent = `Ingresos: $ ${totalIngresos.toFixed(2)} | Egresos: $ ${totalEgresos.toFixed(2)}`;

  actualizarGraficosSQL(email);
}

// Consultas SQL GROUP BY y SUM para alimentar Chart.js
function actualizarGraficosSQL(email) {
  // Gráfico 1: Dona de egresos por categoría
  const stmtCat = db.prepare("SELECT categoria, SUM(monto) AS total FROM movimientos WHERE LOWER(email_usuario) = ? AND activo = 1 AND tipo_movimiento = 'egreso' GROUP BY categoria");
  stmtCat.bind([email]);
  const labelsCat = [];
  const datosCat = [];
  while (stmtCat.step()) {
    const row = stmtCat.getAsObject();
    labelsCat.push(row.categoria);
    datosCat.push(Number(row.total));
  }
  stmtCat.free();

  if (chartCategorias) chartCategorias.destroy();
  chartCategorias = new Chart(document.getElementById("chart-categorias"), {
    type: "doughnut",
    data: {
      labels: labelsCat.length ? labelsCat : ["Sin egresos"],
      datasets: [{
        data: datosCat.length ? datosCat :,
        backgroundColor: labelsCat.length ? ["#1d4ed8", "#dc2626", "#16a34a", "#d97706", "#7c3aed", "#0891b2"] : ["#cbd5e1"]
      }]
    }
  });

  // Gráfico 2: Barras Ingresos vs Egresos
  const stmtTipo = db.prepare("SELECT tipo_movimiento, SUM(monto) AS total FROM movimientos WHERE LOWER(email_usuario) = ? AND activo = 1 GROUP BY tipo_movimiento");
  stmtTipo.bind([email]);
  let ing = 0;
  let egr = 0;
  while (stmtTipo.step()) {
    const row = stmtTipo.getAsObject();
    if (row.tipo_movimiento === "ingreso") ing = Number(row.total);
    if (row.tipo_movimiento === "egreso") egr = Number(row.total);
  }
  stmtTipo.free();

  if (chartBalance) chartBalance.destroy();
  chartBalance = new Chart(document.getElementById("chart-balance"), {
    type: "bar",
    data: {
      labels: ["Ingresos", "Egresos"],
      datasets: [{
        label: "Monto ($)",
        data: [ing, egr],
        backgroundColor: ["#16a34a", "#dc2626"]
      }]
    }
  });
}

movForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const tipo = tipoInput.value;
  const monto = parseFloat(montoInput.value);
  const fecha = fechaInput.value;
  const categoria = categoriaInput.value;
  const descripcion = descripcionInput.value.trim();
  const archivo = comprobanteInput.files[0];

  if (isNaN(monto) || monto <= 0) {
    mostrarMensaje("Error: El monto debe ser mayor a cero.", "error");
    return;
  }
  if (!fecha || !categoria || !descripcion) {
    mostrarMensaje("Error: Completa todos los campos obligatorios.", "error");
    return;
  }

  btnGuardar.disabled = true;
  let urlComprobante = null;

  if (archivo) {
    mostrarMensaje("Subiendo comprobante a API externa...", "success");
    const resImg = await subirComprobanteImgBB(archivo);
    urlComprobante = resImg.url;
    if (resImg.error) {
      mostrarMensaje(resImg.error, "error");
    }
  }

  if (idEditando !== null) {
    if (urlComprobante) {
      db.run(
        "UPDATE movimientos SET tipo_movimiento = ?, monto = ?, fecha = ?, categoria = ?, descripcion = ?, url_comprobante = ? WHERE id = ?",
        [tipo, monto, fecha, categoria, descripcion, urlComprobante, idEditando]
      );
    } else {
      db.run(
        "UPDATE movimientos SET tipo_movimiento = ?, monto = ?, fecha = ?, categoria = ?, descripcion = ? WHERE id = ?",
        [tipo, monto, fecha, categoria, descripcion, idEditando]
      );
    }
    resetearFormulario();
    if (!archivo) mostrarMensaje("Movimiento actualizado en SQLite.", "success");
  } else {
    db.run(
      "INSERT INTO movimientos (email_usuario, tipo_movimiento, monto, fecha, categoria, descripcion, url_comprobante, activo) VALUES (?, ?, ?, ?, ?, ?, ?, 1)",
      [sesionActiva.email, tipo, monto, fecha, categoria, descripcion, urlComprobante]
    );
    movForm.reset();
    if (!archivo) mostrarMensaje("Movimiento guardado en SQLite y OPFS.", "success");
  }

  await guardarEnOPFS();
  await subirRespaldoSupabase(sesionActiva.email);
  btnGuardar.disabled = false;
  renderizarDashboard();
});

function resetearFormulario() {
  idEditando = null;
  movForm.reset();
  formHeading.textContent = "Registrar Nuevo Movimiento";
  btnGuardar.textContent = "Guardar Movimiento";
  btnCancelarEdicion.hidden = true;
}

btnCancelarEdicion.addEventListener("click", resetearFormulario);

tablaBody.addEventListener("click", (e) => {
  const id = Number(e.target.dataset.id);
  if (!id) return;

  if (e.target.classList.contains("btn-edit")) {
    const stmt = db.prepare("SELECT * FROM movimientos WHERE id = ?");
    stmt.bind([id]);
    if (stmt.step()) {
      const m = stmt.getAsObject();
      idEditando = id;
      tipoInput.value = m.tipo_movimiento;
      montoInput.value = m.monto;
      fechaInput.value = m.fecha;
      categoriaInput.value = m.categoria;
      descripcionInput.value = m.descripcion;
      formHeading.textContent = "Editando Movimiento";
      btnGuardar.textContent = "Actualizar Movimiento";
      btnCancelarEdicion.hidden = false;
      montoInput.focus();
    }
    stmt.free();
  }

  if (e.target.classList.contains("btn-delete")) {
    idPendienteBaja = id;
    modalConfirmar.hidden = false;
  }
});

// Borrado Lógico en SQLit
btnConfirmarBaja.addEventListener("click", async () => {
  if (idPendienteBaja !== null) {
    db.run("UPDATE movimientos SET activo = 0 WHERE id = ?", [idPendienteBaja]);
    await guardarEnOPFS();
    await subirRespaldoSupabase(sesionActiva.email);
    mostrarMensaje("Borrado lógico aplicado (activo = 0) en SQLite.", "success");
    renderizarDashboard();
  }
  idPendienteBaja = null;
  modalConfirmar.hidden = true;
});

btnCancelarBaja.addEventListener("click", () => {
  idPendienteBaja = null;
  modalConfirmar.hidden = true;
});

document.addEventListener("DOMContentLoaded", async () => {
  await inicializarBaseDeDatos();
  renderizarDashboard();
});
