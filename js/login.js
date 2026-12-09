// 1. Usuarios predeterminados de prueba
const USUARIOS_VALIDOS = [
  { usuario: "admin@sgg.com", password: "Admin123", nombre: "Administrador" },
  { usuario: "estudiante@sgg.com", password: "Gastos2026", nombre: "Estudiante" }
];

// 2. Referencias al DOM
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const messageBox = document.getElementById("message-box");
const themeToggleBtn = document.getElementById("theme-toggle");

// 3. Función para mostrar mensajes (Principio DRY: no repetir código de alertas)
function mostrarMensaje(texto, tipo) {
  messageBox.textContent = texto;
  messageBox.className = `message ${tipo}`;
}

// 4. Lógica de cambio de tema (Día / Noche) con localStorage
function aplicarTema(tema) {
  document.documentElement.setAttribute("data-theme", tema);
  localStorage.setItem("sgg_tema", tema);
  themeToggleBtn.textContent = tema === "dark" ? "☀️ Modo Día" : "🌙 Modo Oscuro";
}

// Cargar tema guardado al abrir la página
const temaGuardado = localStorage.getItem("sgg_tema") || "light";
aplicarTema(temaGuardado);

themeToggleBtn.addEventListener("click", () => {
  const temaActual = document.documentElement.getAttribute("data-theme");
  const nuevoTema = temaActual === "dark" ? "light" : "dark";
  aplicarTema(nuevoTema);
});

// 5. Lógica de validación del formulario de Login
loginForm.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const usuarioIngresado = usernameInput.value.trim();
  const passwordIngresada = passwordInput.value.trim();

  // Validar campos vacíos
  if (!usuarioIngresado || !passwordIngresada) {
    mostrarMensaje("Por favor, completa todos los campos.", "error");
    return;
  }

  // Buscar si el usuario existe
  const usuarioEncontrado = USUARIOS_VALIDOS.find(
    (u) => u.usuario.toLowerCase() === usuarioIngresado.toLowerCase()
  );

  if (!usuarioEncontrado) {
    mostrarMensaje("Error: El usuario no se encuentra registrado.", "error");
    return;
  }

  // Verificar contraseña
  if (usuarioEncontrado.password !== passwordIngresada) {
    mostrarMensaje("Error: Contraseña incorrecta.", "error");
    return;
  }

  // Éxito: Guardar sesión en localStorage
  localStorage.setItem("sgg_sesion_activa", JSON.stringify({
    usuario: usuarioEncontrado.usuario,
    nombre: usuarioEncontrado.nombre
  }));

  mostrarMensaje(`¡Bienvenido/a, ${usuarioEncontrado.nombre}! Inicio de sesión exitoso.`, "success");
});
