// Lógica del Panel de Control Principal (Dashboard)

document.addEventListener('DOMContentLoaded', () => {
    // Solo cargar datos si el token existe (el script auth.js ya hace la redirección si no hay sesión)
    if (localStorage.getItem('token')) {
        loadDashboardData();
        setupTodayBadge();
    }
});

function setupTodayBadge() {
    const today = new Date();
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    const badge = document.getElementById('today-date-badge');
    if (badge) {
        badge.textContent = today.toLocaleDateString('es-ES', options);
    }
}

function loadDashboardData() {
    fetch(`${API_BASE_URL}/Dashboard`, {
        method: 'GET',
        headers: getHeaders() // de auth.js
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('No se pudo cargar la información del panel');
        }
        return response.json();
    })
    .then(data => {
        // Rellenar indicadores
        document.getElementById('val-total-libros').textContent = data.totalLibros;
        document.getElementById('val-total-clientes').textContent = data.totalClientes;
        document.getElementById('val-cant-ventas').textContent = data.cantVentasMes;
        document.getElementById('val-total-ventas').textContent = formatCurrency(data.totalVentasMes);

        // Rellenar ventas del día
        const tbody = document.getElementById('table-ventas-hoy');
        tbody.innerHTML = '';

        if (!data.ventasHoy || data.ventasHoy.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                        No se han registrado ventas hoy.
                    </td>
                </tr>
            `;
            return;
        }

        data.ventasHoy.forEach(venta => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${escapeHtml(venta.numeroRecibo)}</strong></td>
                <td style="font-weight: 600; color: var(--success-color);">${formatCurrency(venta.total)}</td>
                <td>${formatDateTime(venta.fecha)}</td>
            `;
            tbody.appendChild(tr);
        });
    })
    .catch(error => {
        console.error('Error cargando el dashboard:', error);
        // Mostrar error en los indicadores
        const fields = ['val-total-libros', 'val-total-clientes', 'val-cant-ventas', 'val-total-ventas'];
        fields.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = 'Error';
        });
        
        const tbody = document.getElementById('table-ventas-hoy');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; color: var(--danger-color); padding: 2rem; font-weight: 500;">
                        Ocurrió un error al cargar las ventas del día. Revisa la conexión con el servidor.
                    </td>
                </tr>
            `;
        }
    });
}

// Helpers para formatear datos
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

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
