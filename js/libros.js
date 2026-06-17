// Lógica de Gestión de Libros

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        buscarLibros();
        cargarLotesSelect();
        setupEventListeners();
        checkPermissions();
    }
});

let userRole = '';

function checkPermissions() {
    const usuarioJson = localStorage.getItem('usuario');
    if (usuarioJson) {
        const usuario = JSON.parse(usuarioJson);
        userRole = String(usuario.rol).toUpperCase();
        
        // Solo Admin o Vendedor pueden registrar libros
        if (userRole === 'ADMIN' || userRole === '1' || userRole === 'VENDEDOR' || userRole === '2') {
            document.getElementById('btn-open-create-modal').style.display = 'inline-flex';
        }
    }
}

function setupEventListeners() {
    // Buscar
    document.getElementById('btn-buscar').addEventListener('click', buscarLibros);
    
    // Enter key shortcuts
    ['filter-nombre', 'filter-nivel', 'filter-edicion'].forEach(id => {
        document.getElementById(id).addEventListener('keypress', (e) => {
            if (e.key === 'Enter') buscarLibros();
        });
    });
    document.getElementById('filter-tipo').addEventListener('change', buscarLibros);

    // Modal Crear: Abrir / Cerrar
    const modalCreate = document.getElementById('modal-create-libro');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-libro').reset();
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
    document.getElementById('form-create-libro').addEventListener('submit', registrarLibro);

    // Modal Editar: Cerrar
    const modalEdit = document.getElementById('modal-edit-libro');
    document.getElementById('btn-close-edit-modal').addEventListener('click', () => {
        modalEdit.style.display = 'none';
    });

    document.getElementById('btn-cancel-edit').addEventListener('click', () => {
        modalEdit.style.display = 'none';
    });

    // Modal Editar: Guardar (Submit)
    document.getElementById('form-edit-libro').addEventListener('submit', guardarCambiosLibro);

    // Modal Detalle: Cerrar
    const modalDetail = document.getElementById('modal-detail-libro');
    document.getElementById('btn-close-detail-modal').addEventListener('click', () => {
        modalDetail.style.display = 'none';
    });
    document.getElementById('btn-close-detail').addEventListener('click', () => {
        modalDetail.style.display = 'none';
    });
}

// Cargar Lotes para el Selector de Creación (GET /api/Lotes)
function cargarLotesSelect() {
    fetch(`${API_BASE_URL}/Lotes`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('No se pudieron obtener los lotes');
        return response.json();
    })
    .then(lotes => {
        const select = document.getElementById('new-lote');
        select.innerHTML = '<option value="">-- Seleccione Lote --</option>';
        
        lotes.forEach(l => {
            const opt = document.createElement('option');
            opt.value = l.codigo;
            opt.textContent = `Lote ${l.codigo} ${l.actual ? '(Actual)' : ''}`;
            select.appendChild(opt);
        });
    })
    .catch(error => {
        console.error('Error cargando lotes:', error);
        const select = document.getElementById('new-lote');
        if (select) select.innerHTML = '<option value="">Error al cargar lotes</option>';
    });
}

