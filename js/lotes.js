// Lógica de Gestión de Lotes

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        cargarLotes();
        setupEventListeners();
    }
});

function setupEventListeners() {
    document.getElementById('form-create-lote').addEventListener('submit', registrarLote);
}

// Cargar y listar lotes (GET /api/Lotes)
function cargarLotes() {
    const tbody = document.getElementById('table-lotes');
    tbody.innerHTML = `
        <tr>
            <td colspan="2" style="text-align: center; color: var(--text-muted);">Cargando lotes...</td>
        </tr>
    `;

    fetch(`${API_BASE_URL}/Lotes`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('Error al obtener el listado de lotes');
        return response.json();
    })
    .then(lotes => {
        tbody.innerHTML = '';

        if (lotes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="2" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No hay lotes registrados en el sistema.
                    </td>
                </tr>
            `;
            return;
        }

        lotes.forEach(l => {
            const tr = document.createElement('tr');
            
            const statusBadge = l.actual 
                ? '<span class="badge badge-success">Lote Actual</span>' 
                : '<span class="badge badge-secondary">Disponible</span>';

            tr.innerHTML = `
                <td><strong>Lote ${escapeHtml(l.codigo)}</strong></td>
                <td>${statusBadge}</td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
        tbody.innerHTML = `
            <tr>
                <td colspan="2" style="text-align: center; color: var(--danger-color); padding: 2rem; font-weight: 500;">
                    No se pudieron cargar los lotes. Verifique la sesión.
                </td>
            </tr>
        `;
    });
}

// Registrar Lote (POST /api/Lotes)
function registrarLote(e) {
    e.preventDefault();

    const loteCodigo = document.getElementById('new-lote-codigo').value.trim();
    const alertBox = document.getElementById('lotes-alert');
    const successBox = document.getElementById('lotes-success-alert');

    alertBox.style.display = 'none';
    successBox.style.display = 'none';

    fetch(`${API_BASE_URL}/Lotes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(loteCodigo) 
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'No se pudo crear el lote. Verifique que no exista.'); });
        }
        return response.json();
    })
    .then(data => {
        successBox.textContent = `Lote ${loteCodigo} registrado exitosamente.`;
        successBox.style.display = 'block';
        document.getElementById('form-create-lote').reset();
        cargarLotes();
    })
    .catch(error => {
        alertBox.textContent = error.message;
        alertBox.style.display = 'block';
    });
}

function showMainAlert(message, type) {
    const successAlert = document.getElementById('lotes-success-alert');
    const dangerAlert = document.getElementById('lotes-alert');
    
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
