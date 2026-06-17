// Control de autenticación, diseño (navbar) y comportamiento de páginas de BiblioCECAR

document.addEventListener('DOMContentLoaded', () => {
    initAuthAndLayout();
});

let userRole = '';

function initAuthAndLayout() {
    const token = localStorage.getItem('token');
    const usuarioJson = localStorage.getItem('usuario');
    const currentPath = window.location.pathname;
    
    // Identificar si estamos dentro de la carpeta /pages/ o en la raíz
    const isInsidePages = currentPath.includes('/pages/');
    const currentPage = currentPath.substring(currentPath.lastIndexOf('/') + 1) || 'index.html';
    const isPublicPage = !isInsidePages && (currentPage === 'index.html' || currentPage === '');

    if (!token || !usuarioJson) {
        if (!isPublicPage) {
            // No hay sesión y no está en el login, redirigir a la raíz
            window.location.href = '../index.html';
        } else {
            // Inicializar página de Login
            initLogin();
        }
        return;
    }

    const usuario = JSON.parse(usuarioJson);
    userRole = String(usuario.rol).toUpperCase();

    if (isPublicPage) {
        // Logueado e intenta ir al login, redirigir a su inicio
        redirectUserHome(usuario.rol, true);
        return;
    }

    // Validar permisos en páginas privadas
    if (!hasPermission(usuario.rol, currentPage)) {
        alert('No tienes permisos para acceder a esta página.');
        redirectUserHome(usuario.rol, false);
        return;
    }

    // Configurar barra de navegación y cerrar sesión
    setupNavbar(usuario);

    // Inicializar lógica de la página activa
    switch (currentPage) {
        case 'dashboard.html':
            initDashboard();
            break;
        case 'clientes.html':
            initClientes();
            break;
        case 'libros.html':
            initLibros();
            break;
        case 'usuarios.html':
            initUsuarios();
            break;
        case 'ingresos.html':
            initIngresos();
            break;
        case 'inventario.html':
            initInventario();
            break;
        case 'ventas.html':
            initVentas();
            break;
        case 'lotes.html':
            initLotes();
            break;
        case 'perfil.html':
            initPerfil();
            break;
    }
}

// Verifica si un rol tiene acceso a una página
function hasPermission(rol, page) {
    const cleanRol = String(rol).toUpperCase();

    // Administrador (Admin o 1) tiene acceso a todo
    if (cleanRol === 'ADMIN' || cleanRol === '1') {
        return true;
    }

    // Bibliotecario (Vendedor o 2) tiene acceso a todo menos usuarios
    if (cleanRol === 'VENDEDOR' || cleanRol === '2') {
        return page !== 'usuarios.html';
    }

    // Consulta/Invitado (3) solo accede a libros, inventario y perfil
    const guestPages = ['libros.html', 'inventario.html', 'perfil.html'];
    return guestPages.includes(page);
}

// Redirige al usuario a su pantalla de inicio
function redirectUserHome(rol, isAtRoot) {
    const cleanRol = String(rol).toUpperCase();
    const prefix = isAtRoot ? 'pages/' : '';
    if (cleanRol === 'ADMIN' || cleanRol === '1' || cleanRol === 'VENDEDOR' || cleanRol === '2') {
        window.location.href = prefix + 'dashboard.html';
    } else {
        window.location.href = prefix + 'libros.html';
    }
}

// Configura la barra de navegación y el perfil del menú
function setupNavbar(usuario) {
    const rol = String(usuario.rol).toUpperCase();

    // Mostrar nombre del usuario logueado
    const userNameEl = document.getElementById('user-display-name');
    if (userNameEl) {
        userNameEl.textContent = usuario.nombres || usuario.email;
    }

    // Configurar botón cerrar sesión
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            window.location.href = '../index.html';
        });
    }

    // Ocultar opciones del menú basadas en el rol
    if (rol === 'VENDEDOR' || rol === '2') {
        hideElement('nav-usuarios');
    } else if (rol !== 'ADMIN' && rol !== '1') {
        // Invitado
        hideElement('nav-dashboard');
        hideElement('nav-usuarios');
        hideElement('nav-clientes');
        hideElement('nav-ingresos');
        hideElement('nav-ventas');
        hideElement('nav-lotes');
    }
}

function hideElement(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
}


// ==========================================
// 🔑 LÓGICA DE INICIO DE SESIÓN (index.html)
// ==========================================
function initLogin() {
    const loginBox = document.getElementById('login-box');
    const forgotBox = document.getElementById('forgot-box');
    const resetBox = document.getElementById('reset-box');

    const formLogin = document.getElementById('form-login');
    const formForgot = document.getElementById('form-forgot');
    const formReset = document.getElementById('form-reset');

    const linkForgot = document.getElementById('link-forgot-password');
    const linkBack1 = document.getElementById('link-back-login');
    const linkBack2 = document.getElementById('link-back-login2');

    linkForgot.addEventListener('click', (e) => {
        e.preventDefault();
        showBox(forgotBox);
    });

    linkBack1.addEventListener('click', (e) => {
        e.preventDefault();
        showBox(loginBox);
    });

    linkBack2.addEventListener('click', (e) => {
        e.preventDefault();
        showBox(loginBox);
    });

    function showBox(boxToShow) {
        loginBox.style.display = 'none';
        forgotBox.style.display = 'none';
        resetBox.style.display = 'none';
        document.querySelectorAll('.alert').forEach(a => a.style.display = 'none');
        boxToShow.style.display = 'block';
    }

    // Submit de Login
    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const alertBox = document.getElementById('login-alert');
        const successBox = document.getElementById('login-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        apiLogin(email, password)
        .then(data => {
            localStorage.setItem('token', data.token);
            localStorage.setItem('usuario', JSON.stringify(data.usuario));

            successBox.textContent = '¡Inicio de sesión exitoso! Redirigiendo...';
            successBox.style.display = 'block';

            setTimeout(() => {
                redirectUserHome(data.usuario.rol, true);
            }, 1000);
        })
        .catch(error => {
            alertBox.textContent = error.message;
            alertBox.style.display = 'block';
        });
    });

    // Login Invitado
    const btnGuest = document.getElementById('btn-guest-login');
    if (btnGuest) {
        btnGuest.addEventListener('click', () => {
            localStorage.setItem('token', 'mock-guest-token');
            localStorage.setItem('usuario', JSON.stringify({
                id: 0,
                identificacion: 'INV-000',
                nombres: 'Invitado de Consulta',
                email: 'invitado@cecar.edu.co',
                rol: '3',
                activo: true
            }));

            const successBox = document.getElementById('login-success-alert');
            successBox.textContent = 'Accediendo como Invitado...';
            successBox.style.display = 'block';

            setTimeout(() => {
                window.location.href = 'pages/libros.html';
            }, 800);
        });
    }

    // Solicitar restablecimiento
    formForgot.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value.trim();
        const alertBox = document.getElementById('forgot-alert');
        const successBox = document.getElementById('forgot-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        apiSolicitarRestablecimiento(email)
        .then(data => {
            successBox.textContent = data.mensaje || 'Código enviado. Redirigiendo...';
            successBox.style.display = 'block';
            setTimeout(() => showBox(resetBox), 2000);
        })
        .catch(error => {
            alertBox.textContent = error.message;
            alertBox.style.display = 'block';
        });
    });

    // Confirmar restablecimiento
    formReset.addEventListener('submit', (e) => {
        e.preventDefault();
        const codigo = document.getElementById('reset-code').value.trim();
        const newPassword = document.getElementById('reset-password').value;
        const alertBox = document.getElementById('reset-alert');
        const successBox = document.getElementById('reset-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        apiRestablecerContrasena(codigo, newPassword)
        .then(data => {
            showBox(loginBox);
            const loginSuccess = document.getElementById('login-success-alert');
            loginSuccess.textContent = data.mensaje || 'Contraseña restablecida con éxito.';
            loginSuccess.style.display = 'block';
            formReset.reset();
        })
        .catch(error => {
            alertBox.textContent = error.message;
            alertBox.style.display = 'block';
        });
    });
}


