// Lógica de Gestión de Ingresos de Inventario

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        buscarIngresos();
        cargarLibrosFiltro();
        cargarLotesFiltro();
        setupEventListeners();
    }
});

function setupEventListeners() {
    // Buscar
    document.getElementById('btn-buscar').addEventListener('click', buscarIngresos);
    
    // Modal Crear: Abrir / Cerrar
    const modalCreate = document.getElementById('modal-create-ingreso');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-ingreso').reset();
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
    document.getElementById('form-create-ingreso').addEventListener('submit', registrarIngreso);

    // Modal Detalle: Cerrar
    const modalDetail = document.getElementById('modal-detail-ingreso');
    document.getElementById('btn-close-detail-modal').addEventListener('click', () => {
        modalDetail.style.display = 'none';
    });
    document.getElementById('btn-close-detail').addEventListener('click', () => {
        modalDetail.style.display = 'none';
    });

    // Selección de libro en modal: Llenar precios si el libro seleccionado ya existe
    document.getElementById('new-libro-id').addEventListener('change', (e) => {
        const libroId = e.target.value;
        if (libroId) {
            obtenerPreciosLibro(libroId);
        }
    });
}

// Cargar Libros en los Selects (GET /api/Libros)
function cargarLibrosFiltro() {
    fetch(`${API_BASE_URL}/Libros`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('Error al cargar libros');
        return response.json();
    })
    .then(libros => {
        const filterLibro = document.getElementById('filter-libro');
        const modalLibro = document.getElementById('new-libro-id');
        
        // Mantener opción vacía por defecto
        if (filterLibro) filterLibro.innerHTML = '<option value="">Todos los Libros</option>';
        if (modalLibro) modalLibro.innerHTML = '<option value="">-- Seleccione Libro --</option>';

        libros.forEach(b => {
            const optText = `${b.nombre} (Nivel ${b.nivel} - ${b.edicion} Ed.)`;
            
            if (filterLibro) {
                const optF = document.createElement('option');
                optF.value = b.id;
                optF.textContent = optText;
                filterLibro.appendChild(optF);
            }

            if (modalLibro) {
                const optM = document.createElement('option');
                optM.value = b.id;
                optM.textContent = optText;
                modalLibro.appendChild(optM);
            }
        });
    })
    .catch(error => console.error('Error cargando libros para selects:', error));
}

// Cargar Lotes en los Selects (GET /api/Lotes)
function cargarLotesFiltro() {
    fetch(`${API_BASE_URL}/Lotes`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('Error al cargar lotes');
        return response.json();
    })
    .then(lotes => {
        const filterLote = document.getElementById('filter-lote');
        const modalLote = document.getElementById('new-lote');

        if (filterLote) filterLote.innerHTML = '<option value="">Todos los Lotes</option>';
        if (modalLote) modalLote.innerHTML = '<option value="">-- Seleccione Lote --</option>';

        lotes.forEach(l => {
            const optText = `Lote ${l.codigo} ${l.actual ? '(Actual)' : ''}`;

            if (filterLote) {
                const optF = document.createElement('option');
                optF.value = l.codigo;
                optF.textContent = optText;
                filterLote.appendChild(optF);
            }

            if (modalLote) {
                const optM = document.createElement('option');
                optM.value = l.codigo;
                optM.textContent = optText;
                modalLote.appendChild(optM);
            }
        });
    })
    .catch(error => console.error('Error cargando lotes para selects:', error));
}

