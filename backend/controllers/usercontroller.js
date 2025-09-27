const bcrypt = require('bcrypt');
const crypto = require('crypto'); // Para generar token
const User = require('../models/user');

// Roles válidos (deberían coincidir con la tabla roles)
const validRoles = ['comun', 'artista', 'admin'];

// Función para generar token aleatorio
function generateToken() {
  return crypto.randomBytes(4).toString('hex');
}

// Registro de usuario
exports.registerUser = async (req, res) => {
  console.log('🚀 registerUser fue llamado');
  const { name, email, password, role } = req.body;

  // Validación básica de campos
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
  }

  // Validar que el rol sea válido
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Rol inválido.' });
  }

  User.emailExists(email, async (err, exists) => {
    if (err) return res.status(500).json({ error: 'Error al verificar email.' });
    if (exists) return res.status(409).json({ error: 'El Gmail ya está en uso.' });

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const token = generateToken();
      const expiration = new Date(Date.now() + 15 * 60 * 1000); // 15 min desde ahora

      User.addToWaitingList(
        { name, email, password: hashedPassword, role, token, expiration },
        (err, result) => {
          if (err) {
            console.error('Error al registrar:', err);
            return res.status(500).json({ error: 'Error al registrar.' });
          }

          // Mostramos el token en consola
          console.log('==============================');
          console.log('Usuario en espera de validación');
          console.log('Email:', email);
          console.log('Token:', token);
          console.log('Válido hasta:', expiration.toLocaleString());
          console.log('==============================');

          res.status(201).json({ message: 'Usuario en espera de aprobación.' });
        }
      );
    } catch (err) {
      res.status(500).json({ error: 'Error al encriptar la contraseña.' });
    }
  });
};

// Verificación de token
exports.verifyToken = (req, res) => {
  const { email, token } = req.body;

  User.verifyToken(email, token, (err, user) => {
    if (err || !user) {
      console.log('[ERROR] Token inválido o usuario no encontrado.');
      return res.status(400).json({ error: 'Token incorrecto o usuario no encontrado.' });
    }

    // Pasar de waiting_list a users (no modificar)
    User.moveToUsers(user, (err2) => {
      if (err2) return res.status(500).json({ error: 'Error al registrar usuario.' });

      // Eliminar de waiting_list (no modificar)
      User.removeFromWaitingList(email, (err3) => {
        if (err3) return res.status(500).json({ error: 'Error al limpiar lista de espera.' });

        console.log(`[VALIDACIÓN COMPLETA] ${user.name} ha sido registrado correctamente.`);
        res.json({ message: 'Token verificado. Usuario activado correctamente.' });
      });
    });
  });
};

// Obtener datos de cuenta aprobada (sin modificar)
exports.account = (req, res) => {
  const { email } = req.body;

  User.getAccountByEmail(email, (err, user) => {
    if (err) return res.status(500).json({ error: 'Error en la base de datos.' });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado o no aprobado.' });

    res.json(user);
  });
};

// Login usuario
exports.loginUser = (req, res) => {
  const { email, password } = req.body;
  console.log('🚀 loginUser fue llamado');

  if (!email || !password) {
    console.log('[ERROR] Faltan email o contraseña');
    return res.status(400).json({ error: 'Email y contraseña son obligatorios.' });
  }

  User.getAccountByEmail(email, async (err, user) => {
    if (err) {
      console.log('[ERROR] Error en la base de datos:', err);
      return res.status(500).json({ error: 'Error en la base de datos.' });
    }
    if (!user) {
      console.log(`[ERROR] Usuario no encontrado: ${email}`);
      return res.status(404).json({ error: 'Usuario no encontrado o no aprobado.' });
    }

    try {
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        console.log(`[ERROR] Contraseña incorrecta para: ${email}`);
        return res.status(401).json({ error: 'Contraseña incorrecta.' });
      }

      console.log(`[SUCCESS] Usuario logueado correctamente: ${email}`);
      // Devuelvo también el rol para control en frontend
      res.json({ message: 'Login exitoso.', user: { name: user.name, email: user.email, role: user.role } });
    } catch (compareError) {
      console.log('[ERROR] Error comparando contraseña:', compareError);
      res.status(500).json({ error: 'Error interno al verificar contraseña.' });
    }
  });
};

// Función para validar que el usuario es artista
function checkIsArtista(user) {
  return user && user.role === 'artista';
}

// Agregar un link del artista
exports.addArtistaLink = (req, res) => {
  console.log('🚀 addArtistaLink fue llamado');

  const { email, tipo, url } = req.body; // tipo: youtube, spotify, ig, web, drive, otros

  if (!email || !tipo || !url) {
    console.error('[ERROR addArtistaLink] Faltan parámetros.');
    return res.status(400).json({ error: 'Faltan parámetros.' });
  }

  // Obtener usuario para validar rol
  User.getAccountByEmail(email, (err, user) => {
    if (err) {
      console.error('[ERROR addArtistaLink] Error DB al buscar usuario:', err);
      return res.status(500).json({ error: 'Error en la base de datos.' });
    }
    if (!checkIsArtista(user)) {
      console.warn('[WARN addArtistaLink] Usuario no es artista o no encontrado.');
      return res.status(403).json({ error: 'Solo artistas pueden agregar links.' });
    }

    // Insertar link en artista_links
    const sql = 'INSERT INTO artista_links (user_email, tipo, url) VALUES (?, ?, ?)';
    db.query(sql, [email, tipo, url], (error, result) => {
      if (error) {
        console.error('[ERROR addArtistaLink] Error insertando link:', error);
        return res.status(500).json({ error: 'Error al guardar el link.' });
      }

      console.log('[SUCCESS addArtistaLink] Link agregado con éxito para', email);
      res.json({ message: 'Link agregado correctamente.' });
    });
  });
};

