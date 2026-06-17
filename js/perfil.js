// Lógica de Mi Perfil de Usuario

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        cargarPerfil();
    }
});

let cachedUserObj = null;

// Cargar información del perfil (GET /api/Usuarios/perfil)
function cargarPerfil() {
    fetch(`${API_BASE_URL}/Usuarios/perfil`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('No se pudo obtener el perfil de usuario');
        return response.json();
    })
    .then(user => {
        cachedUserObj = user;
        
        // Rellenar DOM
        document.getElementById('prof-id').value = user.id;
        document.getElementById('prof-nombres').value = user.nombres;
        document.getElementById('prof-email').value = user.email;
        
        document.getElementById('prof-header-name').textContent = user.nombres;
        
        const rolLabel = getRolText(user.rol);
        document.getElementById('prof-header-rol').textContent = rolLabel;

        const cleanRol = String(user.rol).toUpperCase();
        const noticeEl = document.getElementById('prof-edit-notice');
        const saveBtn = document.getElementById('btn-save-profile');
        const formInputNombres = document.getElementById('prof-nombres');
        const formInputEmail = document.getElementById('prof-email');

        // Configuración Condicional por Rol
        if (cleanRol === 'ADMIN' || cleanRol === '1') {
            if (formInputNombres) formInputNombres.disabled = false;
            if (formInputEmail) formInputEmail.disabled = false;
            if (saveBtn) saveBtn.style.display = 'block';
            if (noticeEl) noticeEl.textContent = 'Como Administrador, tienes permisos para modificar tu información directamente en este formulario.';
            
            // Vincular submit
            const form = document.getElementById('form-perfil');
            if (form) form.addEventListener('submit', guardarPerfil);
        } else {
            if (noticeEl) noticeEl.textContent = 'Tu información de cuenta es de Solo Lectura. Si necesitas realizar algún cambio en tu nombre o correo electrónico, comunícate con un Administrador del sistema.';
        }
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
    });
}

// Guardar Cambios de Perfil (PUT /api/Usuarios/{id}) - Solo para Admins
function guardarPerfil(e) {
    e.preventDefault();

    const id = document.getElementById('prof-id').value;
    const nombres = document.getElementById('prof-nombres').value.trim();
    const email = document.getElementById('prof-email').value.trim();
    
    const alertBox = document.getElementById('perfil-alert');
    const successBox = document.getElementById('perfil-success-alert');

    alertBox.style.display = 'none';
    successBox.style.display = 'none';

    fetch(`${API_BASE_URL}/Usuarios/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
            nombres,
            email,
            rol: 1, // Rol Admin
            activo: true
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al actualizar el perfil'); });
        }
        return response.json();
    })
    .then(data => {
        successBox.textContent = data.mensaje || 'Perfil actualizado exitosamente.';
        successBox.style.display = 'block';

        // Actualizar datos de navegación
        document.getElementById('prof-header-name').textContent = nombres;
        document.getElementById('user-display-name').textContent = nombres;

        // Actualizar cache local
        const localUser = JSON.parse(localStorage.getItem('usuario') || '{}');
        localUser.nombres = nombres;
        localUser.email = email;
        localStorage.setItem('usuario', JSON.stringify(localUser));
    })
    .catch(error => {
        alertBox.textContent = error.message;
        alertBox.style.display = 'block';
    });
}

// Helpers
function getRolText(rol) {
    const cleanRol = String(rol).toUpperCase();
    if (cleanRol === 'ADMIN' || cleanRol === '1') {
        return 'Administrador';
    } else if (cleanRol === 'VENDEDOR' || cleanRol === '2') {
        return 'Bibliotecario / Operador';
    } else {
        return 'Invitado (Consulta)';
    }
}

// Helper para adjuntar token JWT en las cabeceras de fetch
function getHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

function showMainAlert(message, type) {
    const successAlert = document.getElementById('perfil-success-alert');
    const dangerAlert = document.getElementById('perfil-alert');
    
    if (successAlert) successAlert.style.display = 'none';
    if (dangerAlert) dangerAlert.style.display = 'none';

    if (type === 'success') {
        if (successAlert) {
            successAlert.textContent = message;
            successAlert.style.display = 'block';
            setTimeout(() => successAlert.style.display = 'none', 5000);
        }
    } else {
        if (dangerAlert) {
            dangerAlert.textContent = message;
            dangerAlert.style.display = 'block';
            setTimeout(() => dangerAlert.style.display = 'none', 5000);
        }
    }
}
