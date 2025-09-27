const express = require('express');
const router = express.Router();
const userController = require('../controllers/usercontroller');

//ruta para insiar sesion del usuario
router.post('/login', userController.loginUser);
// Ruta para registrar usuario (se guarda en waiting_list)
router.post('/register', userController.registerUser);
//ruta de verificacion del token
router.post('/verify-token', userController.verifyToken);
//verificacion de existencia del usuario
router.post('/account', userController.account);
// --- NUEVAS RUTAS PARA ARTISTA_LINKS ---
// Agregar link para artista
router.post('/artista-links', userController.addArtistaLink);

// Obtener links de un artista por email (puede ser GET con query o POST con body)
router.get('/artista-links/:email', userController.getArtistaLinks);
// ruta sobre actualizacion del perfil
router.put('/update-profile', userController.updateProfile);

// Borrar link por id (en body) y email (para validar que sea propietario)
router.delete('/artista-links', userController.deleteArtistaLink);

// Nuevo endpoint para obtener usuario por nombre exacto
router.get("/byName/:name", userController.getUserByName);

// Ruta de busqueda del usuario
router.get('/search', userController.searchUser);

module.exports = router;
