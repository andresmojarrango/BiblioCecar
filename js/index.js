// Lógica de autenticación e interfaz de inicio de sesión

document.addEventListener('DOMContentLoaded', () => {
    // Referencias DOM
    const loginBox = document.getElementById('login-box');
    const forgotBox = document.getElementById('forgot-box');
    const resetBox = document.getElementById('reset-box');

    const formLogin = document.getElementById('form-login');
    const formForgot = document.getElementById('form-forgot');
    const formReset = document.getElementById('form-reset');

    const linkForgot = document.getElementById('link-forgot-password');
    const linkBack1 = document.getElementById('link-back-login');
    const linkBack2 = document.getElementById('link-back-login2');

    // Cambios de vistas (Flipping cards)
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
        
        // Limpiar alertas
        document.querySelectorAll('.alert').forEach(a => a.style.display = 'none');
        
        boxToShow.style.display = 'block';
    }

    // Iniciar Sesión (POST /api/Seguridad/iniciar-sesion)
    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const alertBox = document.getElementById('login-alert');
        const successBox = document.getElementById('login-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        fetch(`${API_BASE_URL}/Seguridad/iniciar-sesion`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => { throw new Error(err.mensaje || 'Error al iniciar sesión'); });
            }
            return response.json();
        })
        .then(data => {
            // Guardar sesión
            localStorage.setItem('token', data.token);
            localStorage.setItem('usuario', JSON.stringify(data.usuario));

            successBox.textContent = '¡Inicio de sesión exitoso! Redirigiendo...';
            successBox.style.display = 'block';

            // Redirigir según rol
            setTimeout(() => {
                const rol = String(data.usuario.rol).toUpperCase();
                if (rol === 'ADMIN' || rol === '1' || rol === 'VENDEDOR' || rol === '2') {
                    window.location.href = 'dashboard.html';
                } else {
                    window.location.href = 'libros.html';
                }
            }, 1000);
        })
        .catch(error => {
            alertBox.textContent = error.message;
            alertBox.style.display = 'block';
        });
    });

    // Iniciar Sesión como Invitado (Sin credenciales)
    const btnGuest = document.getElementById('btn-guest-login');
    if (btnGuest) {
        btnGuest.addEventListener('click', () => {
            localStorage.setItem('token', 'mock-guest-token');
            localStorage.setItem('usuario', JSON.stringify({
                id: 0,
                identificacion: 'INV-000',
                nombres: 'Invitado de Consulta',
                email: 'invitado@cecar.edu.co',
                rol: '3', // Rol Invitado/Consulta
                activo: true
            }));

            const successBox = document.getElementById('login-success-alert');
            successBox.textContent = 'Accediendo como Invitado...';
            successBox.style.display = 'block';

            setTimeout(() => {
                window.location.href = 'libros.html';
            }, 800);
        });
    }

    // Solicitar Restablecimiento (POST /api/Seguridad/solicitar-restablecimiento)
    formForgot.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('forgot-email').value.trim();
        const alertBox = document.getElementById('forgot-alert');
        const successBox = document.getElementById('forgot-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        fetch(`${API_BASE_URL}/Seguridad/solicitar-restablecimiento`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => { throw new Error(err.mensaje || 'No se pudo enviar la solicitud'); });
            }
            return response.json();
        })
        .then(data => {
            successBox.textContent = data.mensaje || 'Código enviado. Redirigiendo para restablecer...';
            successBox.style.display = 'block';

            setTimeout(() => {
                showBox(resetBox);
            }, 2000);
        })
        .catch(error => {
            alertBox.textContent = error.message;
            alertBox.style.display = 'block';
        });
    });

    // Restablecer Contraseña (POST /api/Seguridad/restablecer-contrasena)
    formReset.addEventListener('submit', (e) => {
        e.preventDefault();

        const codigo = document.getElementById('reset-code').value.trim();
        const newPassword = document.getElementById('reset-password').value;
        const alertBox = document.getElementById('reset-alert');
        const successBox = document.getElementById('reset-success-alert');

        alertBox.style.display = 'none';
        successBox.style.display = 'none';

        fetch(`${API_BASE_URL}/Seguridad/restablecer-contrasena`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ codigo, newPassword })
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => { throw new Error(err.mensaje || 'No se pudo restablecer la contraseña'); });
            }
            return response.json();
        })
        .then(data => {
            // Mostrar éxito en el login
            showBox(loginBox);
            const loginSuccess = document.getElementById('login-success-alert');
            loginSuccess.textContent = data.mensaje || 'Contraseña restablecida con éxito. Inicia sesión.';
            loginSuccess.style.display = 'block';
            
            formReset.reset();
        })
        .catch(error => {
            alertBox.textContent = error.message;
            alertBox.style.display = 'block';
        });
    });
});
