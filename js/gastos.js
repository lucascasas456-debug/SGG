const sesionRaw = localStorage.getItem("sgg_sesion_activa");
if (!sesionRaw) {
  window.location.href = "index.html";
}
const sesionActiva = JSON.parse(sesionRaw);

const userGreeting = document.getElementById("user-greeting");
const btnLogout = document.getElementById("btn-logout");
const gastoForm = document.getElementById("gasto-form");
const formHeading = document.getElementById("form-heading");
const montoInput = document.getElementById("gasto-monto");
const fechaInput = document.getElementById("gasto-fecha");
const categoriaInput = document.getElementById("gasto-categoria");
const descripcionInput = document.getElementById("gasto-descripcion");
const btnGuardar = document.getElementById("btn-guardar-gasto");
const btnCancelarEdicion = document.getElementById("btn-cancelar-edicion");
const tablaBody = document.getElementById("tabla-gastos-body");
const totalGastadoEl = document.getElementById("total-gastado");

const modalConfirmar = document.getElementById("modal-confirmar");
const btnConfirmarBaja = document.getElementById("btn-confirmar-baja");
const btnCancelarBaja = document.getElementById("btn-cancelar-baja");

let idEditando = null;
let idPendienteBaja = null;

userGreeting.textContent = `Usuario activo: ${sesionActiva.nombre} ${sesionActiva.apellido} (${sesionActiva.email})`;

btnLogout.addEventListener("click", () => {
  localStorage.removeItem("sgg_sesion_activa");
  window.location.href = "index.html";
});

function obtenerGastos() {
  return JSON.parse(localStorage.getItem("gastos_sgg")) || [];
}

function guardarGastos(lista) {
  localStorage.setItem("gastos_sgg", JSON.stringify(lista));
}

function renderizarDashboard() {
  const todos = obtenerGastos();
  const misGastosActivos = todos.filter(
    (g) => g.email_usuario.toLowerCase() === sesionActiva.email.toLowerCase() && g.estado_activo === true
  );

  tablaBody.innerHTML = "";
  let sumaTotal = 0;

  if (misGastosActivos.length === 0) {
    tablaBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No tienes gastos activos registrados aún.</td></tr>`;
  } else {
    misGastosActivos.forEach((gasto) => {
      sumaTotal += Number(gasto.monto);
      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td>${gasto.fecha}</td>
        <td>${gasto.categoria}</td>
        <td>${gasto.descripcion}</td>
        <td>$ ${Number(gasto.monto).toFixed(2)}</td>
        <td>
          <div class="action-btns">
            <button type="button" class="btn-edit" data-id="${gasto.id}">Editar</button>
            <button type="button" class="btn-delete" data-id="${gasto.id}">Eliminar</button>
          </div>
        </td>
      `;
      tablaBody.appendChild(fila);
    });
  }

  totalGastadoEl.textContent = `$ ${sumaTotal.toFixed(2)}`;
}

gastoForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const monto = parseFloat(montoInput.value);
  const fecha = fechaInput.value;
  const categoria = categoriaInput.value;
  const descripcion = descripcionInput.value.trim();

  if (isNaN(monto) || monto <= 0) {
    mostrarMensaje("Error: El monto debe ser un número mayor a cero.", "error");
    return;
  }
  if (!fecha || !categoria || !descripcion) {
    mostrarMensaje("Error: Completa fecha, categoría y descripción.", "error");
    return;
  }

  const todos = obtenerGastos();

  if (idEditando !== null) {
    const idx = todos.findIndex((g) => g.id === idEditando);
    if (idx !== -1) {
      todos[idx].monto = monto;
      todos[idx].fecha = fecha;
      todos[idx].categoria = categoria;
      todos[idx].descripcion = descripcion;
    }
    guardarGastos(todos);
    mostrarMensaje("Gasto actualizado correctamente.", "success");
    resetearFormulario();
  } else {
    const nuevoGasto = {
      id: Date.now(),
      email_usuario: sesionActiva.email,
      monto: monto,
      fecha: fecha,
      categoria: categoria,
      descripcion: descripcion,
      estado_activo: true
    };
    todos.push(nuevoGasto);
    guardarGastos(todos);
    mostrarMensaje("Gasto registrado con éxito.", "success");
    gastoForm.reset();
  }

  renderizarDashboard();
});

function resetearFormulario() {
  idEditando = null;
  gastoForm.reset();
  formHeading.textContent = "Registrar Nuevo Gasto";
  btnGuardar.textContent = "Guardar Gasto";
  btnCancelarEdicion.hidden = true;
}

btnCancelarEdicion.addEventListener("click", resetearFormulario);

tablaBody.addEventListener("click", (e) => {
  const id = Number(e.target.dataset.id);
  if (!id) return;

  if (e.target.classList.contains("btn-edit")) {
    const gasto = obtenerGastos().find((g) => g.id === id);
    if (!gasto) return;
    idEditando = id;
    montoInput.value = gasto.monto;
    fechaInput.value = gasto.fecha;
    categoriaInput.value = gasto.categoria;
    descripcionInput.value = gasto.descripcion;
    formHeading.textContent = "Editando Gasto";
    btnGuardar.textContent = "Actualizar Gasto";
    btnCancelarEdicion.hidden = false;
    montoInput.focus();
  }

  if (e.target.classList.contains("btn-delete")) {
    idPendienteBaja = id;
    modalConfirmar.hidden = false;
  }
});

btnConfirmarBaja.addEventListener("click", () => {
  if (idPendienteBaja !== null) {
    const todos = obtenerGastos();
    const idx = todos.findIndex((g) => g.id === idPendienteBaja);
    if (idx !== -1) {
      todos[idx].estado_activo = false;
      guardarGastos(todos);
      mostrarMensaje("Gasto eliminado (baja lógica aplicada).", "success");
      renderizarDashboard();
    }
  }
  idPendienteBaja = null;
  modalConfirmar.hidden = true;
});

btnCancelarBaja.addEventListener("click", () => {
  idPendienteBaja = null;
  modalConfirmar.hidden = true;
});

renderizarDashboard();
