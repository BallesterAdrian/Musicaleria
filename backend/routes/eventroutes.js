const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventcontroller');

// Crear evento
router.post('/add', eventController.createEvent);

// Editar evento (PUT)
router.put('/edit/:id', eventController.editEvent);

// Eliminar evento
router.delete('/delete/:id', eventController.deleteEvent);

// Listar todos los eventos
router.get('/list', eventController.listEvents);

// Usuario se anota a un evento
router.post('/:id/join', eventController.joinEvent);

// Usuario se da de baja de un evento
router.delete('/:id/join', eventController.leaveEvent);

// Listar eventos de un usuario
router.get('/user/:id', eventController.listUserEvents);

module.exports = router;

