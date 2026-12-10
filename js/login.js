const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const btnLogin = document.getElementById("btn-login");

let intentosFallidos = 0;

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const email = usernameInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    mostrarMensaje("Por favor, completa todos los campos.", "error");
    return;
  }

  const usuarios = obtenerUsuarios();
  const usuarioEncontrado = usuarios.find((u) => u.email.toLowerCase() === email);

  if (!usuarioEncontrado) {
    mostrarMensaje("Error: El correo electrónico no está registrado.", "error");
    return;
  }

  if (usuarioEncontrado.password !== password) {
    intentosFallidos++;
    if (intentosFallidos >= 3) {
      btnLogin.disabled = true;
      mostrarMensaje("Bloqueado por seguridad tras 3 intentos fallidos. Espera 30 segundos.", "error");
      setTimeout(() => {
        intentosFallidos = 0;
        btnLogin.disabled = false;
        mostrarMensaje("Ya puedes volver a intentar iniciar sesión.", "success");
      }, 30000);
    } else {
      mostrarMensaje(`Error: Contraseña incorrecta. Intento ${intentosFallidos} de 3.`, "error");
    }
    return;
  }

  intentosFallidos = 0;
  localStorage.setItem("sgg_sesion_activa", JSON.stringify({
    email: usuarioEncontrado.email,
    nombre: usuarioEncontrado.nombre,
    apellido: usuarioEncontrado.apellido
  }));

  mostrarMensaje(`¡Bienvenido/a, ${usuarioEncontrado.nombre}! Redirigiendo...`, "success");
  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 600);
});
