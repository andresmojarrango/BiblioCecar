// Control de autenticación y permisos de usuario (RBAC)

document.addEventListener('DOMContentLoaded', () => {
    initAuth();
});

function initAuth() {
    const token = localStorage.getItem('token');
    const usuarioJson = localStorage.getItem('usuario');
    const currentPath = window.location.pathname;
    const currentPage = currentPath.substring(currentPath.lastIndexOf('/') + 1) || 'index.html';

    // Páginas públicas
    const isPublicPage = (currentPage === 'index.html' || currentPage === '');

    if (!token || !usuarioJson) {
        if (!isPublicPage) {
            // No hay sesión, redirigir al login
            window.location.href = 'index.html';
        }
        return;
    }

    const usuario = JSON.parse(usuarioJson);

    if (isPublicPage) {
        // Si ya está logueado e intenta ir al login, redirigir a su página de inicio según rol
        redirectUserHome(usuario.rol);
        return;
    }

    // Validar permisos según página y rol
    const rol = usuario.rol; // Esperamos "Admin" (1), "Vendedor" (2) o "3"/"Invitado" (3)
    
    if (!hasPermission(rol, currentPage)) {
        alert('No tienes permisos para acceder a esta página.');
        redirectUserHome(rol);
        return;
    }

    // Configurar la barra de navegación
    setupNavbar(usuario);
}

// Verifica si un rol tiene permiso para ver una página
function hasPermission(rol, page) {
    const cleanRol = String(rol).toUpperCase();

    // Administrador (Admin o 1) tiene acceso a todo
    if (cleanRol === 'ADMIN' || cleanRol === '1') {
        return true;
    }

    // Bibliotecario/Operador (Vendedor o 2) tiene acceso a todo excepto gestión de usuarios
    if (cleanRol === 'VENDEDOR' || cleanRol === '2') {
        return page !== 'usuarios.html';
    }

    // Consulta/Invitado (3 o cualquier otro) solo puede ver libros, inventario y perfil
    const guestPages = ['libros.html', 'inventario.html', 'perfil.html'];
    return guestPages.includes(page);
}

// Redirige al usuario a su página principal autorizada
function redirectUserHome(rol) {
    const cleanRol = String(rol).toUpperCase();
    if (cleanRol === 'ADMIN' || cleanRol === '1' || cleanRol === 'VENDEDOR' || cleanRol === '2') {
        window.location.href = 'dashboard.html';
    } else {
        window.location.href = 'libros.html';
    }
}

// Configura la visibilidad del menú y muestra el nombre del usuario
function setupNavbar(usuario) {
    const rol = String(usuario.rol).toUpperCase();

    // Mostrar nombre de usuario si existe el elemento
    const userNameEl = document.getElementById('user-display-name');
    if (userNameEl) {
        userNameEl.textContent = usuario.nombres || usuario.email;
    }

    // Configuración del botón de cerrar sesión
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    // Ocultar elementos del menú según rol
    if (rol === 'VENDEDOR' || rol === '2') {
        // Ocultar Usuarios
        hideElement('nav-usuarios');
    } else if (rol !== 'ADMIN' && rol !== '1') {
        // Invitado / Consulta
        hideElement('nav-dashboard');
        hideElement('nav-usuarios');
        hideElement('nav-clientes');
        hideElement('nav-ingresos');
        hideElement('nav-ventas');
        hideElement('nav-lotes');
    }
}

function hideElement(id) {
    const el = document.getElementById(id);
    if (el) {
        el.style.display = 'none';
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = 'index.html';
}

// Helper para adjuntar token JWT en las cabeceras de fetch
function getHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}
