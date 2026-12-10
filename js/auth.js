function obtenerUsuarios() {
  const guardados = localStorage.getItem("usuarios_sgg");
  if (!guardados) {
    const iniciales = [
      { nombre: "Admin", apellido: "Sistema", fechaNac: "2000-01-01", email: "admin@sgg.com", password: "Admin123!" },
      { nombre: "Lucas", apellido: "Estudiante", fechaNac: "2008-05-10", email: "estudiante@sgg.com", password: "Gastos2026!" }
    ];
    localStorage.setItem("usuarios_sgg", JSON.stringify(iniciales));
    return iniciales;
  }
  return JSON.parse(guardados);
}

function guardarUsuarios(lista) {
  localStorage.setItem("usuarios_sgg", JSON.stringify(lista));
}

function mostrarMensaje(texto, tipo) {
  const box = document.getElementById("message-box");
  if (!box) return;
  box.textContent = texto;
  box.className = `message ${tipo}`;
}

function inicializarTema() {
  const btn = document.getElementById("theme-toggle");
  const aplicar = (tema) => {
    document.documentElement.setAttribute("data-theme", tema);
    localStorage.setItem("sgg_tema", tema);
    if (btn) btn.textContent = tema === "dark" ? "☀️ Modo Día" : "🌙 Modo Oscuro";
  };

  aplicar(localStorage.getItem("sgg_tema") || "light");

  if (btn) {
    btn.addEventListener("click", () => {
      const actual = document.documentElement.getAttribute("data-theme");
      aplicar(actual === "dark" ? "light" : "dark");
    });
  }
}

function inicializarTogglePassword() {
  document.querySelectorAll(".toggle-pass-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const esOculto = input.type === "password";
      input.type = esOculto ? "text" : "password";
      btn.textContent = esOculto ? "🙈" : "👁️";
      btn.setAttribute("aria-label", esOculto ? "Ocultar contraseña" : "Mostrar contraseña");
    });
  });
}

function evaluarRequisitosPassword(pass) {
  const reglas = {
    len: pass.length >= 8,
    upper: /[A-Z]/.test(pass),
    lower: /[a-z]/.test(pass),
    num: /[0-9]/.test(pass),
    special: /[!@#$%^&*(),.?":{}|<>_\-+=\\/\[\];'`~]/.test(pass)
  };

  Object.keys(reglas).forEach((clave) => {
    const li = document.getElementById(`req-${clave}`);
    if (li) {
      const textoBase = li.dataset.label;
      if (reglas[clave]) {
        li.className = "req-valid";
        li.textContent = `✓ ${textoBase}`;
      } else {
        li.className = "req-invalid";
        li.textContent = `✗ ${textoBase}`;
      }
    }
  });

  return Object.values(reglas).every(Boolean);
}

document.addEventListener("DOMContentLoaded", () => {
  obtenerUsuarios();
  inicializarTema();
  inicializarTogglePassword();
});
