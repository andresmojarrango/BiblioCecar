// Lógica de Gestión de Ventas de Libros

let booksCached = [];
let clientsCached = [];
let inventoryCached = []; // Guardará { lote, libroId, stockDisponible }

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        buscarVentas();
        cargarFiltrosYDatosCreacion();
        setupEventListeners();
    }
});

function setupEventListeners() {
    // Buscar
    document.getElementById('btn-buscar').addEventListener('click', buscarVentas);

    // Modal Crear: Abrir / Cerrar
    const modalCreate = document.getElementById('modal-create-venta');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-venta').reset();
        document.getElementById('items-rows-container').innerHTML = '';
        document.getElementById('new-total-display').textContent = '$0';
        document.getElementById('create-modal-alert').style.display = 'none';
        
        // Recargar inventario para tener datos frescos
        cargarInventarioFrescos();
        
        // Agregar primer fila por defecto
        agregarFilaItem();
        
        modalCreate.style.display = 'flex';
    });

    document.getElementById('btn-close-create-modal').addEventListener('click', () => {
        modalCreate.style.display = 'none';
    });

    document.getElementById('btn-cancel-create').addEventListener('click', () => {
        modalCreate.style.display = 'none';
    });

    // Agregar fila
    document.getElementById('btn-add-item').addEventListener('click', () => {
        agregarFilaItem();
    });

    // Modal Crear: Registrar (Submit)
    document.getElementById('form-create-venta').addEventListener('submit', registrarVenta);

    // Modal Detalle: Cerrar
    const modalDetail = document.getElementById('modal-detail-venta');
    document.getElementById('btn-close-detail-modal').addEventListener('click', () => {
        modalDetail.style.display = 'none';
    });
    document.getElementById('btn-close-detail').addEventListener('click', () => {
        modalDetail.style.display = 'none';
    });
}

// Cargar filtros de libros, clientes e inventario en memoria
function cargarFiltrosYDatosCreacion() {
    // 1. Cargar Libros
    fetch(`${API_BASE_URL}/Libros`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => response.json())
    .then(libros => {
        booksCached = libros;
        
        // Rellenar filtro
        const filterLibro = document.getElementById('filter-libro');
        if (filterLibro) {
            filterLibro.innerHTML = '<option value="">Todos los Libros</option>';
            libros.forEach(b => {
                const opt = document.createElement('option');
                opt.value = b.id;
                opt.textContent = `${b.nombre} (Nivel ${b.nivel})`;
                filterLibro.appendChild(opt);
            });
        }
    })
    .catch(err => console.error('Error cargando libros para cache:', err));

    // 2. Cargar Clientes
    fetch(`${API_BASE_URL}/Clientes`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => response.json())
    .then(clientes => {
        clientsCached = clientes;
        
        const selectCliente = document.getElementById('new-cliente');
        if (selectCliente) {
            selectCliente.innerHTML = '<option value="">-- Seleccione Cliente --</option>';
            clientes.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.identificacion;
                opt.textContent = `${c.nombres} - ${c.identificacion}`;
                selectCliente.appendChild(opt);
            });
        }
    })
    .catch(err => console.error('Error cargando clientes para cache:', err));

    // 3. Cargar Inventario
    cargarInventarioFrescos();
}

function cargarInventarioFrescos() {
    fetch(`${API_BASE_URL}/Inventarios`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (response.ok) return response.json();
        return [];
    })
    .then(inventario => {
        inventoryCached = inventario;
    })
    .catch(err => console.error('Error cargando inventario para cache:', err));
}

// Cargar y Buscar Ventas (GET /api/Ventas)
function buscarVentas() {
    const desde = document.getElementById('filter-desde').value;
    const hasta = document.getElementById('filter-hasta').value;
    const cliente = document.getElementById('filter-cliente').value.trim();
    const libro = document.getElementById('filter-libro').value;

    let url = `${API_BASE_URL}/Ventas`;
    const params = [];
    if (desde) params.push(`desde=${encodeURIComponent(desde + 'T00:00:00')}`);
    if (hasta) params.push(`hasta=${encodeURIComponent(hasta + 'T23:59:59')}`);
    if (cliente) params.push(`cliente=${encodeURIComponent(cliente)}`);
    if (libro) params.push(`libro=${libro}`);

    if (params.length > 0) {
        url += `?${params.join('&')}`;
    }

    const tbody = document.getElementById('table-ventas');
    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando ventas...</td>
        </tr>
    `;

    fetch(url, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('Error al consultar el listado de ventas');
        return response.json();
    })
    .then(ventas => {
        tbody.innerHTML = '';

        if (ventas.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No se encontraron ventas registradas.
                    </td>
                </tr>
            `;
            return;
        }

        ventas.forEach(v => {
            const tr = document.createElement('tr');
            
            tr.innerHTML = `
                <td><strong>#${v.id}</strong></td>
                <td>${escapeHtml(v.numeroRecibo)}</td>
                <td>${escapeHtml(v.clienteNombre || `C.I. ${v.clienteId || v.clienteIdentificacion}`)}</td>
                <td style="font-weight: 600; color: var(--primary-color);">${formatCurrency(v.total)}</td>
                <td>${formatDateTime(v.fecha)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="verDetallesVenta(${v.id})">Ver Recibo</button>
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
                    No se pudieron cargar las ventas. Verifique su conexión con el servidor.
                </td>
            </tr>
        `;
    });
}