// ==========================================
// 📊 LÓGICA DE PANEL DE CONTROL (dashboard.html)
// ==========================================
function initDashboard() {
    const today = new Date();
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    const badge = document.getElementById('today-date-badge');
    if (badge) badge.textContent = today.toLocaleDateString('es-ES', options);

    apiGetDashboard()
    .then(data => {
        document.getElementById('val-total-libros').textContent = data.totalLibros;
        document.getElementById('val-total-clientes').textContent = data.totalClientes;
        document.getElementById('val-cant-ventas').textContent = data.cantVentasMes;
        document.getElementById('val-total-ventas').textContent = formatCurrency(data.totalVentasMes);

        const tbody = document.getElementById('table-ventas-hoy');
        tbody.innerHTML = '';

        if (!data.ventasHoy || data.ventasHoy.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 2rem;">No se han registrado ventas hoy.</td></tr>`;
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
        console.error(error);
        ['val-total-libros', 'val-total-clientes', 'val-cant-ventas', 'val-total-ventas'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = 'Error';
        });
        const tbody = document.getElementById('table-ventas-hoy');
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--danger-color); padding: 2rem;">Error al cargar ventas de hoy.</td></tr>`;
        }
    });
}


// ==========================================
// 👥 LÓGICA DE CLIENTES (clientes.html)
// ==========================================
function initClientes() {
    buscarClientes();

    document.getElementById('btn-buscar').addEventListener('click', buscarClientes);
    document.getElementById('filter-nombres').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') buscarClientes();
    });

    const modalCreate = document.getElementById('modal-create-cliente');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-cliente').reset();
        document.getElementById('create-modal-alert').style.display = 'none';
        modalCreate.style.display = 'flex';
    });

    document.getElementById('btn-close-create-modal').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('btn-cancel-create').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('form-create-cliente').addEventListener('submit', registrarCliente);

    const modalEdit = document.getElementById('modal-edit-cliente');
    document.getElementById('btn-close-edit-modal').addEventListener('click', () => modalEdit.style.display = 'none');
    document.getElementById('btn-cancel-edit').addEventListener('click', () => modalEdit.style.display = 'none');
    document.getElementById('form-edit-cliente').addEventListener('submit', guardarCambiosCliente);

    function buscarClientes() {
        const nombres = document.getElementById('filter-nombres').value.trim();
        const tbody = document.getElementById('table-clientes');
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando clientes...</td></tr>`;

        apiGetClientes(nombres)
        .then(clientes => {
            tbody.innerHTML = '';
            if (clientes.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No se encontraron clientes registrados.</td></tr>`;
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
                        <button class="btn btn-secondary btn-sm" onclick="abrirEditarModalCliente('${c.identificacion}')">Editar</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        })
        .catch(error => {
            showMainAlert(error.message, 'danger', 'clientes-success-alert', 'clientes-alert');
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--danger-color); padding: 2rem;">No se pudieron cargar los clientes.</td></tr>`;
        });
    }

    function registrarCliente(e) {
        e.preventDefault();
        const identificacion = document.getElementById('new-identificacion').value.trim();
        const nombres = document.getElementById('new-nombres').value.trim();
        const email = document.getElementById('new-email').value.trim();
        const celular = document.getElementById('new-celular').value.trim();
        const fechaNacimiento = document.getElementById('new-fecha-nacimiento').value;
        const alertModal = document.getElementById('create-modal-alert');
        alertModal.style.display = 'none';

        apiCreateCliente({ identificacion, nombres, email, celular, fechaNacimiento })
        .then(() => {
            modalCreate.style.display = 'none';
            showMainAlert('Cliente registrado exitosamente.', 'success', 'clientes-success-alert', 'clientes-alert');
            buscarClientes();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }

    window.abrirEditarModalCliente = function(identificacion) {
        const alertModal = document.getElementById('edit-modal-alert');
        alertModal.style.display = 'none';

        apiGetClienteById(identificacion)
        .then(c => {
            document.getElementById('edit-identificacion').value = c.identificacion;
            document.getElementById('edit-identificacion-display').value = c.identificacion;
            document.getElementById('edit-nombres').value = c.nombres;
            document.getElementById('edit-email').value = c.email;
            document.getElementById('edit-celular').value = c.celular;

            if (c.fechaNacimiento) {
                document.getElementById('edit-fecha-nacimiento').value = c.fechaNacimiento.split('T')[0];
            }
            modalEdit.style.display = 'flex';
        })
        .catch(error => showMainAlert(error.message, 'danger', 'clientes-success-alert', 'clientes-alert'));
    };

    function guardarCambiosCliente(e) {
        e.preventDefault();
        const identificacion = document.getElementById('edit-identificacion').value;
        const nombres = document.getElementById('edit-nombres').value.trim();
        const email = document.getElementById('edit-email').value.trim();
        const celular = document.getElementById('edit-celular').value.trim();
        const fechaNacimiento = document.getElementById('edit-fecha-nacimiento').value;
        const alertModal = document.getElementById('edit-modal-alert');
        alertModal.style.display = 'none';

        apiUpdateCliente(identificacion, { nombres, email, celular, fechaNacimiento })
        .then(data => {
            modalEdit.style.display = 'none';
            showMainAlert(data.message || 'Cliente actualizado correctamente.', 'success', 'clientes-success-alert', 'clientes-alert');
            buscarClientes();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }
}


// ==========================================
// 📚 LÓGICA DE LIBROS (libros.html)
// ==========================================
const MOCK_BOOKS = [
    { id: 101, nombre: "English File Third Edition A1-A2", nivel: "A1-A2", tipo: 1, edicion: "Third Edition", unidades: 18, valorCompra: 55000, valorVentaPublico: 85000, lote: 202601 },
    { id: 102, nombre: "English File Third Edition B1-B2", nivel: "B1-B2", tipo: 2, edicion: "Third Edition", unidades: 4, valorCompra: 45000, valorVentaPublico: 75000, lote: 202601 },
    { id: 103, nombre: "Cambridge English Empower C1", nivel: "C1", tipo: 1, edicion: "First Edition", unidades: 12, valorCompra: 90000, valorVentaPublico: 130000, lote: 202602 },
    { id: 104, nombre: "Interchange Level 3 Workbook", nivel: "B1", tipo: 2, edicion: "Fifth Edition", unidades: 25, valorCompra: 50000, valorVentaPublico: 80000, lote: 202602 }
];

function initLibros() {
    buscarLibros();
    cargarLotesSelect();

    // Mostrar botón de creación sólo a autorizados
    const isWritable = (userRole === 'ADMIN' || userRole === '1' || userRole === 'VENDEDOR' || userRole === '2');
    const openCreateBtn = document.getElementById('btn-open-create-modal');
    if (openCreateBtn && isWritable) openCreateBtn.style.display = 'inline-flex';

    document.getElementById('btn-buscar').addEventListener('click', buscarLibros);
    ['filter-nombre', 'filter-nivel', 'filter-edicion'].forEach(id => {
        document.getElementById(id).addEventListener('keypress', (e) => {
            if (e.key === 'Enter') buscarLibros();
        });
    });
    document.getElementById('filter-tipo').addEventListener('change', buscarLibros);

    const modalCreate = document.getElementById('modal-create-libro');
    if (openCreateBtn) {
        openCreateBtn.addEventListener('click', () => {
            document.getElementById('form-create-libro').reset();
            document.getElementById('create-modal-alert').style.display = 'none';
            modalCreate.style.display = 'flex';
        });
    }

    document.getElementById('btn-close-create-modal').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('btn-cancel-create').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('form-create-libro').addEventListener('submit', registrarLibro);

    const modalEdit = document.getElementById('modal-edit-libro');
    document.getElementById('btn-close-edit-modal').addEventListener('click', () => modalEdit.style.display = 'none');
    document.getElementById('btn-cancel-edit').addEventListener('click', () => modalEdit.style.display = 'none');
    document.getElementById('form-edit-libro').addEventListener('submit', guardarCambiosLibro);

    const modalDetail = document.getElementById('modal-detail-libro');
    document.getElementById('btn-close-detail-modal').addEventListener('click', () => modalDetail.style.display = 'none');
    document.getElementById('btn-close-detail').addEventListener('click', () => modalDetail.style.display = 'none');

    function cargarLotesSelect() {
        apiGetLotes()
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
        .catch(err => console.error(err));
    }

    function buscarLibros() {
        const nombre = document.getElementById('filter-nombre').value.trim();
        const nivel = document.getElementById('filter-nivel').value.trim();
        const tipo = document.getElementById('filter-tipo').value;
        const edicion = document.getElementById('filter-edicion').value.trim();
        const tbody = document.getElementById('table-libros');

        if (localStorage.getItem('token') === 'mock-guest-token') {
            cargarLibrosSimulados(nombre, nivel, tipo, edicion);
            return;
        }

        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted);">Cargando catálogo...</td></tr>`;

        apiGetLibros()
        .then(libros => {
            tbody.innerHTML = '';
            
            // Filtrar localmente según criterios (el endpoint original solía mandar la lista entera)
            let librosFiltrados = libros.filter(b => {
                if (nombre && !b.nombre.toLowerCase().includes(nombre.toLowerCase())) return false;
                if (nivel && !b.nivel.toLowerCase().includes(nivel.toLowerCase())) return false;
                if (tipo && b.tipo !== parseInt(tipo)) return false;
                if (edicion && !b.edicion.toLowerCase().includes(edicion.toLowerCase())) return false;
                return true;
            });

            if (librosFiltrados.length === 0) {
                tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">No se encontraron libros en el catálogo.</td></tr>`;
                return;
            }

            librosFiltrados.forEach(b => {
                const tr = document.createElement('tr');
                const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";
                const stockStyle = b.unidades <= 5 ? 'color: var(--danger-color); font-weight: 600;' : '';

                let actions = `<button class="btn btn-secondary btn-sm" onclick="verDetallesLibro(${b.id})">Detalles</button>`;
                if (isWritable) {
                    actions += ` <button class="btn btn-primary btn-sm" onclick="abrirEditarModalLibro(${b.id})">Editar</button>`;
                }

                tr.innerHTML = `
                    <td><strong>${escapeHtml(b.nombre)}</strong></td>
                    <td>${escapeHtml(b.nivel)}</td>
                    <td>${tipoLabel}</td>
                    <td>${escapeHtml(b.edicion)}</td>
                    <td style="${stockStyle}">${b.unidades}</td>
                    <td style="font-weight: 500;">${formatCurrency(b.valorVentaPublico)}</td>
                    <td><div style="display: flex; gap: 0.375rem;">${actions}</div></td>
                `;
                tbody.appendChild(tr);
            });
        })
        .catch(() => {
            showMainAlert('Backend fuera de línea. Cargando catálogo simulado.', 'danger', 'libros-success-alert', 'libros-alert');
            cargarLibrosSimulados(nombre, nivel, tipo, edicion);
        });
    }

    function cargarLibrosSimulados(nombreFilter, nivelFilter, tipoFilter, edicionFilter) {
        const tbody = document.getElementById('table-libros');
        tbody.innerHTML = '';

        let filtrados = MOCK_BOOKS.filter(b => {
            if (nombreFilter && !b.nombre.toLowerCase().includes(nombreFilter.toLowerCase())) return false;
            if (nivelFilter && !b.nivel.toLowerCase().includes(nivelFilter.toLowerCase())) return false;
            if (tipoFilter && b.tipo !== parseInt(tipoFilter)) return false;
            if (edicionFilter && !b.edicion.toLowerCase().includes(edicionFilter.toLowerCase())) return false;
            return true;
        });

        if (filtrados.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">No hay libros simulados.</td></tr>`;
            return;
        }

        filtrados.forEach(b => {
            const tr = document.createElement('tr');
            const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";
            const stockStyle = b.unidades <= 5 ? 'color: var(--danger-color); font-weight: 600;' : '';

            let actions = `<button class="btn btn-secondary btn-sm" onclick="verDetalleSimulado(${b.id})">Detalles</button>`;

            tr.innerHTML = `
                <td><strong>${escapeHtml(b.nombre)}</strong></td>
                <td>${escapeHtml(b.nivel)}</td>
                <td>${tipoLabel}</td>
                <td>${escapeHtml(b.edicion)}</td>
                <td style="${stockStyle}">${b.unidades}</td>
                <td style="font-weight: 500;">${formatCurrency(b.valorVentaPublico)}</td>
                <td><div style="display: flex; gap: 0.375rem;">${actions}</div></td>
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
            <div class="form-group" style="grid-column: span 2;"><label>Nombre del Libro (Simulado)</label><div style="font-size: 1.1rem; font-weight: 700;">${escapeHtml(b.nombre)}</div></div>
            <div class="form-group"><label>Nivel</label><div>${escapeHtml(b.nivel)}</div></div>
            <div class="form-group"><label>Tipo</label><div>${tipoLabel}</div></div>
            <div class="form-group"><label>Edición</label><div>${escapeHtml(b.edicion)}</div></div>
            <div class="form-group"><label>Lote Inicial</label><div>Lote ${b.lote}</div></div>
            <div class="form-group"><label>Stock Disponible</label><div style="font-size: 1.25rem; font-weight: 700; color: ${b.unidades <= 5 ? 'var(--danger-color)' : 'var(--success-color)'}">${b.unidades} u.</div></div>
            <div class="form-group"><label>Valor de Compra</label><div>${formatCurrency(b.valorCompra)}</div></div>
            <div class="form-group"><label>Valor Venta Público</label><div style="font-size: 1.1rem; font-weight: 600; color: var(--primary-color);">${formatCurrency(b.valorVentaPublico)}</div></div>
        `;
        modalDetail.style.display = 'flex';
    };

    window.verDetallesLibro = function(id) {
        apiGetLibroById(id)
        .then(b => {
            const detailDiv = document.getElementById('detail-content');
            const tipoLabel = b.tipo === 1 ? "Student's Book" : "Workbook";

            detailDiv.innerHTML = `
                <div class="form-group" style="grid-column: span 2;"><label>Nombre del Libro</label><div style="font-size: 1.1rem; font-weight: 700;">${escapeHtml(b.nombre)}</div></div>
                <div class="form-group"><label>Nivel</label><div>${escapeHtml(b.nivel)}</div></div>
                <div class="form-group"><label>Tipo</label><div>${tipoLabel}</div></div>
                <div class="form-group"><label>Edición</label><div>${escapeHtml(b.edicion)}</div></div>
                <div class="form-group"><label>Lote Inicial</label><div>Lote ${b.lote}</div></div>
                <div class="form-group"><label>Stock Disponible</label><div style="font-size: 1.25rem; font-weight: 700; color: ${b.unidades <= 5 ? 'var(--danger-color)' : 'var(--success-color)'}">${b.unidades} u.</div></div>
                <div class="form-group"><label>Valor de Compra</label><div>${formatCurrency(b.valorCompra)}</div></div>
                <div class="form-group"><label>Valor Venta Público</label><div style="font-size: 1.1rem; font-weight: 600; color: var(--primary-color);">${formatCurrency(b.valorVentaPublico)}</div></div>
            `;
            modalDetail.style.display = 'flex';
        })
        .catch(err => showMainAlert(err.message, 'danger', 'libros-success-alert', 'libros-alert'));
    };

    function registrarLibro(e) {
        e.preventDefault();
        const nombre = document.getElementById('new-nombre').value.trim();
        const nivel = document.getElementById('new-nivel').value.trim();
        const tipo = parseInt(document.getElementById('new-tipo').value);
        const edicion = document.getElementById('new-edicion').value.trim();
        const unidades = parseInt(document.getElementById('new-unidades').value);
        const lote = document.getElementById('new-lote').value;
        const valorCompra = parseFloat(document.getElementById('new-valor-compra').value);
        const valorVentaPublico = parseFloat(document.getElementById('new-valor-venta').value);

        const alertModal = document.getElementById('create-modal-alert');
        alertModal.style.display = 'none';

        apiCreateLibro({ nombre, nivel, tipo, edicion, unidades, lote, valorCompra, valorVentaPublico })
        .then(() => {
            modalCreate.style.display = 'none';
            showMainAlert('Libro registrado exitosamente.', 'success', 'libros-success-alert', 'libros-alert');
            buscarLibros();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }

    window.abrirEditarModalLibro = function(id) {
        const alertModal = document.getElementById('edit-modal-alert');
        alertModal.style.display = 'none';

        apiGetLibroById(id)
        .then(b => {
            document.getElementById('edit-id').value = b.id;
            document.getElementById('edit-nombre').value = b.nombre;
            document.getElementById('edit-nivel').value = b.nivel;
            document.getElementById('edit-tipo').value = b.tipo;
            document.getElementById('edit-edicion').value = b.edicion;
            modalEdit.style.display = 'flex';
        })
        .catch(err => showMainAlert(err.message, 'danger', 'libros-success-alert', 'libros-alert'));
    };

    function guardarCambiosLibro(e) {
        e.preventDefault();
        const id = document.getElementById('edit-id').value;
        const nombre = document.getElementById('edit-nombre').value.trim();
        const nivel = document.getElementById('edit-nivel').value.trim();
        const tipo = parseInt(document.getElementById('edit-tipo').value);
        const edicion = document.getElementById('edit-edicion').value.trim();
        const alertModal = document.getElementById('edit-modal-alert');
        alertModal.style.display = 'none';

        apiUpdateLibro(id, { nombre, nivel, tipo, edicion })
        .then(data => {
            modalEdit.style.display = 'none';
            showMainAlert(data.mensaje || 'Libro actualizado correctamente.', 'success', 'libros-success-alert', 'libros-alert');
            buscarLibros();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }
}


// ==========================================
// 👤 LÓGICA DE USUARIOS (usuarios.html)
// ==========================================
function initUsuarios() {
    buscarUsuarios();

    document.getElementById('btn-buscar').addEventListener('click', buscarUsuarios);
    document.getElementById('filter-nombres').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') buscarUsuarios();
    });

    const modalCreate = document.getElementById('modal-create-usuario');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-usuario').reset();
        document.getElementById('create-modal-alert').style.display = 'none';
        modalCreate.style.display = 'flex';
    });

    document.getElementById('btn-close-create-modal').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('btn-cancel-create').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('form-create-usuario').addEventListener('submit', registrarUsuario);

    const modalEdit = document.getElementById('modal-edit-usuario');
    document.getElementById('btn-close-edit-modal').addEventListener('click', () => modalEdit.style.display = 'none');
    document.getElementById('btn-cancel-edit').addEventListener('click', () => modalEdit.style.display = 'none');
    document.getElementById('form-edit-usuario').addEventListener('submit', guardarCambiosUsuario);

    function buscarUsuarios() {
        const nombres = document.getElementById('filter-nombres').value.trim();
        const rol = document.getElementById('filter-rol').value;
        const tbody = document.getElementById('table-usuarios');
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando usuarios...</td></tr>`;

        apiGetUsuarios(nombres)
        .then(usuarios => {
            tbody.innerHTML = '';
            
            // Filtrar localmente por rol si corresponde
            let filtrados = usuarios.filter(u => {
                if (rol) {
                    let rolStr = String(u.rol).toUpperCase();
                    let targetRol = rol === "1" ? "ADMIN" : rol === "2" ? "VENDEDOR" : "INVITADO";
                    if (rolStr !== targetRol && rolStr !== rol) return false;
                }
                return true;
            });

            if (filtrados.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No se encontraron usuarios.</td></tr>`;
                return;
            }

            filtrados.forEach(u => {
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
                            <button class="btn btn-secondary btn-sm" onclick="abrirEditarModalUsuario(${u.id})">Editar</button>
                            <button class="btn ${toggleClass} btn-sm" onclick="cambiarEstadoUsuario(${u.id}, ${!u.activo})">${toggleText}</button>
                        </div>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        })
        .catch(err => {
            showMainAlert(err.message, 'danger', 'usuarios-success-alert', 'usuarios-alert');
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--danger-color); padding: 2rem;">Error al consultar usuarios.</td></tr>`;
        });
    }

    function registrarUsuario(e) {
        e.preventDefault();
        const identificacion = document.getElementById('new-identificacion').value.trim();
        const nombres = document.getElementById('new-nombres').value.trim();
        const email = document.getElementById('new-email').value.trim();
        const password = document.getElementById('new-password').value;
        const rol = parseInt(document.getElementById('new-rol').value);
        const alertModal = document.getElementById('create-modal-alert');
        alertModal.style.display = 'none';

        apiCreateUsuario({ identificacion: identificacion || null, nombres, email, password, rol })
        .then(data => {
            modalCreate.style.display = 'none';
            showMainAlert(data.mensaje || 'Usuario registrado exitosamente. Revisa tu correo de verificación.', 'success', 'usuarios-success-alert', 'usuarios-alert');
            buscarUsuarios();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }

    window.abrirEditarModalUsuario = function(id) {
        const alertModal = document.getElementById('edit-modal-alert');
        alertModal.style.display = 'none';

        apiGetUsuarioById(id)
        .then(user => {
            document.getElementById('edit-id').value = user.id;
            document.getElementById('edit-nombres').value = user.nombres;
            document.getElementById('edit-email').value = user.email;

            let rolVal = "2";
            if (user.rol === "Admin" || user.rol === "1") rolVal = "1";
            else if (user.rol === "Vendedor" || user.rol === "2") rolVal = "2";
            else rolVal = "3";

            document.getElementById('edit-rol').value = rolVal;
            document.getElementById('edit-activo').checked = user.activo;
            modalEdit.style.display = 'flex';
        })
        .catch(err => showMainAlert(err.message, 'danger', 'usuarios-success-alert', 'usuarios-alert'));
    };

    function guardarCambiosUsuario(e) {
        e.preventDefault();
        const id = document.getElementById('edit-id').value;
        const nombres = document.getElementById('edit-nombres').value.trim();
        const email = document.getElementById('edit-email').value.trim();
        const rol = parseInt(document.getElementById('edit-rol').value);
        const activo = document.getElementById('edit-activo').checked;
        const alertModal = document.getElementById('edit-modal-alert');
        alertModal.style.display = 'none';

        apiUpdateUsuario(id, { nombres, email, rol, activo })
        .then(data => {
            modalEdit.style.display = 'none';
            showMainAlert(data.mensaje || 'Usuario actualizado correctamente.', 'success', 'usuarios-success-alert', 'usuarios-alert');
            buscarUsuarios();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }

    window.cambiarEstadoUsuario = function(id, activo) {
        fetch(`${API_BASE_URL}/Usuarios/${id}/estado?activo=${activo}`, {
            method: 'PATCH',
            headers: getHeaders()
        })
        .then(res => {
            if (!res.ok) return res.json().then(err => { throw new Error(err.mensaje || 'Error al cambiar estado'); });
            return res.json();
        })
        .then(data => {
            showMainAlert(data.mensaje || 'Estado de usuario actualizado.', 'success', 'usuarios-success-alert', 'usuarios-alert');
            buscarUsuarios();
        })
        .catch(err => showMainAlert(err.message, 'danger', 'usuarios-success-alert', 'usuarios-alert'));
    };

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
}


// ==========================================
// 📥 LÓGICA DE INGRESOS (ingresos.html)
// ==========================================
function initIngresos() {
    buscarIngresos();
    cargarLibrosFiltro();
    cargarLotesFiltro();

    document.getElementById('btn-buscar').addEventListener('click', buscarIngresos);

    const modalCreate = document.getElementById('modal-create-ingreso');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-ingreso').reset();
        document.getElementById('create-modal-alert').style.display = 'none';
        modalCreate.style.display = 'flex';
    });

    document.getElementById('btn-close-create-modal').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('btn-cancel-create').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('form-create-ingreso').addEventListener('submit', registrarIngreso);

    const modalDetail = document.getElementById('modal-detail-ingreso');
    document.getElementById('btn-close-detail-modal').addEventListener('click', () => modalDetail.style.display = 'none');
    document.getElementById('btn-close-detail').addEventListener('click', () => modalDetail.style.display = 'none');

    document.getElementById('new-libro-id').addEventListener('change', (e) => {
        const libroId = e.target.value;
        if (libroId) {
            apiGetLibroById(libroId)
            .then(b => {
                if (b) {
                    document.getElementById('new-valor-compra').value = b.valorCompra;
                    document.getElementById('new-valor-venta').value = b.valorVentaPublico;
                }
            })
            .catch(err => console.error(err));
        }
    });

    function cargarLibrosFiltro() {
        apiGetLibros()
        .then(libros => {
            const filterLibro = document.getElementById('filter-libro');
            const modalLibro = document.getElementById('new-libro-id');
            if (filterLibro) filterLibro.innerHTML = '<option value="">Todos los Libros</option>';
            if (modalLibro) modalLibro.innerHTML = '<option value="">-- Seleccione Libro --</option>';

            libros.forEach(b => {
                const optText = `${b.nombre} (Nivel ${b.nivel} - ${b.edicion} Ed.)`;
                if (filterLibro) {
                    const opt = document.createElement('option');
                    opt.value = b.id;
                    opt.textContent = optText;
                    filterLibro.appendChild(opt);
                }
                if (modalLibro) {
                    const opt = document.createElement('option');
                    opt.value = b.id;
                    opt.textContent = optText;
                    modalLibro.appendChild(opt);
                }
            });
        })
        .catch(err => console.error(err));
    }

    function cargarLotesFiltro() {
        apiGetLotes()
        .then(lotes => {
            const filterLote = document.getElementById('filter-lote');
            const modalLote = document.getElementById('new-lote');
            if (filterLote) filterLote.innerHTML = '<option value="">Todos los Lotes</option>';
            if (modalLote) modalLote.innerHTML = '<option value="">-- Seleccione Lote --</option>';

            lotes.forEach(l => {
                const optText = `Lote ${l.codigo} ${l.actual ? '(Actual)' : ''}`;
                if (filterLote) {
                    const opt = document.createElement('option');
                    opt.value = l.codigo;
                    opt.textContent = optText;
                    filterLote.appendChild(opt);
                }
                if (modalLote) {
                    const opt = document.createElement('option');
                    opt.value = l.codigo;
                    opt.textContent = optText;
                    modalLote.appendChild(opt);
                }
            });
        })
        .catch(err => console.error(err));
    }

    function buscarIngresos() {
        const desde = document.getElementById('filter-desde').value;
        const hasta = document.getElementById('filter-hasta').value;
        const lote = document.getElementById('filter-lote').value;
        const libroId = document.getElementById('filter-libro').value;
        const tbody = document.getElementById('table-ingresos');
        tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">Cargando ingresos...</td></tr>`;

        apiGetIngresos(
            desde ? desde + 'T00:00:00' : '',
            hasta ? hasta + 'T23:59:59' : '',
            lote,
            libroId
        )
        .then(ingresos => {
            tbody.innerHTML = '';
            if (ingresos.length === 0) {
                tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 2rem;">No se registraron ingresos.</td></tr>`;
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
            showMainAlert(error.message, 'danger', 'ingresos-success-alert', 'ingresos-alert');
            tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--danger-color); padding: 2rem;">No se pudieron cargar los ingresos.</td></tr>`;
        });
    }

    function registrarIngreso(e) {
        e.preventDefault();
        const libroId = parseInt(document.getElementById('new-libro-id').value);
        const unidades = parseInt(document.getElementById('new-unidades').value);
        const lote = parseInt(document.getElementById('new-lote').value);
        const valorCompra = parseFloat(document.getElementById('new-valor-compra').value);
        const valorVentaPublico = parseFloat(document.getElementById('new-valor-venta').value);
        const alertModal = document.getElementById('create-modal-alert');
        alertModal.style.display = 'none';

        apiCreateIngreso({ libroId, unidades, lote, valorCompra, valorVentaPublico })
        .then(() => {
            modalCreate.style.display = 'none';
            showMainAlert('Ingreso de inventario registrado correctamente.', 'success', 'ingresos-success-alert', 'ingresos-alert');
            buscarIngresos();
            cargarLibrosFiltro();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }

    window.verDetallesIngreso = function(id) {
        fetch(`${API_BASE_URL}/Ingresos/${id}`, { headers: getHeaders() })
        .then(res => res.json())
        .then(i => {
            const detailDiv = document.getElementById('detail-content');
            const libroNombre = i.libro ? `${i.libro.nombre} (${i.libro.nivel} - ${i.libro.edicion} Ed.)` : `ID Libro: ${i.libroId}`;
            detailDiv.innerHTML = `
                <div class="form-group" style="grid-column: span 2;"><label>Libro Abastecido</label><div style="font-size: 1.1rem; font-weight: 700;">${escapeHtml(libroNombre)}</div></div>
                <div class="form-group"><label>Unidades Ingresadas</label><div style="font-size: 1.25rem; font-weight: 700; color: var(--success-color);">+${i.unidades} u.</div></div>
                <div class="form-group"><label>Lote Asignado</label><div>Lote ${i.lote}</div></div>
                <div class="form-group"><label>Valor Compra Unitario</label><div>${formatCurrency(i.valorCompra)}</div></div>
                <div class="form-group"><label>Valor Venta Unitario</label><div style="font-size: 1.15rem; font-weight: 600; color: var(--primary-color);">${formatCurrency(i.valorVentaPublico)}</div></div>
                <div class="form-group" style="grid-column: span 2;"><label>Fecha de Operación</label><div>${formatDateTime(i.createdAt || i.fecha)}</div></div>
            `;
            modalDetail.style.display = 'flex';
        })
        .catch(err => showMainAlert(err.message, 'danger', 'ingresos-success-alert', 'ingresos-alert'));
    };
}


// ==========================================
// 📦 LÓGICA DE INVENTARIO (inventario.html)
// ==========================================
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

function initInventario() {
    cargarStockGeneral();
    cargarLotesDropdown();

    const tabGeneral = document.getElementById('tab-stock-general');
    const tabLote = document.getElementById('tab-lote-detalles');
    const secGeneral = document.getElementById('section-stock-general');
    const secLote = document.getElementById('section-lote-detalles');

    tabGeneral.addEventListener('click', () => {
        tabGeneral.className = 'btn btn-primary';
        tabLote.className = 'btn btn-secondary';
        secGeneral.style.display = 'block';
        secLote.style.display = 'none';
        cargarStockGeneral();
    });

    tabLote.addEventListener('click', () => {
        tabGeneral.className = 'btn btn-secondary';
        tabLote.className = 'btn btn-primary';
        secGeneral.style.display = 'none';
        secLote.style.display = 'block';
        
        const tbody = document.getElementById('table-lote-detalles');
        if (tbody.children.length === 1 && tbody.children[0].innerText.includes('Seleccione')) {
            consultarInventarioPorLote();
        }
    });

    document.getElementById('btn-buscar-lote').addEventListener('click', consultarInventarioPorLote);

    function cargarLotesDropdown() {
        apiGetLotes()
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
        .catch(err => console.error(err));
    }

    function cargarStockGeneral() {
        const tbody = document.getElementById('table-stock-general');
        if (localStorage.getItem('token') === 'mock-guest-token') {
            cargarStockGeneralSimulado();
            return;
        }

        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando stock general...</td></tr>`;

        fetch(`${API_BASE_URL}/Inventarios/stock`, { headers: getHeaders() })
        .then(res => {
            if (!res.ok) throw new Error('Error al consultar stock');
            return res.json();
        })
        .then(stocks => {
            tbody.innerHTML = '';
            if (stocks.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No hay stock en el sistema.</td></tr>`;
                return;
            }

            stocks.forEach(s => {
                const tr = document.createElement('tr');
                const libroId = s.libroId || '-';
                const libroNombre = s.libroNombre || s.nombre || 'Libro';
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
        .catch(() => {
            showMainAlert('Backend offline. Cargando simulado.', 'danger', 'inventario-alert', 'inventario-alert');
            cargarStockGeneralSimulado();
        });
    }

    function consultarInventarioPorLote() {
        const lote = document.getElementById('select-lote-query').value;
        const tbody = document.getElementById('table-lote-detalles');

        if (localStorage.getItem('token') === 'mock-guest-token') {
            consultarInventarioPorLoteSimulado(lote);
            return;
        }

        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Consultando lotes...</td></tr>`;

        let url = `${API_BASE_URL}/Inventarios`;
        if (lote) url += `?lote=${lote}`;

        fetch(url, { headers: getHeaders() })
        .then(res => {
            if (!res.ok) {
                if (res.status === 404) return [];
                throw new Error('Error al obtener inventario');
            }
            return res.json();
        })
        .then(inventarios => {
            tbody.innerHTML = '';
            if (inventarios.length === 0) {
                tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">No hay registros para este lote.</td></tr>`;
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
        .catch(() => {
            showMainAlert('Backend offline. Cargando simulado.', 'danger', 'inventario-alert', 'inventario-alert');
            consultarInventarioPorLoteSimulado(lote);
        });
    }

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
        if (loteFiltro) filtrados = MOCK_STOCK_LOTE.filter(x => x.lote === parseInt(loteFiltro));

        if (filtrados.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">No hay registros simulados.</td></tr>`;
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
}


// ==========================================
// 💸 LÓGICA DE VENTAS (ventas.html)
// ==========================================
let booksCached = [];
let clientsCached = [];
let inventoryCached = [];

function initVentas() {
    buscarVentas();
    cargarFiltrosYDatosCreacion();

    document.getElementById('btn-buscar').addEventListener('click', buscarVentas);

    const modalCreate = document.getElementById('modal-create-venta');
    document.getElementById('btn-open-create-modal').addEventListener('click', () => {
        document.getElementById('form-create-venta').reset();
        document.getElementById('items-rows-container').innerHTML = '';
        document.getElementById('new-total-display').textContent = '$0';
        document.getElementById('create-modal-alert').style.display = 'none';
        
        cargarInventarioFrescos();
        agregarFilaItem();
        modalCreate.style.display = 'flex';
    });

    document.getElementById('btn-close-create-modal').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('btn-cancel-create').addEventListener('click', () => modalCreate.style.display = 'none');
    document.getElementById('btn-add-item').addEventListener('click', agregarFilaItem);
    document.getElementById('form-create-venta').addEventListener('submit', registrarVenta);

    const modalDetail = document.getElementById('modal-detail-venta');
    modalDetail.querySelector('#btn-close-detail').addEventListener('click', () => modalDetail.style.display = 'none');
    modalDetail.querySelector('.btn-close').addEventListener('click', () => modalDetail.style.display = 'none');

    function cargarFiltrosYDatosCreacion() {
        apiGetLibros()
        .then(libros => {
            booksCached = libros;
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
        }).catch(err => console.error(err));

        apiGetClientes()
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
        }).catch(err => console.error(err));

        cargarInventarioFrescos();
    }

    function cargarInventarioFrescos() {
        apiGetInventarioGeneral()
        .then(inventario => { inventoryCached = inventario; })
        .catch(err => console.error(err));
    }

    function buscarVentas() {
        const desde = document.getElementById('filter-desde').value;
        const hasta = document.getElementById('filter-hasta').value;
        const cliente = document.getElementById('filter-cliente').value.trim();
        const libro = document.getElementById('filter-libro').value;
        const tbody = document.getElementById('table-ventas');
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Cargando ventas...</td></tr>`;

        apiGetVentas(
            desde ? desde + 'T00:00:00' : '',
            hasta ? hasta + 'T23:59:59' : '',
            cliente,
            libro
        )
        .then(ventas => {
            tbody.innerHTML = '';
            if (ventas.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No se encontraron ventas.</td></tr>`;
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
            showMainAlert(error.message, 'danger', 'ventas-success-alert', 'ventas-alert');
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--danger-color); padding: 2rem;">Error al cargar ventas.</td></tr>`;
        });
    }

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

        let libroOptions = '<option value="">-- Seleccione Libro --</option>';
        booksCached.forEach(b => {
            libroOptions += `<option value="${b.id}">${b.nombre} (Nivel ${b.nivel} - ${formatCurrency(b.valorVentaPublico)})</option>`;
        });

        div.innerHTML = `
            <div class="form-group"><label>Libro</label><select class="form-control select-libro-row" required>${libroOptions}</select></div>
            <div class="form-group"><label>Lote</label><select class="form-control select-lote-row" required disabled><option value="">-- Seleccione --</option></select></div>
            <div class="form-group"><label>Cant. (Max: <span class="max-stock-display">-</span>)</label><input type="number" class="form-control input-cantidad-row" min="1" value="1" required disabled></div>
            <div class="form-group"><label>Subtotal</label><input type="text" class="form-control display-subtotal-row" value="$0" disabled style="font-weight:600;"></div>
            <div><button type="button" class="btn btn-danger" onclick="eliminarFilaItem('${rowId}')" style="padding: 0.5rem 0.75rem;">&times;</button></div>
        `;

        container.appendChild(div);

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
                return;
            }

            inputCantidad.disabled = false;
            inputCantidad.max = stock;
            maxStockSpan.textContent = stock;
            actualizarFilaSubtotal(div);
        });

        inputCantidad.addEventListener('input', () => actualizarFilaSubtotal(div));
    }

    function actualizarFilaSubtotal(rowEl) {
        const selectLibro = rowEl.querySelector('.select-libro-row');
        const inputCantidad = rowEl.querySelector('.input-cantidad-row');
        const subtotalDisplay = rowEl.querySelector('.display-subtotal-row');

        const libroId = parseInt(selectLibro.value);
        const cantidad = parseInt(inputCantidad.value) || 0;
        const libro = booksCached.find(b => b.id === libroId);

        if (libro && cantidad > 0) {
            const subtotal = libro.valorVentaPublico * cantidad;
            subtotalDisplay.value = formatCurrency(subtotal);
        } else {
            subtotalDisplay.value = '$0';
        }
        calcularTotalVenta();
    }

    function calcularTotalVenta() {
        let total = 0;
        document.querySelectorAll('.venta-item-row').forEach(row => {
            const selectLibro = row.querySelector('.select-libro-row');
            const inputCantidad = row.querySelector('.input-cantidad-row');
            const libroId = parseInt(selectLibro.value);
            const cantidad = parseInt(inputCantidad.value) || 0;
            const libro = booksCached.find(b => b.id === libroId);

            if (libro && cantidad > 0) total += libro.valorVentaPublico * cantidad;
        });
        document.getElementById('new-total-display').textContent = formatCurrency(total);
    }

    window.eliminarFilaItem = function(rowId) {
        const row = document.getElementById(rowId);
        if (row) {
            row.remove();
            calcularTotalVenta();
        }
    };

    function registrarVenta(e) {
        e.preventDefault();
        const clienteIdentificacion = document.getElementById('new-cliente').value.trim();
        const numeroRecibo = document.getElementById('new-comprobante').value.trim();
        const observaciones = document.getElementById('new-observaciones').value.trim();
        const alertModal = document.getElementById('create-modal-alert');
        alertModal.style.display = 'none';

        const items = [];
        let itemsValidos = true;

        document.querySelectorAll('.venta-item-row').forEach(row => {
            const selectLibro = row.querySelector('.select-libro-row');
            const selectLote = row.querySelector('.select-lote-row');
            const inputCantidad = row.querySelector('.input-cantidad-row');

            const libroId = parseInt(selectLibro.value);
            const lote = selectLote.value;
            const cantidad = parseInt(inputCantidad.value);

            if (!libroId || !lote || isNaN(cantidad) || cantidad <= 0) {
                itemsValidos = false;
                return;
            }

            items.push({ libroId, lote, cantidad });
        });

        if (items.length === 0 || !itemsValidos) {
            alertModal.textContent = 'Por favor, completa correctamente todos los ítems de venta.';
            alertModal.style.display = 'block';
            return;
        }

        apiCreateVenta({ 
            identificacionCliente: clienteIdentificacion, 
            numeroComprobante: numeroRecibo, 
            observaciones, 
            items 
        })
        .then(() => {
            modalCreate.style.display = 'none';
            showMainAlert('Venta registrada con éxito.', 'success', 'ventas-success-alert', 'ventas-alert');
            buscarVentas();
        })
        .catch(error => {
            alertModal.textContent = error.message;
            alertModal.style.display = 'block';
        });
    }

    window.verDetallesVenta = function(id) {
        fetch(`${API_BASE_URL}/Ventas/${id}`, { headers: getHeaders() })
        .then(res => res.json())
        .then(v => {
            document.getElementById('det-comprobante').textContent = v.numeroRecibo;
            document.getElementById('det-fecha').textContent = formatDateTime(v.fecha);
            document.getElementById('det-cliente').textContent = v.clienteNombre || 'N/A';
            document.getElementById('det-cliente-id').textContent = v.clienteIdentificacion || 'N/A';
            document.getElementById('det-vendedor').textContent = v.usuarioNombres || `ID: ${v.usuarioId}`;
            document.getElementById('det-total').textContent = formatCurrency(v.total);
            document.getElementById('det-observaciones').textContent = v.observaciones || 'Sin observaciones';

            const tbody = document.getElementById('det-items-tbody');
            tbody.innerHTML = '';

            if (v.items && v.items.length > 0) {
                v.items.forEach(item => {
                    const tr = document.createElement('tr');
                    const libroNombre = item.libroNombre || `Libro ID: ${item.libroId}`;
                    const subtotal = item.precioUnitario * item.cantidad;

                    tr.innerHTML = `
                        <td style="padding: 0.25rem 0; font-family: monospace;">${escapeHtml(libroNombre)} (Lote ${item.lote})</td>
                        <td style="text-align: right; font-family: monospace;">${item.cantidad}</td>
                        <td style="text-align: right; font-family: monospace;">${formatCurrency(item.precioUnitario)}</td>
                        <td style="text-align: right; font-family: monospace;">${formatCurrency(subtotal)}</td>
                    `;
                    tbody.appendChild(tr);
                });
            }
            modalDetail.style.display = 'flex';
        })
        .catch(err => showMainAlert(err.message, 'danger', 'ventas-success-alert', 'ventas-alert'));
    };
}


