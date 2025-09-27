document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const loginMessage = document.getElementById('login-message');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      loginMessage.style.color = 'red';
      loginMessage.textContent = 'Por favor completá todos los campos.';
      return;
    }

    try {
      const res = await fetch('http://localhost:3000/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      console.log('Login:', data);

      if (res.ok) {
        loginMessage.style.color = 'green';
        loginMessage.textContent = data.message;

        // Guardar estado de login y email para usar en home
        localStorage.setItem('loggedIn', 'true');
        localStorage.setItem('userEmail', email);
        localStorage.setItem('userRole', data.user.role); // 🔹 guardamos rol
        // Si el backend devuelve role o info adicional, podés guardarla también
        // localStorage.setItem('userRole', data.user.role);
        localStorage.setItem('userId', data.user.id);
        console.log('userId guardado en localStorage:', data.user.id);
        // Redirigir al home después de 1 segundo
        // Redirigir según rol
      setTimeout(() => {
        if (data.user && data.user.role === 'admin') {
          window.location.href = 'administrador.html';
      } else {
      window.location.href = 'home.html';
      }
    }, 1000);
    
      } else {
        loginMessage.style.color = 'red';
        loginMessage.textContent = data.error || 'Error en el login.';
      }
    } catch (err) {
      console.error('Error en login:', err);
      loginMessage.style.color = 'red';
      loginMessage.textContent = 'Error de conexión con el servidor.';
    }
  });
});