// Agregar fila de libro dinámica para registrar venta
function agregarFilaItem() {
    const container = document.getElementById('items-rows-container');
    const rowId = 'item-row-' + Date.now() + '-' + Math.floor(Math.random() * 100);
    
    const div = document.createElement('div');
    div.className = 'venta-item-row card';
    div.id = rowId;
    div.style.padding = '1rem';
    div.style.marginBottom = '0.75rem';
    div.style.display = 'grid';
    div.style.gridTemplateColumns = '2.5fr 1.5fr 1fr 1.5fr auto';
    div.style.gap = '0.75rem';
    div.style.alignItems = 'flex-end';

    // Rellenar opciones de libros
    let libroOptions = '<option value="">-- Seleccione Libro --</option>';
    booksCached.forEach(b => {
        libroOptions += `<option value="${b.id}">${b.nombre} (Nivel ${b.nivel} - ${formatCurrency(b.valorVentaPublico)})</option>`;
    });

    div.innerHTML = `
        <div class="form-group">
            <label>Libro</label>
            <select class="form-control select-libro-row" required>
                ${libroOptions}
            </select>
        </div>
        <div class="form-group">
            <label>Lote</label>
            <select class="form-control select-lote-row" required disabled>
                <option value="">-- Seleccione --</option>
            </select>
        </div>
        <div class="form-group">
            <label>Cant. (Max: <span class="max-stock-display">-</span>)</label>
            <input type="number" class="form-control input-cantidad-row" min="1" value="1" required disabled>
        </div>
        <div class="form-group">
            <label>Subtotal</label>
            <input type="text" class="form-control display-subtotal-row" value="$0" disabled style="font-weight:600;">
        </div>
        <div>
            <button type="button" class="btn btn-danger" onclick="eliminarFilaItem('${rowId}')" style="padding: 0.5rem 0.75rem;">
                &times;
            </button>
        </div>
    `;

    container.appendChild(div);

    // Eventos de la fila
    const selectLibro = div.querySelector('.select-libro-row');
    const selectLote = div.querySelector('.select-lote-row');
    const inputCantidad = div.querySelector('.input-cantidad-row');
    const subtotalDisplay = div.querySelector('.display-subtotal-row');
    const maxStockSpan = div.querySelector('.max-stock-display');

    selectLibro.addEventListener('change', () => {
        const libroId = parseInt(selectLibro.value);
        selectLote.innerHTML = '<option value="">-- Lote --</option>';
        selectLote.disabled = true;
        inputCantidad.disabled = true;
        inputCantidad.value = 1;
        subtotalDisplay.value = '$0';
        maxStockSpan.textContent = '-';

        if (!libroId) {
            calcularTotalVenta();
            return;
        }

        // Buscar lotes de este libro en inventario
        const lotesDisponibles = inventoryCached.filter(i => i.libroId === libroId && i.stockDisponible > 0);

        if (lotesDisponibles.length === 0) {
            selectLote.innerHTML = '<option value="">Sin stock</option>';
            calcularTotalVenta();
            return;
        }

        selectLote.disabled = false;
        lotesDisponibles.forEach(l => {
            const opt = document.createElement('option');
            opt.value = l.lote;
            opt.textContent = `Lote ${l.lote} (Disp: ${l.stockDisponible})`;
            opt.setAttribute('data-stock', l.stockDisponible);
            selectLote.appendChild(opt);
        });
    });

    selectLote.addEventListener('change', () => {
        const selectedOpt = selectLote.options[selectLote.selectedIndex];
        const stock = parseInt(selectedOpt.getAttribute('data-stock') || 0);

        if (!selectLote.value) {
            inputCantidad.disabled = true;
            maxStockSpan.textContent = '-';
            subtotalDisplay.value = '$0';
            calcularTotalVenta();
            return;
        }

        inputCantidad.disabled = false;
        inputCantidad.max = stock;
        maxStockSpan.textContent = stock;
        
        if (parseInt(inputCantidad.value) > stock) {
            inputCantidad.value = stock;
        }

        actualizarSubtotalFila(div);
    });

    inputCantidad.addEventListener('input', () => {
        const max = parseInt(inputCantidad.max || 0);
        if (parseInt(inputCantidad.value) > max) {
            inputCantidad.value = max;
        }
        if (parseInt(inputCantidad.value) < 1 || !inputCantidad.value) {
            inputCantidad.value = 1;
        }
        actualizarSubtotalFila(div);
    });
}

window.eliminarFilaItem = function(rowId) {
    const row = document.getElementById(rowId);
    if (row) {
        row.remove();
        calcularTotalVenta();
    }
}

