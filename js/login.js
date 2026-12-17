const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const btnLogin = document.getElementById("btn-login");

let intentosFallidos = 0;

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = usernameInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    mostrarMensaje("Por favor, completa todos los campos.", "error");
    return;
  }

  btnLogin.disabled = true;
  mostrarMensaje("Verificando en base de datos SQLite...", "success");

  await inicializarBaseDeDatos();

  await descargarRespaldoSupabase(email);

  const stmt = db.prepare("SELECT id_usuario, nombre, apellido, email, password FROM usuarios WHERE LOWER(email) = ?");
  stmt.bind([email]);

  if (!stmt.step()) {
    stmt.free();
    btnLogin.disabled = false;
    mostrarMensaje("Error: El correo electrónico no está registrado en SQLite.", "error");
    return;
  }

  const fila = stmt.getAsObject();
  stmt.free();

  if (fila.password !== password) {
    intentosFallidos++;
    if (intentosFallidos >= 3) {
      mostrarMensaje("Bloqueado por seguridad tras 3 intentos fallidos. Espera 30 segundos.", "error");
      setTimeout(() => {
        intentosFallidos = 0;
        btnLogin.disabled = false;
        mostrarMensaje("Ya puedes volver a intentar iniciar sesión.", "success");
      }, 30000);
    } else {
      btnLogin.disabled = false;
      mostrarMensaje(`Error: Contraseña incorrecta. Intento ${intentosFallidos} de 3.`, "error");
    }
    return;
  }

  intentosFallidos = 0;
  sessionStorage.setItem("sgg_usuario_actual", JSON.stringify({
    email: fila.email,
    nombre: fila.nombre,
    apellido: fila.apellido
  }));

  mostrarMensaje(`¡Bienvenido/a, ${fila.nombre}! Sincronizando y abriendo panel...`, "success");
  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 500);
});
