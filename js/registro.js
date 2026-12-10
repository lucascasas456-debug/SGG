const regForm = document.getElementById("registro-form");
const regPass = document.getElementById("reg-pass");
const btnReg = document.getElementById("btn-registro");

regPass.addEventListener("input", () => {
  btnReg.disabled = !evaluarRequisitosPassword(regPass.value);
});

regForm.addEventListener("submit", (e) => {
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

  const usuarios = obtenerUsuarios();
  if (usuarios.some((u) => u.email.toLowerCase() === email)) {
    mostrarMensaje("Ese correo electrónico ya está registrado.", "error");
    return;
  }

  if (pass !== pass2) {
    mostrarMensaje("Las contraseñas no coinciden.", "error");
    return;
  }

  usuarios.push({ nombre, apellido, fechaNac, email, password: pass });
  guardarUsuarios(usuarios);
  mostrarMensaje("¡Registro exitoso! Ya puedes iniciar sesión.", "success");
  regForm.reset();
  evaluarRequisitosPassword("");
  btnReg.disabled = true;
});
