const regForm = document.getElementById("registro-form");
const regPass = document.getElementById("reg-pass");
const btnReg = document.getElementById("btn-registro");

regPass.addEventListener("input", () => {
  btnReg.disabled = !evaluarRequisitosPassword(regPass.value);
});

regForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = document.getElementById("nombre").value.trim();
  const apellido = document.getElementById("apellido").value.trim();
  const fechaNac = document.getElementById("fecha-nac").value;
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const pass = regPass.value;
  const pass2 = document.getElementById("reg-pass2").value;

  const soloLetras = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/;
  if (!nombre || !apellido || !soloLetras.test(nombre) || !soloLetras.test(apellido)) {
    mostrarMensaje("Nombre y Apellido solo pueden contener letras.", "error");
    return;
  }

  if (!fechaNac) {
    mostrarMensaje("Ingresa tu fecha de nacimiento.", "error");
    return;
  }
  const hoy = new Date();
  const nac = new Date(fechaNac);
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  if (edad < 14) {
    mostrarMensaje("Debes tener al menos 14 años para registrarte.", "error");
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    mostrarMensaje("Ingresa un correo electrónico con formato válido.", "error");
    return;
  }

  if (pass !== pass2) {
    mostrarMensaje("Las contraseñas no coinciden.", "error");
    return;
  }

  await inicializarBaseDeDatos();

  // Verificar en SQLite si el correo ya existe
  const stmtCheck = db.prepare("SELECT id_usuario FROM usuarios WHERE LOWER(email) = ?");
  stmtCheck.bind([email]);
  const yaExiste = stmtCheck.step();
  stmtCheck.free();

  if (yaExiste) {
    mostrarMensaje("Ese correo electrónico ya está registrado en SQLite.", "error");
    return;
  }

  // Insertar nuevo usuario en SQLite y persistir en OPFS
  db.run(
    "INSERT INTO usuarios (nombre, apellido, fecha_nacimiento, email, password) VALUES (?, ?, ?, ?, ?)",
    [nombre, apellido, fechaNac, email, pass]
  );
  await guardarEnOPFS();

  mostrarMensaje("¡Registro exitoso en SQLite! Ya puedes iniciar sesión.", "success");
  regForm.reset();
  evaluarRequisitosPassword("");
  btnReg.disabled = true;
});
