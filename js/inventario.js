// Lógica de Gestión de Inventario

document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem('token')) {
        cargarStockGeneral();
        cargarLotesDropdown();
        setupEventListeners();
    }
});

function setupEventListeners() {
    const tabGeneral = document.getElementById('tab-stock-general');
    const tabLote = document.getElementById('tab-lote-detalles');
    const secGeneral = document.getElementById('section-stock-general');
    const secLote = document.getElementById('section-lote-detalles');

    // Cambiar de Pestaña: Stock General
    tabGeneral.addEventListener('click', () => {
        tabGeneral.className = 'btn btn-primary';
        tabLote.className = 'btn btn-secondary';
        secGeneral.style.display = 'block';
        secLote.style.display = 'none';
        cargarStockGeneral();
    });

    // Cambiar de Pestaña: Detalles por Lote
    tabLote.addEventListener('click', () => {
        tabGeneral.className = 'btn btn-secondary';
        tabLote.className = 'btn btn-primary';
        secGeneral.style.display = 'none';
        secLote.style.display = 'block';
        
        // Cargar por primera vez si no se ha buscado
        const tbody = document.getElementById('table-lote-detalles');
        if (tbody.children.length === 1 && tbody.children[0].innerText.includes('Seleccione')) {
            consultarInventarioPorLote();
        }
    });

    // Botón Buscar por Lote
    document.getElementById('btn-buscar-lote').addEventListener('click', consultarInventarioPorLote);
}

// Cargar Lotes en el Selector (GET /api/Lotes)
function cargarLotesDropdown() {
    fetch(`${API_BASE_URL}/Lotes`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) throw new Error('Error al cargar lotes');
        return response.json();
    })
    .then(lotes => {
        const select = document.getElementById('select-lote-query');
        select.innerHTML = '<option value="">-- Todos los lotes --</option>';

        lotes.forEach(l => {
            const opt = document.createElement('option');
            opt.value = l.codigo;
            opt.textContent = `Lote ${l.codigo} ${l.actual ? '(Actual)' : ''}`;
            select.appendChild(opt);
        });
    })
    .catch(error => console.error('Error cargando lotes para filtro de inventario:', error));
}

