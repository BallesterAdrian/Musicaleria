const Event = require('../models/events');
const User = require('../models/user');

// Crear evento
exports.createEvent = (req, res) => {
  console.log('--- Crear evento ---');
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);

  const role = req.headers['x-user-role'];
  if (!['artista','admin'].includes(role)) {
    console.log('Acceso no autorizado por rol:', role);
    return res.status(403).json({ error: 'Acceso no autorizado' });
  }

  const creatorEmail = req.headers['x-user-email'] || req.body.created_by_email;
  console.log('Email creador:', creatorEmail);
  if (!creatorEmail) {
    console.log('Falta email del creador');
    return res.status(400).json({ error: 'Falta email del creador' });
  }

  const { title, event_date, event_time, location, modality, price, ticket_link, flyer_link } = req.body;
  if (!title || !event_date || !event_time || !location || !modality) {
    console.log('Faltan campos obligatorios:', { title, event_date, event_time, location, modality });
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  User.getAccountByEmail(creatorEmail, (err, user) => {
    if (err || !user) {
      console.log('Creador no encontrado', err);
      return res.status(404).json({ error: 'Creador no encontrado' });
    }

    console.log('Usuario creador encontrado:', user.id);

    Event.create({ title, event_date, event_time, location, modality, price, ticket_link, flyer_link, created_by: user.id }, (errCreate, result) => {
      if (errCreate) {
        console.log('Error creando evento:', errCreate);
        return res.status(500).json({ error: 'Error creando evento' });
      }
      console.log('Evento creado con ID:', result.insertId);
      res.status(201).json({ message: 'Evento creado', eventId: result.insertId });
    });
  });
};

// Listar todos los eventos
exports.listEvents = (req, res) => {
  console.log('--- Listar eventos ---');
  Event.getAll((err, events) => {
    if (err) {
      console.log('Error listando eventos:', err);
      return res.status(500).json({ error: 'Error listando eventos' });
    }
    console.log('Eventos obtenidos:', events.length);
    res.json(events);
  });
};

// Obtener evento por id
exports.getEventById = (req, res) => {
  console.log('--- Obtener evento por ID ---', req.params.id);
  Event.getById(req.params.id, (err, event) => {
    if (err) {
      console.log('Error obteniendo evento:', err);
      return res.status(500).json({ error: 'Error obteniendo evento' });
    }
    if (!event) {
      console.log('Evento no encontrado');
      return res.status(404).json({ error: 'Evento no encontrado' });
    }
    console.log('Evento encontrado:', event);
    res.json(event);
  });
};

