// Lógica de Gestión de Clientes

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        buscarClientes();
        setupEventListeners();
    }
});

function setupEventListeners() {
    // Buscar
    document.getElementById('btn-buscar').addEventListener('click', buscarClientes);
    document.getElementById('filter-nombres').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') buscarClientes();
    });

    // Modal Crear: Abrir / Cerrar
    const modalCreate = document.getElementById('modal-create-cliente');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-cliente').reset();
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
    document.getElementById('form-create-cliente').addEventListener('submit', registrarCliente);

    // Modal Editar: Cerrar
    const modalEdit = document.getElementById('modal-edit-cliente');
    document.getElementById('btn-close-edit-modal').addEventListener('click', () => {
        modalEdit.style.display = 'none';
    });

    document.getElementById('btn-cancel-edit').addEventListener('click', () => {
        modalEdit.style.display = 'none';
    });

    // Modal Editar: Guardar (Submit)
    document.getElementById('form-edit-cliente').addEventListener('submit', guardarCambiosCliente);
}

// Cargar y Buscar Clientes (GET /api/Clientes)
function buscarClientes() {
    const nombres = document.getElementById('filter-nombres').value.trim();
    
    let url = `${API_BASE_URL}/Clientes`;
    if (nombres) {
        url += `?nombres=${encodeURIComponent(nombres)}`;
    }

    const tbody = document.getElementById('table-clientes');
    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando clientes...</td>
        </tr>
    `;

    fetch(url, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Error al consultar el listado de clientes');
        }
        return response.json();
    })
    .then(clientes => {
        tbody.innerHTML = '';

        if (clientes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No se encontraron clientes registrados.
                    </td>
                </tr>
            `;
            return;
        }

        clientes.forEach(c => {
            const tr = document.createElement('tr');
            
            tr.innerHTML = `
                <td>${escapeHtml(c.identificacion)}</td>
                <td><strong>${escapeHtml(c.nombres)}</strong></td>
                <td>${escapeHtml(c.email)}</td>
                <td>${escapeHtml(c.celular)}</td>
                <td>${formatDate(c.fechaNacimiento)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="abrirEditarModal('${c.identificacion}')">Editar</button>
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
                    No se pudieron cargar los clientes. Revisa la conexión con el servidor.
                </td>
            </tr>
        `;
    });
}

// Registrar Cliente (POST /api/Clientes)
function registrarCliente(e) {
    e.preventDefault();

    const identificacion = document.getElementById('new-identificacion').value.trim();
    const nombres = document.getElementById('new-nombres').value.trim();
    const email = document.getElementById('new-email').value.trim();
    const celular = document.getElementById('new-celular').value.trim();
    const fechaNacimiento = document.getElementById('new-fecha-nacimiento').value;

    const alertModal = document.getElementById('create-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Clientes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            identificacion,
            nombres,
            email,
            celular,
            fechaNacimiento
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.message || 'Error al registrar cliente. Verifica si el email o celular ya existen.'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-create-cliente').style.display = 'none';
        showMainAlert('Cliente registrado exitosamente.', 'success');
        buscarClientes();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Abrir Modal de Edición (GET /api/Clientes/{identificacion})
function abrirEditarModal(identificacion) {
    const alertModal = document.getElementById('edit-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Clientes/${identificacion}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('No se pudo obtener la información del cliente');
        }
        return response.json();
    })
    .then(c => {
        document.getElementById('edit-identificacion').value = c.identificacion;
        document.getElementById('edit-identificacion-display').value = c.identificacion;
        document.getElementById('edit-nombres').value = c.nombres;
        document.getElementById('edit-email').value = c.email;
        document.getElementById('edit-celular').value = c.celular;
        
        // Ajustar formato de fecha (YYYY-MM-DD)
        if (c.fechaNacimiento) {
            const dateOnly = c.fechaNacimiento.split('T')[0];
            document.getElementById('edit-fecha-nacimiento').value = dateOnly;
        }

        document.getElementById('modal-edit-cliente').style.display = 'flex';
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
    });
}

// Guardar Cambios (PUT /api/Clientes/{identificacion})
function guardarCambiosCliente(e) {
    e.preventDefault();

    const identificacion = document.getElementById('edit-identificacion').value;
    const nombres = document.getElementById('edit-nombres').value.trim();
    const email = document.getElementById('edit-email').value.trim();
    const celular = document.getElementById('edit-celular').value.trim();
    const fechaNacimiento = document.getElementById('edit-fecha-nacimiento').value;

    const alertModal = document.getElementById('edit-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Clientes/${identificacion}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
            nombres,
            email,
            celular,
            fechaNacimiento
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.message || 'Error al actualizar el cliente'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-edit-cliente').style.display = 'none';
        showMainAlert(data.message || 'Cliente actualizado correctamente.', 'success');
        buscarClientes();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Helpers
function formatDate(isoString) {
    if (!isoString) return '-';
    const parts = isoString.split('T')[0].split('-');
    if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoString;
}

function showMainAlert(message, type) {
    const successAlert = document.getElementById('clientes-success-alert');
    const dangerAlert = document.getElementById('clientes-alert');
    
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
