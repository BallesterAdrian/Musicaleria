const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const userController = require('./controllers/usercontroller');  // controller
const userRoutes = require('./routes/userroutes');               // rutas usuario
const userModel = require('./models/user');                      // modelo usuario
const adminRoutes = require('./routes/adminroutes');
const eventRoutes = require('./routes/eventroutes');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

const path = require('path');

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Rutas
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);

// Endpoint para obtener ID del usuario por email
app.get('/api/users/by-email', async (req, res) => {
  const email = req.query.email;
  if (!email) return res.status(400).json({ error: 'Falta email' });

  userModel.getAccountByEmail(email, (err, user) => {
    if (err) return res.status(500).json({ error: 'Error al buscar usuario' });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    res.json({ id: user.id, email: user.email, role: user.role });
  });
});


app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

