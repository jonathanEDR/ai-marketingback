require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const { initClerk } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Conectar a MongoDB
connectDB();

// CORS - permite peticiones desde el frontend
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5000'],
  credentials: true,
}));

// Middleware para webhooks de Clerk (debe ir ANTES de express.json())
// Los webhooks necesitan el body raw para verificar la firma
app.use('/api/webhooks', express.json());

// Middleware para parsear JSON en otras rutas
app.use(express.json());

// Inicializar Clerk middleware (para verificar tokens JWT)
app.use(initClerk);

// Importar rutas
const mainRoutes = require('./routes/main');
const webhookRoutes = require('./routes/webhooks');
const userRoutes = require('./routes/users');
const configRoutes = require('./routes/config');
const mediaRoutes = require('./routes/media');

app.use('/api', mainRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/users', userRoutes);
app.use('/api/config', configRoutes);
app.use('/api/media', mediaRoutes);

app.get('/', (req, res) => {
  res.send('AI-marketing backend funcionando');
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});
