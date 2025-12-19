const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

// Ruta para recibir webhooks de Clerk
// Nota: Esta ruta usa express.raw() configurado en index.js
router.post('/clerk', webhookController.handleClerkWebhook);

module.exports = router;
