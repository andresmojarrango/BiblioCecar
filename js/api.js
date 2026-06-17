// Configuración global de la API - BiblioCECAR
const API_BASE_URL = 'http://localhost:8080/api';

// Helper para obtener cabeceras con token JWT
function getHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// --- Autenticación ---
function apiLogin(email, password) {
    return fetch(`${API_BASE_URL}/Seguridad/iniciar-sesion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al iniciar sesión'); });
        return res.json();
    });
}

function apiSolicitarRestablecimiento(email) {
    return fetch(`${API_BASE_URL}/Seguridad/solicitar-restablecimiento`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'No se pudo enviar la solicitud'); });
        return res.json();
    });
}

function apiRestablecerContrasena(codigo, newPassword) {
    return fetch(`${API_BASE_URL}/Seguridad/restablecer-contrasena`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo, newPassword })
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'No se pudo restablecer la contraseña'); });
        return res.json();
    });
}

// --- Clientes ---
function apiGetClientes(nombres = '') {
    let url = `${API_BASE_URL}/Clientes`;
    if (nombres) url += `?nombres=${encodeURIComponent(nombres)}`;
    return fetch(url, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar clientes');
        return res.json();
    });
}

function apiGetClienteById(identificacion) {
    return fetch(`${API_BASE_URL}/Clientes/${identificacion}`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('No se pudo obtener el cliente');
        return res.json();
    });
}

function apiCreateCliente(cliente) {
    return fetch(`${API_BASE_URL}/Clientes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(cliente)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al registrar cliente'); });
        return res.json();
    });
}

function apiUpdateCliente(identificacion, cliente) {
    return fetch(`${API_BASE_URL}/Clientes/${identificacion}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(cliente)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al actualizar cliente'); });
        return res.json();
    });
}

// --- Libros ---
function apiGetLibros() {
    return fetch(`${API_BASE_URL}/Libros`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar libros');
        return res.json();
    });
}

function apiGetLibroById(id) {
    return fetch(`${API_BASE_URL}/Libros/${id}`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('No se pudo obtener el libro');
        return res.json();
    });
}

function apiCreateLibro(libro) {
    return fetch(`${API_BASE_URL}/Libros`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(libro)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al registrar libro'); });
        return res.json();
    });
}

// --- Usuarios ---
function apiGetUsuarios(nombres = '') {
    let url = `${API_BASE_URL}/Usuarios`;
    if (nombres) url += `?nombres=${encodeURIComponent(nombres)}`;
    return fetch(url, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar usuarios');
        return res.json();
    });
}

function apiGetUsuarioById(id) {
    return fetch(`${API_BASE_URL}/Usuarios/${id}`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('No se pudo obtener el usuario');
        return res.json();
    });
}

function apiCreateUsuario(usuario) {
    return fetch(`${API_BASE_URL}/Usuarios`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(usuario)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al crear usuario'); });
        return res.json();
    });
}

function apiUpdateUsuario(id, usuario) {
    return fetch(`${API_BASE_URL}/Usuarios/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(usuario)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al actualizar usuario'); });
        return res.json();
    });
}

// --- Ingresos ---
function apiGetIngresos(desde = '', hasta = '', lote = '', libroId = '') {
    let queryParams = [];
    if (desde) queryParams.push(`desde=${encodeURIComponent(desde)}`);
    if (hasta) queryParams.push(`hasta=${encodeURIComponent(hasta)}`);
    if (lote) queryParams.push(`lote=${encodeURIComponent(lote)}`);
    if (libroId) queryParams.push(`libroId=${encodeURIComponent(libroId)}`);
    
    let url = `${API_BASE_URL}/Ingresos`;
    if (queryParams.length > 0) url += `?${queryParams.join('&')}`;
    
    return fetch(url, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar ingresos');
        return res.json();
    });
}

function apiCreateIngreso(ingreso) {
    return fetch(`${API_BASE_URL}/Ingresos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(ingreso)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al registrar ingreso'); });
        return res.json();
    });
}

// --- Inventario ---
function apiGetInventarioGeneral() {
    return fetch(`${API_BASE_URL}/Inventarios`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar inventario general');
        return res.json();
    });
}

function apiGetInventarioPorLote(loteCodigo) {
    return fetch(`${API_BASE_URL}/Inventarios/lote/${loteCodigo}`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar inventario del lote');
        return res.json();
    });
}

// --- Ventas ---
function apiGetVentas(desde = '', max = '', cliente = '', libroId = '') {
    let queryParams = [];
    if (desde) queryParams.push(`desde=${encodeURIComponent(desde)}`);
    if (max) queryParams.push(`hasta=${encodeURIComponent(max)}`);
    if (cliente) queryParams.push(`cliente=${encodeURIComponent(cliente)}`);
    if (libroId) queryParams.push(`libroId=${encodeURIComponent(libroId)}`);
    
    let url = `${API_BASE_URL}/Ventas`;
    if (queryParams.length > 0) url += `?${queryParams.join('&')}`;
    
    return fetch(url, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar ventas');
        return res.json();
    });
}

function apiCreateVenta(venta) {
    return fetch(`${API_BASE_URL}/Ventas`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(venta)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al registrar venta'); });
        return res.json();
    });
}

// --- Lotes ---
function apiGetLotes() {
    return fetch(`${API_BASE_URL}/Lotes`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('Error al consultar lotes');
        return res.json();
    });
}

function apiCreateLote(codigo) {
    return fetch(`${API_BASE_URL}/Lotes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(codigo)
    }).then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || err.detail || err.message || 'Error al crear el lote'); });
        return res.json();
    });
}

// --- Perfil ---
function apiGetPerfil() {
    return fetch(`${API_BASE_URL}/Usuarios/perfil`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('No se pudo obtener el perfil de usuario');
        return res.json();
    });
}

// --- Dashboard ---
function apiGetDashboard() {
    return fetch(`${API_BASE_URL}/Dashboard`, { headers: getHeaders() }).then(res => {
        if (!res.ok) throw new Error('No se pudo cargar la información del panel');
        return res.json();
    });
}