// Obtener precios por defecto al elegir libro
function obtenerPreciosLibro(libroId) {
    fetch(`${API_BASE_URL}/Libros/${libroId}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (response.ok) return response.json();
    })
    .then(b => {
        if (b) {
            document.getElementById('new-valor-compra').value = b.valorCompra;
            document.getElementById('new-valor-venta').value = b.valorVentaPublico;
        }
    })
    .catch(error => console.error('Error cargando datos del libro seleccionado:', error));
}

// Cargar y Buscar Ingresos (GET /api/Ingresos)
function buscarIngresos() {
    const desde = document.getElementById('filter-desde').value;
    const hasta = document.getElementById('filter-hasta').value;
    const lote = document.getElementById('filter-lote').value;
    const libroId = document.getElementById('filter-libro').value;

    let url = `${API_BASE_URL}/Ingresos`;
    const params = [];

    if (desde) params.push(`Desde=${encodeURIComponent(desde + 'T00:00:00')}`);
    if (hasta) params.push(`Hasta=${encodeURIComponent(hasta + 'T23:59:59')}`);
    if (lote) params.push(`Lote=${lote}`);
    if (libroId) params.push(`libroId=${libroId}`);

    if (params.length > 0) {
        url += `?${params.join('&')}`;
    }

    const tbody = document.getElementById('table-ingresos');
    tbody.innerHTML = `
        <tr>
            <td colspan="8" style="text-align: center; color: var(--text-muted);">Cargando ingresos...</td>
        </tr>
    `;

    fetch(url, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Error al consultar los ingresos de inventario');
        }
        return response.json();
    })
    .then(ingresos => {
        tbody.innerHTML = '';

        if (ingresos.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No se registraron ingresos en el rango o filtros seleccionados.
                    </td>
                </tr>
            `;
            return;
        }

        ingresos.forEach(i => {
            const tr = document.createElement('tr');
            
            const libroNombre = i.libro ? `${i.libro.nombre} (${i.libro.nivel})` : `ID Libro: ${i.libroId}`;

            tr.innerHTML = `
                <td><strong>#${i.id}</strong></td>
                <td>${escapeHtml(libroNombre)}</td>
                <td style="font-weight: 600;">+${i.unidades}</td>
                <td>Lote ${i.lote}</td>
                <td>${formatCurrency(i.valorCompra)}</td>
                <td>${formatCurrency(i.valorVentaPublico)}</td>
                <td>${formatDateTime(i.createdAt || i.fecha)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="verDetallesIngreso(${i.id})">Detalles</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        showMainAlert(error.message, 'danger');
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; color: var(--danger-color); padding: 2rem; font-weight: 500;">
                    No se pudieron cargar los ingresos de inventario. Verifique su conexión con el servidor.
                </td>
            </tr>
        `;
    });
}

// Registrar Ingreso (POST /api/Ingresos)
function registrarIngreso(e) {
    e.preventDefault();

    const libroId = parseInt(document.getElementById('new-libro-id').value);
    const unidades = parseInt(document.getElementById('new-unidades').value);
    const lote = parseInt(document.getElementById('new-lote').value);
    const valorCompra = parseFloat(document.getElementById('new-valor-compra').value);
    const valorVentaPublico = parseFloat(document.getElementById('new-valor-venta').value);

    const alertModal = document.getElementById('create-modal-alert');
    alertModal.style.display = 'none';

    fetch(`${API_BASE_URL}/Ingresos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            libroId,
            unidades,
            lote,
            valorCompra,
            valorVentaPublico
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al registrar el ingreso'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-create-ingreso').style.display = 'none';
        showMainAlert('Ingreso de inventario registrado correctamente.', 'success');
        buscarIngresos();
        cargarLibrosFiltro();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Ver Detalles de Ingreso (GET /api/Ingresos/{id})
function verDetallesIngreso(id) {
    fetch(`${API_BASE_URL}/Ingresos/${id}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('No se pudo cargar el detalle del ingreso');
        return response.json();
    })
    .then(i => {
        const detailDiv = document.getElementById('detail-content');
        const libroNombre = i.libro ? `${i.libro.nombre} (${i.libro.nivel} - ${i.libro.edicion} Ed.)` : `ID Libro: ${i.libroId}`;
        
        detailDiv.innerHTML = `
            <div class="form-group" style="grid-column: span 2;">
                <label>Libro Abastecido</label>
                <div style="font-size: 1.1rem; font-weight: 700;">${escapeHtml(libroNombre)}</div>
            </div>
            <div class="form-group">
                <label>Unidades Ingresadas</label>
                <div style="font-size: 1.25rem; font-weight: 700; color: var(--success-color);">+${i.unidades} unidades</div>
            </div>
            <div class="form-group">
                <label>Lote Asignado</label>
                <div style="font-weight: 500;">Lote ${i.lote}</div>
            </div>
            <div class="form-group">
                <label>Valor Compra Unitario</label>
                <div style="font-weight: 500;">${formatCurrency(i.valorCompra)}</div>
            </div>
            <div class="form-group">
                <label>Valor Venta Público Unitario</label>
                <div style="font-weight: 500;">${formatCurrency(i.valorVentaPublico)}</div>
            </div>
            <div class="form-group" style="grid-column: span 2;">
                <label>Fecha y Hora del Registro</label>
                <div style="font-weight: 500;">${formatDateTime(i.createdAt || i.fecha)}</div>
            </div>
        `;
        document.getElementById('modal-detail-ingreso').style.display = 'flex';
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

function formatDateTime(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    return date.toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showMainAlert(message, type) {
    const successAlert = document.getElementById('ingresos-success-alert');
    const dangerAlert = document.getElementById('ingresos-alert');
    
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
