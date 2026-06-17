// Lógica de Gestión de Usuarios

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        buscarUsuarios();
        setupEventListeners();
    }
});

function setupEventListeners() {
    // Buscar
    document.getElementById('btn-buscar').addEventListener('click', buscarUsuarios);
    document.getElementById('filter-nombres').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') buscarUsuarios();
    });

    // Modal Crear: Abrir / Cerrar
    const modalCreate = document.getElementById('modal-create-usuario');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-usuario').reset();
        document.getElementById('create-modal-alert').style.display = 'none';
        modalCreate.style.display = 'flex';
    });

    document.getElementById('btn-close-create-modal').addEventListener('click', () => {
        modalCreate.style.display = 'none';
    });

    document.getElementById('btn-cancel-create').addEventListener('click', () => {
        modalCreate.style.display = 'none';
    });

    // Modal Crear: Registrar (Submit)
    document.getElementById('form-create-usuario').addEventListener('submit', registrarUsuario);

    // Modal Editar: Cerrar
    const modalEdit = document.getElementById('modal-edit-usuario');
    document.getElementById('btn-close-edit-modal').addEventListener('click', () => {
        modalEdit.style.display = 'none';
    });

    document.getElementById('btn-cancel-edit').addEventListener('click', () => {
        modalEdit.style.display = 'none';
    });

    // Modal Editar: Guardar (Submit)
    document.getElementById('form-edit-usuario').addEventListener('submit', guardarCambiosUsuario);
}

// Cargar y Buscar Usuarios (GET /api/Usuarios)
function buscarUsuarios() {
    const nombres = document.getElementById('filter-nombres').value.trim();
    const rol = document.getElementById('filter-rol').value;
    
    let url = `${API_BASE_URL}/Usuarios`;
    const params = [];
    if (nombres) params.push(`nombres=${encodeURIComponent(nombres)}`);
    if (rol) params.push(`rol=${rol}`);
    if (params.length > 0) {
        url += `?${params.join('&')}`;
    }

    const tbody = document.getElementById('table-usuarios');
    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando usuarios...</td>
        </tr>
    `;

    fetch(url, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Error al consultar el listado de usuarios');
        }
        return response.json();
    })
    .then(usuarios => {
        tbody.innerHTML = '';

        if (usuarios.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No se encontraron usuarios registrados.
                    </td>
                </tr>
            `;
            return;
        }

        usuarios.forEach(u => {
            const tr = document.createElement('tr');
            
            const rolLabel = formatRolLabel(u.rol);
            const statusBadge = u.activo 
                ? '<span class="badge badge-success">Activo</span>' 
                : '<span class="badge badge-danger">Inactivo</span>';

            const toggleText = u.activo ? 'Desactivar' : 'Activar';
            const toggleClass = u.activo ? 'btn-secondary' : 'btn-primary';

            tr.innerHTML = `
                <td>${escapeHtml(u.identificacion || '-')}</td>
                <td><strong>${escapeHtml(u.nombres)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${rolLabel}</td>
                <td>${statusBadge}</td>
                <td>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-secondary btn-sm" onclick="abrirEditarModal(${u.id})">Editar</button>
                        <button class="btn ${toggleClass} btn-sm" onclick="cambiarEstadoUsuario(${u.id}, ${!u.activo})">${toggleText}</button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--danger-color); padding: 2rem; font-weight: 500;">
                    No se pudieron cargar los usuarios. Verifique que la sesión esté activa y que tenga rol de Administrador.
                </td>
            </tr>
        `;
    });
}

// Registrar Usuario (POST /api/Usuarios)
function registrarUsuario(e) {
    e.preventDefault();

    const identificacion = document.getElementById('new-identificacion').value.trim();
    const nombres = document.getElementById('new-nombres').value.trim();
    const email = document.getElementById('new-email').value.trim();
    const password = document.getElementById('new-password').value;
    const rol = parseInt(document.getElementById('new-rol').value);

    const alertModal = document.getElementById('create-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Usuarios`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            identificacion: identificacion || null,
            nombres,
            email,
            password,
            rol
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al registrar usuario'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-create-usuario').style.display = 'none';
        showMainAlert(data.mensaje || 'Usuario registrado exitosamente. Revisa tu correo de verificación.', 'success');
        buscarUsuarios();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Abrir Modal de Edición (GET /api/Usuarios/{id})
function abrirEditarModal(id) {
    const alertModal = document.getElementById('edit-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Usuarios/${id}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('No se pudo obtener la información del usuario');
        }
        return response.json();
    })
    .then(user => {
        document.getElementById('edit-id').value = user.id;
        document.getElementById('edit-nombres').value = user.nombres;
        document.getElementById('edit-email').value = user.email;
        
        // Mapear rol de texto a número para el select
        let rolVal = "2"; // vendedor por defecto
        if (user.rol === "Admin" || user.rol === "1") rolVal = "1";
        else if (user.rol === "Vendedor" || user.rol === "2") rolVal = "2";
        else rolVal = "3";
        
        document.getElementById('edit-rol').value = rolVal;
        document.getElementById('edit-activo').checked = user.activo;

        document.getElementById('modal-edit-usuario').style.display = 'flex';
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
    });
}

// Guardar Cambios (PUT /api/Usuarios/{id})
function guardarCambiosUsuario(e) {
    e.preventDefault();

    const id = document.getElementById('edit-id').value;
    const nombres = document.getElementById('edit-nombres').value.trim();
    const email = document.getElementById('edit-email').value.trim();
    const rol = parseInt(document.getElementById('edit-rol').value);
    const activo = document.getElementById('edit-activo').checked;

    const alertModal = document.getElementById('edit-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Usuarios/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
            nombres,
            email,
            rol,
            activo
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al actualizar usuario'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-edit-usuario').style.display = 'none';
        showMainAlert(data.mensaje || 'Usuario actualizado correctamente.', 'success');
        buscarUsuarios();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Activar o desactivar usuario (PATCH /api/Usuarios/{id}/estado)
function cambiarEstadoUsuario(id, activo) {
    fetch(`${API_BASE_URL}/Usuarios/${id}/estado?activo=${activo}`, {
        method: 'PATCH',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al cambiar estado'); });
        }
        return response.json();
    })
    .then(data => {
        showMainAlert(data.mensaje || 'Estado de usuario actualizado.', 'success');
        buscarUsuarios();
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
    });
}

// Helpers
function formatRolLabel(rol) {
    const cleanRol = String(rol).toUpperCase();
    if (cleanRol === 'ADMIN' || cleanRol === '1') {
        return '<span class="badge badge-secondary" style="background-color: #e0e7ff; color: #4338ca;">Administrador</span>';
    } else if (cleanRol === 'VENDEDOR' || cleanRol === '2') {
        return '<span class="badge badge-secondary" style="background-color: #fef3c7; color: #92400e;">Bibliotecario u Operador</span>';
    } else {
        return '<span class="badge badge-secondary" style="background-color: #f3f4f6; color: #374151;">Invitado (Consulta)</span>';
    }
}

function showMainAlert(message, type) {
    const successAlert = document.getElementById('usuarios-success-alert');
    const dangerAlert = document.getElementById('usuarios-alert');
    
    successAlert.style.display = 'none';
    dangerAlert.style.display = 'none';

    if (type === 'success') {
        successAlert.textContent = message;
        successAlert.style.display = 'block';
        setTimeout(() => successAlert.style.display = 'none', 5000);
    } else {
        dangerAlert.textContent = message;
        dangerAlert.style.display = 'block';
        setTimeout(() => dangerAlert.style.display = 'none', 5000);
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