// Obtener todos los links de un artista
exports.getArtistaLinks = (req, res) => {
  console.log('🚀 getArtistaLinks fue llamado');

  const { email } = req.params; // Asumimos que el email llega por params

  if (!email) {
    console.error('[ERROR getArtistaLinks] Falta email.');
    return res.status(400).json({ error: 'Falta email.' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err) {
      console.error('[ERROR getArtistaLinks] Error DB al buscar usuario:', err);
      return res.status(500).json({ error: 'Error en la base de datos.' });
    }
    if (!checkIsArtista(user)) {
      console.warn('[WARN getArtistaLinks] Usuario no es artista o no encontrado.');
      return res.status(403).json({ error: 'Solo artistas tienen links.' });
    }

    const sql = 'SELECT id, tipo, url FROM artista_links WHERE user_email = ?';
    db.query(sql, [email], (error, results) => {
      if (error) {
        console.error('[ERROR getArtistaLinks] Error consultando links:', error);
        return res.status(500).json({ error: 'Error al obtener los links.' });
      }

      console.log('[SUCCESS getArtistaLinks] Links obtenidos para', email);
      res.json(results);
    });
  });
};

// Borrar un link por ID (y validar que el usuario es el dueño y artista)
exports.deleteArtistaLink = (req, res) => {
  console.log('🚀 deleteArtistaLink fue llamado');

  const { email, linkId } = req.body;

  if (!email || !linkId) {
    console.error('[ERROR deleteArtistaLink] Faltan parámetros.');
    return res.status(400).json({ error: 'Faltan parámetros.' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err) {
      console.error('[ERROR deleteArtistaLink] Error DB al buscar usuario:', err);
      return res.status(500).json({ error: 'Error en la base de datos.' });
    }
    if (!checkIsArtista(user)) {
      console.warn('[WARN deleteArtistaLink] Usuario no es artista o no encontrado.');
      return res.status(403).json({ error: 'Solo artistas pueden borrar links.' });
    }

    // Validar que el link pertenece a este usuario
    const sqlCheck = 'SELECT id FROM artista_links WHERE id = ? AND user_email = ?';
    db.query(sqlCheck, [linkId, email], (errCheck, results) => {
      if (errCheck) {
        console.error('[ERROR deleteArtistaLink] Error validando link:', errCheck);
        return res.status(500).json({ error: 'Error validando el link.' });
      }
      if (results.length === 0) {
        console.warn('[WARN deleteArtistaLink] Link no pertenece al usuario o no existe.');
        return res.status(404).json({ error: 'Link no encontrado o no pertenece al usuario.' });
      }

      // Borrar el link
      const sqlDelete = 'DELETE FROM artista_links WHERE id = ?';
      db.query(sqlDelete, [linkId], (errDel) => {
        if (errDel) {
          console.error('[ERROR deleteArtistaLink] Error borrando link:', errDel);
          return res.status(500).json({ error: 'Error borrando el link.' });
        }

        console.log('[SUCCESS deleteArtistaLink] Link borrado con éxito para', email);
        res.json({ message: 'Link borrado correctamente.' });
      });
    });
  });
};
//actualizar usuario
exports.updateProfile = (req, res) => {
  console.log('🚀 updateProfile fue llamado');

  const { email, phone, backgroundColor, youtube, googleDrive, spotify, instagram, website, profilePic } = req.body;

  if (!email) {
    console.log('[ERROR] Falta el email para identificar usuario');
    return res.status(400).json({ error: 'Email es obligatorio para identificar usuario.' });
  }

  // Armar el JSON para links y demás según como esté en la base
  // (ajustá aquí si tu tabla tiene un campo para links o para cada uno separado)
  const links = JSON.stringify({ youtube, googleDrive, spotify, instagram, website });

  // Ahora mandamos un objeto con las claves que el modelo espera
  const updateData = {
    telefono: phone || null,
    color_fondo: backgroundColor || '#ffffff',
    links,
    foto_perfil: profilePic || null
  };

  User.updateProfile(email, updateData, (err, result) => {
    if (err) {
      console.error('❌ Error al actualizar perfil:', err);
      return res.status(500).json({ error: 'Error al actualizar perfil.' });
    }

    console.log('✅ Perfil actualizado con éxito para:', email);
    res.json({ message: 'Perfil actualizado correctamente.' });
  });
};

// Controlador para la búsqueda
exports.searchUser = (req, res) => {
  const query = req.query.name;
  console.log("Query de búsqueda:", query);

  if (!query) return res.json([]);

  User.searchByName(query, (err, results) => {
    if (err) {
      console.error("Error en searchByName:", err);
      return res.status(500).json({ error: "Error en el servidor" });
    }

    console.log("Resultados de la DB:", results);

    const users = results.map(user => ({
      name: user.name,
      email: user.email,
      profilePic: user.profilePic || ''
    }));

    res.json(users);
  });
};


// Controlador para obtener un usuario exacto por nombre (perfil)
exports.getUserByName = (req, res) => {
  const name = req.params.name;

  User.findExactByName(name, (err, user) => {
    if (err) {
      if (err.kind === "not_found") {
        return res.status(404).json({ message: `No se encontró el usuario ${name}` });
      }
      return res.status(500).json({ message: "Error en el servidor" });
    }

    res.json({
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || "",
      backgroundColor: user.backgroundColor || "#ffffff",
      profilePic: user.profilePic || "",
      links: user.links || "{}"
    });
  });
};