// ==========================================
// 📦 LÓGICA DE LOTES (lotes.html)
// ==========================================
function initLotes() {
    cargarLotes();
    document.getElementById('form-create-lote').addEventListener('submit', registrarLote);

    function cargarLotes() {
        const tbody = document.getElementById('table-lotes');
        tbody.innerHTML = `<tr><td colspan="2" style="text-align: center; color: var(--text-muted);">Cargando lotes...</td></tr>`;

        apiGetLotes()
        .then(lotes => {
            tbody.innerHTML = '';
            if (lotes.length === 0) {
                tbody.innerHTML = `<tr><td colspan="2" style="text-align: center; color: var(--text-muted); padding: 2rem;">No hay lotes en el sistema.</td></tr>`;
                return;
            }

            lotes.forEach(l => {
                const tr = document.createElement('tr');
                const statusBadge = l.actual 
                    ? '<span class="badge badge-success">Lote Actual</span>' 
                    : '<span class="badge badge-secondary">Disponible</span>';

                tr.innerHTML = `<td><strong>Lote ${escapeHtml(l.codigo)}</strong></td><td>${statusBadge}</td>`;
                tbody.appendChild(tr);
            });
        })
        .catch(error => {
            showMainAlert(error.message, 'danger', 'lotes-success-alert', 'lotes-alert');
            tbody.innerHTML = `<tr><td colspan="2" style="text-align: center; color: var(--danger-color); padding: 2rem;">Error al cargar lotes.</td></tr>`;
        });
    }

    function registrarLote(e) {
        e.preventDefault();
        const loteCodigo = document.getElementById('new-lote-codigo').value.trim();
        const alertBox = document.getElementById('lotes-alert');
        const successBox = document.getElementById('lotes-success-alert');
        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        apiCreateLote(loteCodigo)
        .then(() => {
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
}


// ==========================================
// 👤 LÓGICA DE PERFIL (perfil.html)
// ==========================================
function initPerfil() {
    apiGetPerfil()
    .then(user => {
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

        if (cleanRol === 'ADMIN' || cleanRol === '1') {
            if (formInputNombres) formInputNombres.disabled = false;
            if (formInputEmail) formInputEmail.disabled = false;
            if (saveBtn) saveBtn.style.display = 'block';
            if (noticeEl) noticeEl.textContent = 'Como Administrador, tienes permisos para modificar tu información directamente en este formulario.';
            
            const form = document.getElementById('form-perfil');
            if (form) form.addEventListener('submit', guardarPerfil);
        } else {
            if (noticeEl) noticeEl.textContent = 'Tu información de cuenta es de Solo Lectura. Si necesitas realizar algún cambio, comunícate con un Administrador.';
        }
    })
    .catch(error => showMainAlert(error.message, 'danger', 'perfil-success-alert', 'perfil-alert'));

    function guardarPerfil(e) {
        e.preventDefault();
        const id = document.getElementById('prof-id').value;
        const nombres = document.getElementById('prof-nombres').value.trim();
        const email = document.getElementById('prof-email').value.trim();
        const alertBox = document.getElementById('perfil-alert');
        const successBox = document.getElementById('perfil-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        apiUpdateUsuario(id, { nombres, email, rol: 1, activo: true })
        .then(data => {
            successBox.textContent = data.mensaje || 'Perfil actualizado exitosamente.';
            successBox.style.display = 'block';

            document.getElementById('prof-header-name').textContent = nombres;
            document.getElementById('user-display-name').textContent = nombres;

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

    function getRolText(rol) {
        const cleanRol = String(rol).toUpperCase();
        if (cleanRol === 'ADMIN' || cleanRol === '1') return 'Administrador';
        if (cleanRol === 'VENDEDOR' || cleanRol === '2') return 'Bibliotecario / Operador';
        return 'Invitado (Consulta)';
    }
}


// ==========================================
// 🛠️ HELPERS GLOBALES
// ==========================================
function formatCurrency(value) {
    if (value === null || value === undefined) return '$0';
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

function formatDate(isoString) {
    if (!isoString) return '-';
    const parts = isoString.split('T')[0].split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return isoString;
}

function showMainAlert(message, type, successId, dangerId) {
    const successAlert = document.getElementById(successId);
    const dangerAlert = document.getElementById(dangerId);
    
    if (successAlert) successAlert.style.display = 'none';
    if (dangerAlert) dangerAlert.style.display = 'none';

    if (type === 'success' && successAlert) {
        successAlert.textContent = message;
        successAlert.style.display = 'block';
        setTimeout(() => successAlert.style.display = 'none', 5000);
    } else if (dangerAlert) {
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
