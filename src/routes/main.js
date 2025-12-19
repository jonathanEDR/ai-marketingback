const express = require('express');
const router = express.Router();

// Controlador de ejemplo
const mainController = require('../controllers/mainController');

router.get('/hello', mainController.hello);

module.exports = router;
