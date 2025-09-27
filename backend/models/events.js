const db = require('../db');

// Crear un nuevo evento
exports.create = (eventData, callback) => {
  const { title, event_date, event_time, location, modality, price, ticket_link, flyer_link, created_by } = eventData;
  db.query(
    `INSERT INTO events 
     (title, event_date, event_time, location, modality, price, ticket_link, flyer_link, created_by) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, event_date, event_time, location, modality, price || null, ticket_link || null, flyer_link || null, created_by],
    (err, result) => {
      if (err) return callback(err);
      callback(null, result);
    }
  );
};

// Obtener todos los eventos
exports.getAll = (callback) => {
  db.query(`SELECT * FROM events ORDER BY event_date ASC`, (err, rows) => {
    if (err) return callback(err);
    callback(null, rows);
  });
};

// Obtener evento por ID
exports.getById = (id, callback) => {
  db.query(`SELECT * FROM events WHERE id = ?`, [id], (err, rows) => {
    if (err) return callback(err);
    callback(null, rows[0]);
  });
};

// Eliminar un evento
exports.deleteById = (id, callback) => {
  db.query(`DELETE FROM events WHERE id = ?`, [id], (err, result) => {
    if (err) return callback(err);
    callback(null, result);
  });
};

// Actualizar un evento
exports.update = (id, eventData, callback) => {
  const { title, event_date, event_time, location, modality, price, ticket_link, flyer_link } = eventData;
  db.query(
    `UPDATE events 
     SET title=?, event_date=?, event_time=?, location=?, modality=?, price=?, ticket_link=?, flyer_link=? 
     WHERE id=?`,
    [title, event_date, event_time, location, modality, price || null, ticket_link || null, flyer_link || null, id],
    (err, result) => {
      if (err) return callback(err);
      callback(null, result);
    }
  );
};

// Usuario se anota a un evento
exports.join = (userId, eventId, callback) => {
  db.query(`INSERT INTO user_events (user_id, event_id) VALUES (?, ?)`, [userId, eventId], (err, result) => {
    if (err) return callback(err);
    callback(null, result);
  });
};

// Usuario se da de baja de un evento
exports.leave = (userId, eventId, callback) => {
  db.query(`DELETE FROM user_events WHERE user_id=? AND event_id=?`, [userId, eventId], (err, result) => {
    if (err) return callback(err);
    callback(null, result);
  });
};

// Listar eventos de un usuario
exports.getUserEvents = (userId, callback) => {
  db.query(
    `SELECT e.* FROM events e
     INNER JOIN user_events eu ON e.id = eu.event_id
     WHERE eu.user_id=? ORDER BY e.event_date ASC`,
    [userId],
    (err, rows) => {
      if (err) return callback(err);
      callback(null, rows);
    }
  );
};


