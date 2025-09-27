const db = require('../db'); // tu conexión a la DB
const User = require('../models/user');

//funcion para ver usuario por id
exports.listUsers = (req, res) => {
  User.getAllUsers((err, users) => {
    if (err) {
      console.error('[Admin] Error listando usuarios:', err);
      return res.status(500).json({ error: 'Error al obtener usuarios' });
    }
    res.json(users); // 🔹 enviamos el array
  });
};

// Eliminar usuario por id
exports.deleteUser = (req, res) => {
  const userId = req.params.id;
  console.log('deleteUser - id recibido:', userId);

  User.deleteById(userId, (err, result) => {
    if (err) {
      console.error('[Admin] Error eliminando usuario:', err);
      return res.status(500).json({ error: 'Error al eliminar usuario.' });
    }
    res.json({ message: 'Usuario eliminado correctamente.' });
  });
};