// Cargar y Buscar Libros (GET /api/Libros)
function buscarLibros() {
    const nombre = document.getElementById('filter-nombre').value.trim();
    const nivel = document.getElementById('filter-nivel').value.trim();
    const tipo = document.getElementById('filter-tipo').value;
    const edicion = document.getElementById('filter-edicion').value.trim();

    const tbody = document.getElementById('table-libros');

    // Fallback si es sesión de invitado simulada
    if (localStorage.getItem('token') === 'mock-guest-token') {
        cargarLibrosSimulados(nombre, nivel, tipo, edicion);
        return;
    }

    let url = `${API_BASE_URL}/Libros`;
    const params = [];
    if (nombre) params.push(`Nombre=${encodeURIComponent(nombre)}`);
    if (nivel) params.push(`Nivel=${encodeURIComponent(nivel)}`);
    if (tipo) params.push(`Tipo=${tipo}`);
    if (edicion) params.push(`Edicion=${encodeURIComponent(edicion)}`);
    
    if (params.length > 0) {
        url += `?${params.join('&')}`;
    }

    tbody.innerHTML = `
        <tr>
            <td colspan="7" style="text-align: center; color: var(--text-muted);">Cargando catálogo...</td>
        </tr>
    `;

    fetch(url, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Error al consultar el catálogo de libros');
        }
        return response.json();
    })
    .then(libros => {
        tbody.innerHTML = '';

        if (libros.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No se encontraron libros en el catálogo.
                    </td>
                </tr>
            `;
            return;
        }

        const isWritable = (userRole === 'ADMIN' || userRole === '1' || userRole === 'VENDEDOR' || userRole === '2');

        libros.forEach(b => {
            const tr = document.createElement('tr');
            
            const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";
            const stockStyle = b.unidades <= 5 ? 'color: var(--danger-color); font-weight: 600;' : '';

            // Construir acciones
            let actions = `<button class="btn btn-secondary btn-sm" onclick="verDetallesLibro(${b.id})">Detalles</button>`;
            if (isWritable) {
                actions += ` <button class="btn btn-primary btn-sm" onclick="abrirEditarModal(${b.id})">Editar</button>`;
            }

            tr.innerHTML = `
                <td><strong>${escapeHtml(b.nombre)}</strong></td>
                <td>${escapeHtml(b.nivel)}</td>
                <td>${tipoLabel}</td>
                <td>${escapeHtml(b.edicion)}</td>
                <td style="${stockStyle}">${b.unidades}</td>
                <td style="font-weight: 500;">${formatCurrency(b.valorVentaPublico)}</td>
                <td>
                    <div style="display: flex; gap: 0.375rem;">
                        ${actions}
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        // En lugar de fallar, cargamos simulados si el backend no responde, notificando
        showMainAlert('Backend fuera de línea. Cargando catálogo simulado de demostración.', 'danger');
        cargarLibrosSimulados(nombre, nivel, tipo, edicion, true);
    });
}

// Catálogo de libros de simulación para demostración offline
const MOCK_BOOKS = [
    { id: 101, nombre: "English File Third Edition A1-A2", nivel: "A1-A2", tipo: 1, edicion: "Third Edition", unidades: 18, valorCompra: 55000, valorVentaPublico: 85000, lote: 202601 },
    { id: 102, nombre: "English File Third Edition B1-B2", nivel: "B1-B2", tipo: 2, edicion: "Third Edition", unidades: 4, valorCompra: 45000, valorVentaPublico: 75000, lote: 202601 },
    { id: 103, nombre: "Cambridge English Empower C1", nivel: "C1", tipo: 1, edicion: "First Edition", unidades: 12, valorCompra: 90000, valorVentaPublico: 130000, lote: 202602 },
    { id: 104, nombre: "Interchange Level 3 Workbook", nivel: "B1", tipo: 2, edicion: "Fifth Edition", unidades: 25, valorCompra: 50000, valorVentaPublico: 80000, lote: 202602 }
];

