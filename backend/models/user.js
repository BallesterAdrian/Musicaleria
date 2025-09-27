const db = require('../db');

// Agregar usuario a la lista de espera (waiting_list)
exports.addToWaitingList = (userData, callback) => {
    const { name, email, password, role, token, expiration } = userData;
    const query = `
        INSERT INTO waiting_list (name, email, password, role, token, token_expiration)
        VALUES (?, ?, ?, ?, ?, ?)
    `;
    db.query(query, [name, email, password, role, token, expiration], (err, result) => {
        if (err) {
            console.error('❌ Error al insertar en waiting_list:', err);
        } else {
            console.log('✅ Usuario insertado correctamente en waiting_list:', result);
        }
        callback(err, result);
    });
};


// Verificar si el email ya existe en waiting_list o users
exports.emailExists = (email, callback) => {
    const query = `
        SELECT email FROM users WHERE email = ?
        UNION
        SELECT email FROM waiting_list WHERE email = ?
    `;
    db.query(query, [email, email], (err, results) => {
        if (err) {
            console.error('Error en la consulta de verificación:', err);
            return callback(err, false);
        }
        callback(null, results.length > 0);
    });
};

// ✅ Verifica si el token y email coinciden
exports.verifyToken = (email, token, callback) => {
    const query = 'SELECT * FROM waiting_list WHERE email = ? AND token = ? AND token_expiration > NOW()';
    db.query(query, [email, token], (err, result) => {
        if (err || result.length === 0) {
            console.error('❌ Token inválido o vencido para', email);
            return callback(err || null, null);
        }
        callback(null, result[0]);
    });
};


// ✅ Inserta al usuario en la tabla users
exports.moveToUsers = (user, callback) => {
    const query = 'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)';
    db.query(query, [user.name, user.email, user.password, user.role], (err, result) => {
        if (err) {
            console.error('❌ Error al insertar en users:', err);
        } else {
            console.log('✅ Usuario movido a tabla users:', result);
        }
        callback(err, result);
    });
};

// ✅ Elimina al usuario de la waiting_list
exports.removeFromWaitingList = (email, callback) => {
    const query = 'DELETE FROM waiting_list WHERE email = ?';
    db.query(query, [email], (err, result) => {
        if (err) {
            console.error('❌ Error al eliminar de waiting_list:', err);
        } else {
            console.log('🧹 Usuario eliminado de waiting_list:', result);
        }
        callback(err, result);
    });
};

exports.getAccountByEmail = (email, callback) => {
  const query = 'SELECT * FROM users WHERE email = ?';
  db.query(query, [email], (err, result) => {
    if (err) return callback(err, null);
    if (result.length === 0) return callback(null, null);
    callback(null, result[0]);
  });
};

// Agregar un link para artista
exports.addArtistaLink = (linkData, callback) => {
  const { user_email, tipo, url } = linkData;
  const query = `INSERT INTO artista_links (user_email, tipo, url) VALUES (?, ?, ?)`;
  db.query(query, [user_email, tipo, url], (err, result) => {
    if (err) {
      console.error('❌ Error al insertar link artista:', err);
    } else {
      console.log('✅ Link artista insertado:', result);
    }
    callback(err, result);
  });
};

// Obtener todos los links de un artista por email
exports.getArtistaLinksByEmail = (email, callback) => {
  const query = `SELECT id, tipo, url FROM artista_links WHERE user_email = ?`;
  db.query(query, [email], (err, results) => {
    if (err) {
      console.error('❌ Error al obtener links artista:', err);
      return callback(err, null);
    }
    console.log(`✅ Links artista obtenidos para ${email}:`, results.length);
    callback(null, results);
  });
};

// Borrar link por id y email para validar propietario
exports.deleteArtistaLinkById = (id, email, callback) => {
  // Validamos que el link pertenezca a ese usuario antes de borrar
  const queryCheck = `SELECT id FROM artista_links WHERE id = ? AND user_email = ?`;
  db.query(queryCheck, [id, email], (err, result) => {
    if (err) {
      console.error('❌ Error validando link para borrar:', err);
      return callback(err);
    }
    if (result.length === 0) {
      console.warn('⚠️ Link no pertenece al usuario o no existe');
      return callback(new Error('Link no encontrado o sin permiso'));
    }
    // Si pasa la validación, borramos
    const queryDelete = `DELETE FROM artista_links WHERE id = ?`;
    db.query(queryDelete, [id], (errDel, resDel) => {
      if (errDel) {
        console.error('❌ Error borrando link artista:', errDel);
        return callback(errDel);
      }
      console.log('✅ Link artista borrado:', id);
      callback(null, resDel);
    });
  });
};
//actualizar perfil 
exports.updateProfile = (email, profileData, callback) => {
  const { telefono, color_fondo, links, foto_perfil } = profileData;

  const query = `
    UPDATE users
    SET telefono = ?, color_fondo = ?, links = ?, foto_perfil = ?
    WHERE email = ?
  `;

  db.query(query, [telefono, color_fondo, links, foto_perfil, email], (err, result) => {
    if (err) {
      console.error('❌ Error en consulta actualización perfil:', err);
      return callback(err);
    }
    callback(null, result);
  });
};
// Buscar usuarios por nombre usando LIKE
exports.searchByName = (name, callback) => {
  if (!name) return callback(null, []);

  const sql = "SELECT name, email, foto_perfil FROM users WHERE name LIKE ?";
  db.query(sql, [`%${name}%`], (err, results) => {
    if (err) return callback(err, null);

    if (!results || results.length === 0) return callback(null, []);

    // Normalizamos para que siempre tenga profilePic
    const users = results.map(user => ({
      name: user.name,
      email: user.email,
      profilePic: user.foto_perfil || ''  // 🔹 usamos foto_perfil de la DB
    }));

    callback(null, users);
  });
};

// Buscar un usuario exacto por nombre (para mostrar perfil)
exports.findExactByName = (name, callback) => {
  const sql = "SELECT * FROM users WHERE name = ?";
  db.query(sql, [name], (err, results) => {
    if (err) return callback(err, null);
    if (results.length === 0) return callback({ kind: "not_found" }, null);
    callback(null, results[0]); // devolvemos solo un usuario
  });
};

// Obtener todos los usuarios (para el admin)
exports.getAllUsers = (callback) => {
  const query = 'SELECT id, name, email, role FROM users';
  db.query(query, (err, results) => {
    if (err) {
      console.error('[Admin] Error obteniendo usuarios:', err);
      return callback(err, null);
    }
    callback(null, results);
  });
};

//funcion que borra al usuario por id
exports.deleteById = (id, callback) => {
  const sql = 'DELETE FROM users WHERE id = ?';
  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error('❌ Error al eliminar usuario:', err);
      return callback(err);
    }
    console.log('✅ Usuario eliminado de users:', id);
    callback(null, result);
  });
};
