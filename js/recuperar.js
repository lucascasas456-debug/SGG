const recForm = document.getElementById("recuperar-form");
const recPass = document.getElementById("rec-pass");
const btnRec = document.getElementById("btn-recuperar");

recPass.addEventListener("input", () => {
  btnRec.disabled = !evaluarRequisitosPassword(recPass.value);
});

recForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const email = document.getElementById("rec-email").value.trim().toLowerCase();
  const nuevaPass = recPass.value;
  const repetirPass = document.getElementById("rec-pass2").value;

  if (!email) {
    mostrarMensaje("Por favor, ingresa tu correo electrónico.", "error");
    return;
  }

  const usuarios = obtenerUsuarios();
  const indice = usuarios.findIndex((u) => u.email.toLowerCase() === email);

  if (indice === -1) {
    mostrarMensaje("Error: No existe una cuenta registrada con ese correo.", "error");
    return;
  }

  if (usuarios[indice].password === nuevaPass) {
    mostrarMensaje("Error: La nueva contraseña no puede ser igual a tu contraseña actual.", "error");
    return;
  }

  if (nuevaPass !== repetirPass) {
    mostrarMensaje("Error: Las contraseñas no coinciden.", "error");
    return;
  }

  usuarios[indice].password = nuevaPass;
  guardarUsuarios(usuarios);

  mostrarMensaje("¡Contraseña actualizada con éxito! Ya puedes iniciar sesión.", "success");
  recForm.reset();
  evaluarRequisitosPassword("");
  btnRec.disabled = true;
});