function cargarLibrosSimulados(nombreFilter, nivelFilter, tipoFilter, edicionFilter, isOffline = false) {
    const tbody = document.getElementById('table-libros');
    tbody.innerHTML = '';

    // Filtrar en memoria
    let librosFiltrados = MOCK_BOOKS.filter(b => {
        if (nombreFilter && !b.nombre.toLowerCase().includes(nombreFilter.toLowerCase())) return false;
        if (nivelFilter && !b.nivel.toLowerCase().includes(nivelFilter.toLowerCase())) return false;
        if (tipoFilter && b.tipo !== parseInt(tipoFilter)) return false;
        if (edicionFilter && !b.edicion.toLowerCase().includes(edicionFilter.toLowerCase())) return false;
        return true;
    });

    if (librosFiltrados.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                    No se encontraron libros simulados en el catálogo.
                </td>
            </tr>
        `;
        return;
    }

    librosFiltrados.forEach(b => {
        const tr = document.createElement('tr');
        const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";
        const stockStyle = b.unidades <= 5 ? 'color: var(--danger-color); font-weight: 600;' : '';

        // En modo simulado, permitimos ver detalles
        let actions = `<button class="btn btn-secondary btn-sm" onclick="verDetalleSimulado(${b.id})">Detalles</button>`;
        
        // Si no está en sesión de invitado (ej. admin con backend caído), permitimos simular edición
        const isWritable = (userRole === 'ADMIN' || userRole === '1' || userRole === 'VENDEDOR' || userRole === '2');
        if (isWritable && !isOffline) {
            actions += ` <button class="btn btn-primary btn-sm" disabled title="No disponible en modo offline">Editar</button>`;
        }

        tr.innerHTML = `
            <td><strong>${escapeHtml(b.nombre)}</strong></td>
            <td>${escapeHtml(b.nivel)}</td>
            <td>${tipoLabel}</td>
            <td>${escapeHtml(b.edicion)}</td>
            <td style="${stockStyle}">${b.unidades}</td>
            <td style="font-weight: 500;">${formatCurrency(b.valorVentaPublico)}</td>
            <td>
                <div style="display: flex; gap: 0.375rem;">
                    ${actions}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.verDetalleSimulado = function(id) {
    const b = MOCK_BOOKS.find(x => x.id === id);
    if (!b) return;

    const detailDiv = document.getElementById('detail-content');
    const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";
    
    detailDiv.innerHTML = `
        <div class="form-group" style="grid-column: span 2;">
            <label>Nombre del Libro (Simulado)</label>
            <div style="font-size: 1.1rem; font-weight: 700;">${escapeHtml(b.nombre)}</div>
        </div>
        <div class="form-group">
            <label>Nivel</label>
            <div style="font-weight: 500;">${escapeHtml(b.nivel)}</div>
        </div>
        <div class="form-group">
            <label>Tipo</label>
            <div style="font-weight: 500;">${tipoLabel}</div>
        </div>
        <div class="form-group">
            <label>Edición</label>
            <div style="font-weight: 500;">${escapeHtml(b.edicion)}</div>
        </div>
        <div class="form-group">
            <label>Lote Inicial</label>
            <div style="font-weight: 500;">Lote ${b.lote}</div>
        </div>
        <div class="form-group">
            <label>Stock Disponible</label>
            <div style="font-size: 1.25rem; font-weight: 700; color: ${b.unidades <= 5 ? 'var(--danger-color)' : 'var(--success-color)'}">${b.unidades} unidades</div>
        </div>
        <div class="form-group">
            <label>Valor de Compra</label>
            <div style="font-weight: 500;">${formatCurrency(b.valorCompra)}</div>
        </div>
        <div class="form-group">
            <label>Valor Venta al Público</label>
            <div style="font-size: 1.1rem; font-weight: 600; color: var(--primary-color);">${formatCurrency(b.valorVentaPublico)}</div>
        </div>
    `;
    document.getElementById('modal-detail-libro').style.display = 'flex';
}

// Registrar Libro (POST /api/Libros)
function registrarLibro(e) {
    e.preventDefault();

    const nombre = document.getElementById('new-nombre').value.trim();
    const nivel = document.getElementById('new-nivel').value.trim();
    const tipo = parseInt(document.getElementById('new-tipo').value);
    const edicion = document.getElementById('new-edicion').value.trim();
    const unidades = parseInt(document.getElementById('new-unidades').value);
    const lote = parseInt(document.getElementById('new-lote').value);
    const valorCompra = parseFloat(document.getElementById('new-valor-compra').value);
    const valorVentaPublico = parseFloat(document.getElementById('new-valor-venta').value);

    const alertModal = document.getElementById('create-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Libros`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            nombre,
            nivel,
            tipo,
            edicion,
            unidades,
            lote,
            valorCompra,
            valorVentaPublico
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al registrar el libro. Verifica si ya existe con esos atributos.'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-create-libro').style.display = 'none';
        showMainAlert(data.message || 'Libro registrado de forma exitosa.', 'success');
        buscarLibros();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Abrir Modal de Edición (GET /api/Libros/{id})
function abrirEditarModal(id) {
    const alertModal = document.getElementById('edit-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Libros/${id}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('No se pudo cargar el detalle del libro');
        return response.json();
    })
    .then(b => {
        document.getElementById('edit-id').value = b.id;
        document.getElementById('edit-nombre').value = b.nombre;
        document.getElementById('edit-nivel').value = b.nivel;
        document.getElementById('edit-tipo').value = b.tipo;
        document.getElementById('edit-edicion').value = b.edicion;

        document.getElementById('modal-edit-libro').style.display = 'flex';
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
    });
}

// Guardar Cambios (PUT /api/Libros/{id})
function guardarCambiosLibro(e) {
    e.preventDefault();

    const id = document.getElementById('edit-id').value;
    const nombre = document.getElementById('edit-nombre').value.trim();
    const nivel = document.getElementById('edit-nivel').value.trim();
    const tipo = parseInt(document.getElementById('edit-tipo').value);
    const edicion = document.getElementById('edit-edicion').value.trim();

    const alertModal = document.getElementById('edit-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Libros/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
            nombre,
            nivel,
            tipo,
            edicion
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al actualizar el libro'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-edit-libro').style.display = 'none';
        showMainAlert(data.mensaje || 'Libro actualizado correctamente.', 'success');
        buscarLibros();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Ver Detalles Completos (GET /api/Libros/{id})
function verDetallesLibro(id) {
    fetch(`${API_BASE_URL}/Libros/${id}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('No se pudo cargar el detalle del libro');
        return response.json();
    })
    .then(b => {
        const detailDiv = document.getElementById('detail-content');
        const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";
        
        detailDiv.innerHTML = `
            <div class="form-group" style="grid-column: span 2;">
                <label>Nombre del Libro</label>
                <div style="font-size: 1.1rem; font-weight: 700;">${escapeHtml(b.nombre)}</div>
            </div>
            <div class="form-group">
                <label>Nivel</label>
                <div style="font-weight: 500;">${escapeHtml(b.nivel)}</div>
            </div>
            <div class="form-group">
                <label>Tipo</label>
                <div style="font-weight: 500;">${tipoLabel}</div>
            </div>
            <div class="form-group">
                <label>Edición</label>
                <div style="font-weight: 500;">${escapeHtml(b.edicion)}</div>
            </div>
            <div class="form-group">
                <label>Lote Inicial</label>
                <div style="font-weight: 500;">Lote ${b.lote}</div>
            </div>
            <div class="form-group">
                <label>Stock Disponible</label>
                <div style="font-size: 1.25rem; font-weight: 700; color: ${b.unidades <= 5 ? 'var(--danger-color)' : 'var(--success-color)'}">${b.unidades} unidades</div>
            </div>
            <div class="form-group">
                <label>Valor de Compra</label>
                <div style="font-weight: 500;">${formatCurrency(b.valorCompra)}</div>
            </div>
            <div class="form-group">
                <label>Valor Venta al Público</label>
                <div style="font-size: 1.1rem; font-weight: 600; color: var(--primary-color);">${formatCurrency(b.valorVentaPublico)}</div>
            </div>
        `;
        document.getElementById('modal-detail-libro').style.display = 'flex';
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
    });
}

// Helpers
function formatCurrency(value) {
    if (value === null || value === undefined) return '$0.00';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0
    }).format(value);
}

function showMainAlert(message, type) {
    const successAlert = document.getElementById('libros-success-alert');
    const dangerAlert = document.getElementById('libros-alert');
    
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
