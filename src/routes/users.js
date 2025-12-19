const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuthentication } = require('../middleware/auth');
const { requireSuperAdmin, checkNotRestricted } = require('../middleware/roles');

// Ruta para sincronizar usuario (crear si no existe)
router.post('/sync', requireAuthentication, userController.syncUser);

// Ruta protegida - obtener usuario actual
router.get('/me', requireAuthentication, userController.getCurrentUser);

// Ruta protegida - actualizar perfil
router.put('/me', requireAuthentication, checkNotRestricted, userController.updateProfile);

// ===== RUTAS DE ADMINISTRACIÓN (solo super_admin) =====

// Obtener todos los usuarios
router.get('/all', requireAuthentication, requireSuperAdmin, userController.getAllUsers);

// Obtener estadísticas de usuarios
router.get('/stats', requireAuthentication, requireSuperAdmin, userController.getUserStats);

// Cambiar rol de usuario
router.put('/role', requireAuthentication, requireSuperAdmin, userController.changeUserRole);

// Activar/Desactivar usuario
router.put('/toggle-active', requireAuthentication, requireSuperAdmin, userController.toggleUserActive);

module.exports = router;
