document.addEventListener('DOMContentLoaded', () => {
  // 🔹 Seguridad básica de sesión
  if (localStorage.getItem('loggedIn') !== 'true') {
    window.location.href = 'index.html';
    return;
  }

  const userEmail = localStorage.getItem('userEmail');
  console.log('Usuario logueado:', userEmail);

 // 🔹 Botón "Mi perfil"
const btnProfile = document.getElementById('btn-profile');
const profileIconImg = btnProfile.querySelector('img'); // 🔹 Imagen dentro del botón

// 🔹 Email del usuario logueado
const myEmail = localStorage.getItem('userEmail');

if (myEmail) {
  fetch('http://localhost:3000/api/users/account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: myEmail })
  })
  .then(res => res.json())
  .then(data => {
    console.log('[Perfil Botón] Datos recibidos:', data); // 🔹 Debug
    profileIconImg.src = (data.profilePic || data.foto_perfil) && (data.profilePic || data.foto_perfil).trim() !== ''
      ? (data.profilePic || data.foto_perfil)
      : 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
  })
  .catch(err => {
    console.error('[Perfil Botón] Error cargando foto:', err);
    profileIconImg.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
  });
} else {
  console.warn('[Perfil Botón] No hay email logueado en localStorage');
  profileIconImg.src = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
}

// 🔹 Acción al hacer click → cargar tu perfil
btnProfile.addEventListener('click', () => {
  localStorage.removeItem('viewingUserEmail'); // 🔹 Limpiamos para ver tu propio perfil
  window.location.href = 'perfil.html';
});



  // 🔹 Logout
  const logoutBtn = document.getElementById('logout-btn');
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('loggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    localStorage.removeItem('viewingUserEmail');
    window.location.href = 'index.html';
  });

  // --- Buscador ---
  const searchBtn = document.getElementById('search-btn');
  const searchInput = document.getElementById('search-input');
  const resultsDiv = document.getElementById('results');

  searchBtn.addEventListener('click', async () => {
    const query = searchInput.value.trim();
    if (!query) {
      resultsDiv.innerHTML = '<p>Ingresa un término de búsqueda</p>';
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/api/users/search?name=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Error en la búsqueda');

      const results = await response.json();
      resultsDiv.innerHTML = '';

      if (results.length === 0) {
        resultsDiv.innerHTML = '<p>No se encontraron resultados</p>';
        return;
      }

      results.forEach(user => {
        // 🔹 Crear mini tarjeta con foto por URL
        const card = document.createElement('div');
        card.className = 'user-card';
        card.innerHTML = `
          <img src="${user.profilePic || ''}" alt="Foto de perfil">
          <span>${user.name}</span>
        `;

        // 🔹 Click: redirige a perfil.html del usuario seleccionado
        card.addEventListener('click', () => {
          localStorage.setItem('viewingUserEmail', user.email); //tu propio usuario
           localStorage.setItem('viewingUserName', user.name);   // necesario para cargar perfil ajeno
          window.location.href = 'perfil.html';
        });

        resultsDiv.appendChild(card);
      });

    } catch (err) {
      console.error(err);
      resultsDiv.innerHTML = '<p>Error al buscar usuarios</p>';
    }
  });
});
