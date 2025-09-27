// Middleware temporal
exports.verifyAdmin = (req, res, next) => {
  // Tomamos el rol enviado desde el frontend
  const role = req.headers['x-user-role'];
  console.log('verifyAdmin - rol recibido:', role);

  if (role === 'admin') {
    // Podés opcionalmente agregar req.user = { role } si tu deleteUser lo necesita
    req.user = { role };
    next();
  } else {
    res.status(403).json({ error: 'Acceso no autorizado' });
  }
};


