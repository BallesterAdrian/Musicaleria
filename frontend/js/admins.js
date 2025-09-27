document.addEventListener('DOMContentLoaded', async () => {
  const tableBody = document.querySelector('#users-table tbody');
  const logoutBtn = document.getElementById('logout-btn');

  // 🔹 Logout
  logoutBtn.addEventListener('click', () => {
    localStorage.clear();
    window.location.href = 'index.html';
  });

  // 🔹 Función para cargar usuarios
  async function loadUsers() {
    try {
      const res = await fetch('http://localhost:3000/api/admin/users', {
        headers: { 
          'Content-Type': 'application/json',
          'x-user-role': localStorage.getItem('userRole') // enviamos rol al backend
        }
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Error cargando usuarios.');
      }

      const users = await res.json();

      tableBody.innerHTML = '';
      users.forEach(user => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${user.id}</td>
          <td>${user.name}</td>
          <td>${user.email}</td>
          <td>${user.role}</td>
          <td><button class="delete-btn" data-id="${user.id}">Eliminar</button></td>
        `;
        tableBody.appendChild(tr);

        // 🔹 Evento eliminar
        tr.querySelector('.delete-btn').addEventListener('click', async () => {
          if (confirm(`¿Querés eliminar al usuario "${user.name}"?`)) {
            try {
              const delRes = await fetch(`http://localhost:3000/api/admin/users/${user.id}`, {
                method: 'DELETE',
                headers: { 
                  'Content-Type': 'application/json',
                  'x-user-role': localStorage.getItem('userRole') // enviamos rol al backend
                }
              });

              if (delRes.ok) {
                tr.remove();
              } else {
                const delData = await delRes.json();
                alert(delData.error || 'Error al eliminar usuario.');
              }
            } catch (err) {
              console.error(err);
              alert('Error de conexión al eliminar.');
            }
          }
        });
      });

    } catch (err) {
      console.error('Error cargando usuarios:', err);
      tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">${err.message}</td></tr>`;
    }
  }

  // 🔹 Ejecutar carga inicial
  loadUsers();
});