// Eliminar evento
exports.deleteEvent = (req, res) => {
  console.log('--- Eliminar evento ---', req.params.id);
  const role = req.headers['x-user-role'];
  const email = req.headers['x-user-email'];
  if (!role || !email) {
    console.log('Faltan datos para borrar evento');
    return res.status(400).json({ error: 'Faltan datos' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err || !user) {
      console.log('Usuario no encontrado:', err);
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    Event.getById(req.params.id, (errEv, event) => {
      if (errEv) {
        console.log('Error obteniendo evento:', errEv);
        return res.status(500).json({ error: 'Error obteniendo evento' });
      }
      if (!event) {
        console.log('Evento no encontrado');
        return res.status(404).json({ error: 'Evento no encontrado' });
      }

      if (role !== 'admin' && parseInt(event.created_by) !== parseInt(user.id)) {
        console.log('No tiene permiso para borrar evento');
        return res.status(403).json({ error: 'No tenés permiso para borrar este evento' });
      }

      Event.deleteById(req.params.id, (errDel) => {
        if (errDel) {
          console.log('Error eliminando evento:', errDel);
          return res.status(500).json({ error: 'Error eliminando evento' });
        }
        console.log('Evento eliminado correctamente');
        res.json({ message: 'Evento eliminado' });
      });
    });
  });
};

// Editar evento
exports.editEvent = (req, res) => {
  console.log('--- Editar evento ---', req.params.id);
  const role = req.headers['x-user-role'];
  const email = req.headers['x-user-email'];
  const eventId = req.params.id;
  const { title, event_date, event_time, location, modality, price, ticket_link, flyer_link } = req.body;

  if (!role || !email) {
    console.log('Faltan datos para editar evento');
    return res.status(400).json({ error: 'Faltan datos' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err || !user) {
      console.log('Usuario no encontrado:', err);
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    Event.getById(eventId, (errEv, event) => {
      if (errEv) {
        console.log('Error obteniendo evento:', errEv);
        return res.status(500).json({ error: 'Error obteniendo evento' });
      }
      if (!event) {
        console.log('Evento no encontrado');
        return res.status(404).json({ error: 'Evento no encontrado' });
      }

      if (role !== 'admin' && parseInt(event.created_by) !== parseInt(user.id)) {
        console.log('No tiene permiso para editar evento');
        return res.status(403).json({ error: 'No tenés permiso para editar este evento' });
      }

      Event.update(eventId, { title, event_date, event_time, location, modality, price, ticket_link, flyer_link }, (errUpd) => {
        if (errUpd) {
          console.log('Error actualizando evento:', errUpd);
          return res.status(500).json({ error: 'Error actualizando evento' });
        }
        console.log('Evento actualizado correctamente');
        res.json({ message: 'Evento actualizado' });
      });
    });
  });
};

// Usuario se anota a evento
exports.joinEvent = (req, res) => {
  console.log('--- Usuario se anota a evento ---', req.params.id);
  const email = req.headers['x-user-email'] || req.body.user_email;
  if (!email) {
    console.log('Falta email del usuario');
    return res.status(400).json({ error: 'Falta email del usuario' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err || !user) {
      console.log('Usuario no encontrado:', err);
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    Event.join(user.id, req.params.id, (errJoin) => {
      if (errJoin) {
        console.log('Error anotando usuario:', errJoin);
        return res.status(500).json({ error: 'Error anotando usuario' });
      }
      console.log('Usuario anotado correctamente');
      res.json({ message: 'Te has anotado al evento' });
    });
  });
};

// Usuario se da de baja de evento
exports.leaveEvent = (req, res) => {
  console.log('--- Usuario se da de baja de evento ---', req.params.id);
  const email = req.headers['x-user-email'] || req.body.user_email;
  if (!email) {
    console.log('Falta email del usuario');
    return res.status(400).json({ error: 'Falta email del usuario' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err || !user) {
      console.log('Usuario no encontrado:', err);
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    Event.leave(user.id, req.params.id, (errLeave) => {
      if (errLeave) {
        console.log('Error quitando inscripción:', errLeave);
        return res.status(500).json({ error: 'Error quitando inscripción' });
      }
      console.log('Usuario dado de baja correctamente');
      res.json({ message: 'Te has dado de baja del evento' });
    });
  });
};

// Listar eventos de un usuario
exports.listUserEvents = (req, res) => {
  console.log('--- Listar eventos de usuario ---');
  const userIdParam = req.params.id;
  const email = req.headers['x-user-email'];

  const sendEvents = (userId) => {
    Event.getUserEvents(userId, (err, events) => {
      if (err) {
        console.log('Error obteniendo eventos:', err);
        return res.status(500).json({ error: 'Error obteniendo eventos' });
      }
      console.log('Eventos obtenidos para usuario', userId, ':', events.length);
      res.json(events);
    });
  };

  if (userIdParam) return sendEvents(userIdParam);
  if (!email) {
    console.log('Falta user id o email');
    return res.status(400).json({ error: 'Falta user id o email' });
  }

  User.getAccountByEmail(email, (err, user) => {
    if (err || !user) {
      console.log('Usuario no encontrado:', err);
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    sendEvents(user.id);
  });
};