function actualizarSubtotalFila(rowElement) {
    const selectLibro = rowElement.querySelector('.select-libro-row');
    const inputCantidad = rowElement.querySelector('.input-cantidad-row');
    const subtotalDisplay = rowElement.querySelector('.display-subtotal-row');

    const libroId = parseInt(selectLibro.value);
    const cantidad = parseInt(inputCantidad.value || 0);

    if (!libroId || cantidad <= 0) {
        subtotalDisplay.value = '$0';
        calcularTotalVenta();
        return;
    }

    const libro = booksCached.find(b => b.id === libroId);
    if (libro) {
        const subtotal = libro.valorVentaPublico * cantidad;
        subtotalDisplay.value = formatCurrency(subtotal);
        subtotalDisplay.setAttribute('data-value', subtotal);
    }
    
    calcularTotalVenta();
}

function calcularTotalVenta() {
    let total = 0;
    const subtotales = document.querySelectorAll('.display-subtotal-row');
    subtotales.forEach(s => {
        const val = parseFloat(s.getAttribute('data-value') || 0);
        total += val;
    });

    document.getElementById('new-total-display').textContent = formatCurrency(total);
}

// Registrar Venta (POST /api/Ventas)
function registrarVenta(e) {
    e.preventDefault();

    const identificacionCliente = document.getElementById('new-cliente').value;
    const numeroComprobante = document.getElementById('new-comprobante').value.trim();
    const observaciones = document.getElementById('new-observaciones').value.trim();
    
    const alertModal = document.getElementById('create-modal-alert');
    alertModal.style.display = 'none';

    const rows = document.querySelectorAll('.venta-item-row');
    const items = [];

    let hasValidationError = false;
    let validationMessage = '';

    rows.forEach(r => {
        const libroId = r.querySelector('.select-libro-row').value;
        const lote = r.querySelector('.select-lote-row').value;
        const cantidad = r.querySelector('.input-cantidad-row').value;

        if (!libroId || !lote || !cantidad) {
            hasValidationError = true;
            validationMessage = 'Por favor complete todos los campos de cada ítem de venta.';
            return;
        }

        items.push({
            libroId: parseInt(libroId),
            lote: parseInt(lote),
            cantidad: parseInt(cantidad)
        });
    });

    if (items.length === 0) {
        hasValidationError = true;
        validationMessage = 'Debe registrar al menos un libro en la venta.';
    }

    if (hasValidationError) {
        alertModal.textContent = validationMessage;
        alertModal.style.display = 'block';
        return;
    }

    fetch(`${API_BASE_URL}/Ventas`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            identificacionCliente,
            numeroComprobante,
            observaciones: observaciones || null,
            items
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.mensaje || 'Error al registrar la venta. Verifica el stock del lote.'); });
        }
        return response.json();
    })
    .then(data => {
        document.getElementById('modal-create-venta').style.display = 'none';
        showMainAlert('Venta registrada correctamente.', 'success');
        buscarVentas();
    })
    .catch(error => {
        alertModal.textContent = error.message;
        alertModal.style.display = 'block';
    });
}

// Ver Detalle Venta (Recibo) (GET /api/Ventas/{id})
function verDetallesVenta(id) {
    fetch(`${API_BASE_URL}/Ventas/${id}`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('No se pudo cargar el detalle de la venta');
        return response.json();
    })
    .then(v => {
        document.getElementById('det-comprobante').textContent = v.numeroRecibo;
        document.getElementById('det-fecha').textContent = formatDateTime(v.fecha);
        document.getElementById('det-cliente').textContent = v.clienteNombre || 'N/A';
        document.getElementById('det-cliente-id').textContent = v.clienteIdentificacion || 'N/A';
        document.getElementById('det-vendedor').textContent = v.usuarioId || 'N/A';
        document.getElementById('det-total').textContent = formatCurrency(v.total);
        document.getElementById('det-observaciones').textContent = v.observaciones || 'Sin observaciones';

        const tbody = document.getElementById('det-items-tbody');
        tbody.innerHTML = '';

        if (v.items && v.items.length > 0) {
            v.items.forEach(item => {
                const tr = document.createElement('tr');
                const libroTitle = item.libroNombre || `Libro ID: ${item.libroId}`;
                const sub = item.cantidad * item.precioUnitario;

                tr.innerHTML = `
                    <td style="padding: 0.25rem 0;">${escapeHtml(libroTitle)} (Lote ${item.lote})</td>
                    <td style="text-align: right; padding: 0.25rem 0;">${item.cantidad}</td>
                    <td style="text-align: right; padding: 0.25rem 0;">${formatCurrency(item.precioUnitario)}</td>
                    <td style="text-align: right; padding: 0.25rem 0;">${formatCurrency(sub)}</td>
                `;
                tbody.appendChild(tr);
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Sin ítems registrados</td></tr>';
        }

        document.getElementById('modal-detail-venta').style.display = 'flex';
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
    const successAlert = document.getElementById('ventas-success-alert');
    const dangerAlert = document.getElementById('ventas-alert');
    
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
