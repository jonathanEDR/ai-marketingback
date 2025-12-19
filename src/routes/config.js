const express = require('express');
const router = express.Router();
const { requireAuth } = require('@clerk/express');
const { requireSuperAdmin } = require('../middleware/roles');
const {
  getConfig,
  updateConfig,
  uploadLogo,
  resetConfig
} = require('../controllers/configController');

// Ruta pública - obtener configuración
router.get('/', getConfig);

// Rutas protegidas - solo super_admin
router.put('/', requireAuth(), requireSuperAdmin, updateConfig);
router.post('/logo', requireAuth(), requireSuperAdmin, uploadLogo);
router.post('/reset', requireAuth(), requireSuperAdmin, resetConfig);

module.exports = router;