// Cargar Stock General (GET /api/Inventarios/stock)
function cargarStockGeneral() {
    const tbody = document.getElementById('table-stock-general');

    if (localStorage.getItem('token') === 'mock-guest-token') {
        cargarStockGeneralSimulado();
        return;
    }

    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando stock general...</td>
        </tr>
    `;

    fetch(`${API_BASE_URL}/Inventarios/stock`, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Error al obtener el stock general');
        }
        return response.json();
    })
    .then(stocks => {
        tbody.innerHTML = '';

        if (stocks.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No hay stock registrado en el sistema.
                    </td>
                </tr>
            `;
            return;
        }

        stocks.forEach(s => {
            const tr = document.createElement('tr');
            
            // Si el backend devuelve campos tipo Libro, mapeamos
            const libroId = s.libroId || '-';
            const libroNombre = s.libroNombre || s.nombre || 'Libro Desconocido';
            const nivel = s.nivel || '-';
            const tipoLabel = s.tipo === 1 ? "Student's Book" : s.tipo === 2 ? "Workbook" : '-';
            const edicion = s.edicion || '-';
            
            const stockTotal = s.stockDisponible ?? s.stockTotal ?? 0;
            const stockStyle = stockTotal <= 5 ? 'color: var(--danger-color); font-weight: 700;' : 'font-weight: 600;';

            tr.innerHTML = `
                <td>#${libroId}</td>
                <td><strong>${escapeHtml(libroNombre)}</strong></td>
                <td>${escapeHtml(nivel)}</td>
                <td>${tipoLabel}</td>
                <td>${escapeHtml(edicion)}</td>
                <td style="${stockStyle}">${stockTotal} u.</td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        showError('Backend fuera de línea. Cargando existencias generales simuladas de demostración.');
        cargarStockGeneralSimulado();
    });
}

// Consultar Stock por Lote (GET /api/Inventarios?lote=...)
function consultarInventarioPorLote() {
    const lote = document.getElementById('select-lote-query').value;
    const tbody = document.getElementById('table-lote-detalles');

    if (localStorage.getItem('token') === 'mock-guest-token') {
        consultarInventarioPorLoteSimulado(lote);
        return;
    }
    
    let url = `${API_BASE_URL}/Inventarios`;
    if (lote) {
        url += `?lote=${lote}`;
    }

    tbody.innerHTML = `
        <tr>
            <td colspan="5" style="text-align: center; color: var(--text-muted);">Consultando lotes...</td>
        </tr>
    `;

    fetch(url, {
        method: 'GET',
        headers: getHeaders()
    })
    .then(response => {
        if (!response.ok) {
            if (response.status === 404) {
                return []; // No hay resultados, devolver lista vacía para limpiar tabla
            }
            throw new Error('Error al obtener inventario por lote');
        }
        return response.json();
    })
    .then(inventarios => {
        tbody.innerHTML = '';

        if (inventarios.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No existen registros de stock para el lote o criterio seleccionado.
                    </td>
                </tr>
            `;
            return;
        }

        inventarios.forEach(inv => {
            const tr = document.createElement('tr');
            
            const libroNombre = inv.libroNombre || (inv.libro ? inv.libro.nombre : `Libro ID: ${inv.libroId}`);
            const nivel = inv.nivel || (inv.libro ? inv.libro.nivel : '-');
            const tipoLabel = inv.tipo === 1 ? "Student's Book" : inv.tipo === 2 ? "Workbook" : '-';
            const stockDisp = inv.stockDisponible ?? 0;
            const stockStyle = stockDisp <= 5 ? 'color: var(--danger-color); font-weight: 700;' : 'font-weight: 600;';

            tr.innerHTML = `
                <td><strong>Lote ${inv.lote}</strong></td>
                <td>${escapeHtml(libroNombre)}</td>
                <td>${escapeHtml(nivel)}</td>
                <td>${tipoLabel}</td>
                <td style="${stockStyle}">${stockDisp} u.</td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        showError('Backend fuera de línea. Cargando existencias por lote simuladas de demostración.');
        consultarInventarioPorLoteSimulado(lote);
    });
}

// Datos simulados de inventario offline
const MOCK_STOCK_GENERAL = [
    { libroId: 101, libroNombre: "English File Third Edition A1-A2", nivel: "A1-A2", tipo: 1, edicion: "Third Edition", stockDisponible: 18 },
    { libroId: 102, libroNombre: "English File Third Edition B1-B2", nivel: "B1-B2", tipo: 2, edicion: "Third Edition", stockDisponible: 4 },
    { libroId: 103, libroNombre: "Cambridge English Empower C1", nivel: "C1", tipo: 1, edicion: "First Edition", stockDisponible: 12 },
    { libroId: 104, libroNombre: "Interchange Level 3 Workbook", nivel: "B1", tipo: 2, edicion: "Fifth Edition", stockDisponible: 25 }
];

const MOCK_STOCK_LOTE = [
    { lote: 202601, libroNombre: "English File Third Edition A1-A2", nivel: "A1-A2", tipo: 1, stockDisponible: 18 },
    { lote: 202601, libroNombre: "English File Third Edition B1-B2", nivel: "B1-B2", tipo: 2, stockDisponible: 4 },
    { lote: 202602, libroNombre: "Cambridge English Empower C1", nivel: "C1", tipo: 1, stockDisponible: 12 },
    { lote: 202602, libroNombre: "Interchange Level 3 Workbook", nivel: "B1", tipo: 2, stockDisponible: 25 }
];

function cargarStockGeneralSimulado() {
    const tbody = document.getElementById('table-stock-general');
    tbody.innerHTML = '';

    MOCK_STOCK_GENERAL.forEach(s => {
        const tr = document.createElement('tr');
        const tipoLabel = s.tipo === 1 ? "Student's Book" : "Workbook";
        const stockStyle = s.stockDisponible <= 5 ? 'color: var(--danger-color); font-weight: 700;' : 'font-weight: 600;';

        tr.innerHTML = `
            <td>#${s.libroId}</td>
            <td><strong>${escapeHtml(s.libroNombre)}</strong></td>
            <td>${escapeHtml(s.nivel)}</td>
            <td>${tipoLabel}</td>
            <td>${escapeHtml(s.edicion)}</td>
            <td style="${stockStyle}">${s.stockDisponible} u.</td>
        `;
        tbody.appendChild(tr);
    });
}

function consultarInventarioPorLoteSimulado(loteFiltro) {
    const tbody = document.getElementById('table-lote-detalles');
    tbody.innerHTML = '';

    let filtrados = MOCK_STOCK_LOTE;
    if (loteFiltro) {
        filtrados = MOCK_STOCK_LOTE.filter(x => x.lote === parseInt(loteFiltro));
    }

    if (filtrados.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                    No existen registros simulados para el lote seleccionado.
                </td>
            </tr>
        `;
        return;
    }

    filtrados.forEach(inv => {
        const tr = document.createElement('tr');
        const tipoLabel = inv.tipo === 1 ? "Student's Book" : "Workbook";
        const stockStyle = inv.stockDisponible <= 5 ? 'color: var(--danger-color); font-weight: 700;' : 'font-weight: 600;';

        tr.innerHTML = `
            <td><strong>Lote ${inv.lote}</strong></td>
            <td>${escapeHtml(inv.libroNombre)}</td>
            <td>${escapeHtml(inv.nivel)}</td>
            <td>${tipoLabel}</td>
            <td style="${stockStyle}">${inv.stockDisponible} u.</td>
        `;
        tbody.appendChild(tr);
    });
}

function showError(message) {
    const alertBox = document.getElementById('inventario-alert');
    if (alertBox) {
        alertBox.textContent = message;
        alertBox.style.display = 'block';
        setTimeout(() => alertBox.style.display = 'none', 5000);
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
