document.addEventListener('DOMContentLoaded', () => {
  // ✅ Seguridad básica de sesión
  if (localStorage.getItem('loggedIn') !== 'true') {
    window.location.href = 'index.html';
    return;
  }

  // 🔹 MODIFICADO: Email del usuario logueado
  const myEmail = localStorage.getItem('userEmail');
  // 🔹 MODIFICADO: Email del perfil a visualizar (propio si no hay otro)
  const viewingEmail = localStorage.getItem('viewingUserEmail') || myEmail;
  const isOwnProfile = myEmail === viewingEmail; // 🔹 MODIFICADO: Flag para saber si es propio

  // --- Elementos del DOM ---
  const viewSection = document.getElementById('profile-view');
  const formSection = document.getElementById('profile-form');
  const msg = document.getElementById('profile-message');

  const imgViewPhoto = document.getElementById('view-photo');
  const h2ViewName   = document.getElementById('view-name');
  const pViewPhone   = document.getElementById('view-phone');
  const divViewLinks = document.getElementById('view-links');

  // Inputs del form
  const inPhone   = document.getElementById('phone');
  const inPhoto   = document.getElementById('photo');
  const inYouTube = document.getElementById('youtube');
  const inGDrive  = document.getElementById('gdrive');
  const inSpotify = document.getElementById('spotify');
  const inIG      = document.getElementById('instagram');
  const inWeb     = document.getElementById('website');
  const inBgColor = document.getElementById('bgcolor');

  const linkInputs = [
    { id: 'youtube',  el: inYouTube, label: null },
    { id: 'gdrive',   el: inGDrive,  label: null },
    { id: 'spotify',  el: inSpotify, label: null },
    { id: 'instagram',el: inIG,      label: null },
    { id: 'website',  el: inWeb,     label: null },
  ];
  linkInputs.forEach(item => item.label = item.el?.parentElement || null);

  const roleLinks = {
    comun:   [],
    artista: ['youtube', 'gdrive', 'spotify', 'instagram', 'website']
  };

  function hideLabelAndInput(item, hide = true) {
    if (!item || !item.el) return;
    const display = hide ? 'none' : '';
    if (item.label) item.label.style.display = display;
    item.el.style.display = display;
  }

  function setFormVisibilityByRole(role) {
    const allowed = new Set(roleLinks[role] || []);
    linkInputs.forEach(item => {
      const shouldShow = allowed.has(item.id);
      hideLabelAndInput(item, !shouldShow);
      if (!shouldShow) item.el.value = '';
    });
  }

  function renderProfile(data) {
    document.body.style.backgroundColor = data.backgroundColor || data.color_fondo || '#ffffff';
    imgViewPhoto.src = data.profilePic || data.foto_perfil || '';
    h2ViewName.textContent = data.name || '';
    pViewPhone.textContent = data.phone || data.telefono || '';

    const links = [];
    const role = data.role || 'comun';
    const canShow = new Set(roleLinks[role] || []);

    if (canShow.has('youtube')   && data.youtube)       links.push(`<a href="${data.youtube}" target="_blank">YouTube</a>`);
    if (canShow.has('gdrive')    && data.googleDrive)  links.push(`<a href="${data.googleDrive}" target="_blank">Drive</a>`);
    if (canShow.has('spotify')   && data.spotify)      links.push(`<a href="${data.spotify}" target="_blank">Spotify</a>`);
    if (canShow.has('instagram') && data.instagram)    links.push(`<a href="${data.instagram}" target="_blank">Instagram</a>`);
    if (canShow.has('website')   && data.website)      links.push(`<a href="${data.website}" target="_blank">Web</a>`);

    divViewLinks.innerHTML = links.join(' | ');

    // 🔹 MODIFICADO: Si es ajeno, ocultamos botón de edición y deshabilitamos inputs
    if (!isOwnProfile) {
      document.getElementById('edit-btn').style.display = 'none';
      formSection.querySelectorAll('input, button[type="submit"]').forEach(el => el.disabled = true);
    } else {
      // 🔹 MODIFICADO: Perfil propio muestra todo
      document.getElementById('edit-btn').style.display = '';
      formSection.querySelectorAll('input, button[type="submit"]').forEach(el => el.disabled = false);
    }

    console.log('[Perfil] Vista actualizada con:', { role, ...data, isOwnProfile });
  }

  function fillForm(data) {
    inPhone.value   = data.phone || data.telefono || '';
    inPhoto.value   = data.profilePic || data.foto_perfil || '';
    inYouTube.value = data.youtube || '';
    inGDrive.value  = data.googleDrive || data.gdrive || '';
    inSpotify.value = data.spotify || '';
    inIG.value      = data.instagram || '';
    inWeb.value     = data.website || '';
    inBgColor.value = data.backgroundColor || data.color_fondo || '#ffffff';
  }

  async function loadProfile() {
    try {
      const res = await fetch('http://localhost:3000/api/users/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: viewingEmail }) // 🔹 MODIFICADO: usamos viewingEmail
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Error al cargar datos');

      const profile = {
        role: data.role || localStorage.getItem('userRole') || 'comun',
        name: data.name || data.nombre || '',
        phone: data.phone || data.telefono || '',
        backgroundColor: data.backgroundColor || data.color_fondo || '#ffffff',
        profilePic: data.profilePic || data.foto_perfil || ''
      };

      if (data.links) {
        let parsed = {};
        if (typeof data.links === 'string') {
          try { parsed = JSON.parse(data.links); } catch(e){ parsed = {}; }
        } else if (typeof data.links === 'object') parsed = data.links;

        profile.youtube     = parsed.youtube || '';
        profile.googleDrive = parsed.googleDrive || parsed.gdrive || '';
        profile.spotify     = parsed.spotify || '';
        profile.instagram   = parsed.instagram || '';
        profile.website     = parsed.website || '';
      } else {
        profile.youtube     = data.youtube || '';
        profile.googleDrive = data.googleDrive || data.gdrive || '';
        profile.spotify     = data.spotify || '';
        profile.instagram   = data.instagram || '';
        profile.website     = data.website || '';
      }

      localStorage.setItem('userRole', profile.role);
      setFormVisibilityByRole(profile.role);

      renderProfile(profile);
      fillForm(profile);

      viewSection.classList.remove('hidden');
      formSection.classList.add('hidden');

    } catch (error) {
      console.error('[Perfil] Error cargando datos:', error);
      msg.style.color = 'red';
      msg.textContent = 'No se pudieron cargar los datos del perfil.';
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    if (!isOwnProfile) return; // 🔹 MODIFICADO: seguridad extra, nadie más puede guardar

    const role = localStorage.getItem('userRole') || 'comun';
    const payload = {
      email: myEmail,
      phone: inPhone.value,
      backgroundColor: inBgColor.value,
      profilePic: inPhoto.value
    };

    if (role === 'artista') {
      payload.youtube     = inYouTube.value;
      payload.googleDrive = inGDrive.value;
      payload.spotify     = inSpotify.value;
      payload.instagram   = inIG.value;
      payload.website     = inWeb.value;
    }

    try {
      const res = await fetch('http://localhost:3000/api/users/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Error al guardar');

      msg.style.color = 'green';
      msg.textContent = 'Perfil actualizado correctamente.';
      await loadProfile();

      setTimeout(() => {
        formSection.classList.add('hidden');
        viewSection.classList.remove('hidden');
      }, 200);
    } catch (error) {
      console.error('[Perfil] Error guardando perfil:', error);
      msg.style.color = 'red';
      msg.textContent = error.message;
    }
  }

  // --- Eventos ---
  document.getElementById('edit-btn').addEventListener('click', () => {
    if (!isOwnProfile) return; // 🔹 MODIFICADO: nadie más puede editar
    formSection.classList.remove('hidden');
    viewSection.classList.add('hidden');
    msg.textContent = '';
  });

  document.getElementById('cancel-btn').addEventListener('click', () => {
    formSection.classList.add('hidden');
    viewSection.classList.remove('hidden');
    msg.textContent = '';
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('loggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    localStorage.removeItem('viewingUserEmail'); // 🔹 MODIFICADO: limpiamos al salir
    window.location.href = 'index.html';
  });

 formSection.addEventListener('submit', saveProfile);
 
  // --- Inicialización ---
  loadProfile();
});

async function loadOtherProfileByName(name) {
  try {
    const res = await fetch(`http://localhost:3000/api/users/byName/${encodeURIComponent(name)}`);
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || 'Error al cargar perfil ajeno');

    const profile = {
      role: data.role || 'comun',
      name: data.name || '',
      phone: data.phone || '',
      backgroundColor: data.backgroundColor || '#ffffff',
      profilePic: data.profilePic || ''
    };

    if (data.links) {
      let parsed = {};
      if (typeof data.links === 'string') {
        try { parsed = JSON.parse(data.links); } catch(e){ parsed = {}; }
      } else if (typeof data.links === 'object') parsed = data.links;

      profile.youtube     = parsed.youtube || '';
      profile.googleDrive = parsed.googleDrive || parsed.gdrive || '';
      profile.spotify     = parsed.spotify || '';
      profile.instagram   = parsed.instagram || '';
      profile.website     = parsed.website || '';
    }

    // 👀 Para perfiles ajenos NO rellenamos formulario, solo mostramos
    renderProfile(profile);
    viewSection.classList.remove('hidden');
    formSection.classList.add('hidden');

  } catch (error) {
    console.error('[Perfil] Error cargando perfil ajeno:', error);
    msg.style.color = 'red';
    msg.textContent = 'No se pudo cargar el perfil buscado.';
  }
}

// 🔹 Al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  const searchedUserName = localStorage.getItem('viewingUserName');

  if (searchedUserName) {
    // Cargar perfil buscado
    loadOtherProfileByName(searchedUserName);
    // Limpiar para la próxima vez
    localStorage.removeItem('viewingUserName');
  } 
  
});
