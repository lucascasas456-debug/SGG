const recForm = document.getElementById("recuperar-form");
const recPass = document.getElementById("rec-pass");
const btnRec = document.getElementById("btn-recuperar");

recPass.addEventListener("input", () => {
  btnRec.disabled = !evaluarRequisitosPassword(recPass.value);
});

recForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("rec-email").value.trim().toLowerCase();
  const nuevaPass = recPass.value;
  const repetirPass = document.getElementById("rec-pass2").value;

  if (!email) {
    mostrarMensaje("Por favor, ingresa tu correo electrónico.", "error");
    return;
  }

  if (nuevaPass !== repetirPass) {
    mostrarMensaje("Error: Las contraseñas no coinciden.", "error");
    return;
  }

  await inicializarBaseDeDatos();

  const stmt = db.prepare("SELECT id_usuario, password FROM usuarios WHERE LOWER(email) = ?");
  stmt.bind([email]);

  if (!stmt.step()) {
    stmt.free();
    mostrarMensaje("Error: No existe una cuenta registrada con ese correo.", "error");
    return;
  }

  const fila = stmt.getAsObject();
  stmt.free();

  if (fila.password === nuevaPass) {
    mostrarMensaje("Error: La nueva contraseña no puede ser igual a tu contraseña actual.", "error");
    return;
  }

  // Actualizar contraseña en SQLite y guardar en OPFS
  db.run("UPDATE usuarios SET password = ? WHERE id_usuario = ?", [nuevaPass, fila.id_usuario]);
  await guardarEnOPFS();

  mostrarMensaje("¡Contraseña actualizada con éxito en SQLite! Ya puedes iniciar sesión.", "success");
  recForm.reset();
  evaluarRequisitosPassword("");
  btnRec.disabled = true;
});
