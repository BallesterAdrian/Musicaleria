const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admincontroller');
const { verifyAdmin } = require('../middlewares/auth'); // middleware para proteger rutas

router.get('/users', verifyAdmin, adminController.listUsers);
router.delete('/users/:id', verifyAdmin, adminController.deleteUser);

module.exports = router;
