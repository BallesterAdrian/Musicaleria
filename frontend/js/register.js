document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('register-form');
  const registerMessage = document.getElementById('register-message');

  const tokenForm = document.getElementById('token-form');
  const tokenEmailInput = document.getElementById('token-email');
  const tokenInput = document.getElementById('token-input');
  const tokenMessage = document.getElementById('token-message');

  // Registro de usuario
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    const userData = { name, email, password, role };

    try {
      const res = await fetch('http://localhost:3000/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });

      const data = await res.json();
      console.log('Registro:', data);

      if (res.ok) {
        registerMessage.style.color = 'green';
        registerMessage.textContent = data.message;

        // Ocultar formulario registro y mostrar formulario token
        registerForm.style.display = 'none';
        tokenForm.style.display = 'block';

        // Poner el email en readonly en el formulario token
        tokenEmailInput.value = email;
      } else {
        registerMessage.style.color = 'red';
        registerMessage.textContent = data.error || 'Error en el registro.';
      }
    } catch (err) {
      console.error('Error al registrar:', err);
      registerMessage.style.color = 'red';
      registerMessage.textContent = 'Error de conexión con el servidor.';
    }
  });

  // Verificación de token
  tokenForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = tokenEmailInput.value;
    const token = tokenInput.value.trim();

    if (!token) {
      tokenMessage.style.color = 'red';
      tokenMessage.textContent = 'Por favor ingrese el token.';
      return;
    }

    try {
      const res = await fetch('http://localhost:3000/api/users/verify-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token })
      });

      const data = await res.json();
      console.log('Verificación token:', data);

      if (res.ok) {
        tokenMessage.style.color = 'green';
        tokenMessage.textContent = 'Token verificado con éxito. Usuario activado.';

        // Guardar en localStorage que el usuario está logueado
        localStorage.setItem('loggedIn', 'true');
        localStorage.setItem('userEmail', email);
        // Podés guardar también el role si querés:
        // localStorage.setItem('userRole', data.role);

        // Redirigir al home después de 1 segundo
        setTimeout(() => {
          window.location.href = 'home.html';
        }, 1000);

      } else {
        tokenMessage.style.color = 'red';
        tokenMessage.textContent = data.error || 'Token inválido o expirado.';
      }
    } catch (err) {
      console.error('Error verificando token:', err);
      tokenMessage.style.color = 'red';
      tokenMessage.textContent = 'Error de conexión con el servidor.';
    }
  });
});


