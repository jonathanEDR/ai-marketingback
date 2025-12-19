const express = require('express');
const router = express.Router();
const multer = require('multer');
const { requireAuth } = require('@clerk/express');
const { requireSuperAdmin, requireAdminOrCliente } = require('../middleware/roles');
const {
  uploadMedia,
  uploadMultipleMedia,
  getAllMedia,
  getMediaById,
  updateMedia,
  deleteMedia,
  deleteMultipleMedia,
  markMediaAsUsed,
  getMediaStats,
  getMediaByCategory
} = require('../controllers/mediaController');

// Configurar multer para almacenar en memoria
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB máximo
  },
  fileFilter: (req, file, cb) => {
    // Aceptar todos los tipos de imagen comunes
    const allowedMimes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'image/x-icon',
      'image/vnd.microsoft.icon',
      'image/bmp',
      'image/tiff',
      'image/avif',
      'image/heic',
      'image/heif'
    ];
    
    // También aceptar por extensión si el mime type no es reconocido
    const allowedExtensions = /\.(jpg|jpeg|png|gif|webp|svg|ico|bmp|tiff|avif|heic|heif)$/i;
    
    if (allowedMimes.includes(file.mimetype) || allowedExtensions.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error(`Tipo de archivo no permitido: ${file.mimetype}. Solo se permiten imágenes.`), false);
    }
  }
});

// Rutas públicas (solo lectura)
router.get('/', getAllMedia);
router.get('/stats', requireAuth(), requireSuperAdmin, getMediaStats);
router.get('/category/:category', getMediaByCategory);
router.get('/:id', getMediaById);

// Rutas protegidas - requiere autenticación
router.post('/upload', requireAuth(), requireAdminOrCliente, upload.single('file'), uploadMedia);
router.post('/upload-multiple', requireAuth(), requireAdminOrCliente, upload.array('files', 10), uploadMultipleMedia);

// Rutas de administración - solo super_admin
router.put('/:id', requireAuth(), requireSuperAdmin, updateMedia);
router.delete('/:id', requireAuth(), requireSuperAdmin, deleteMedia);
router.post('/delete-multiple', requireAuth(), requireSuperAdmin, deleteMultipleMedia);
router.post('/:id/mark-used', requireAuth(), markMediaAsUsed);

// Manejo de errores de multer y general
router.use((error, req, res, next) => {
  console.error('Error en ruta de media:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'El archivo es demasiado grande. Máximo 15MB.' });
    }
    return res.status(400).json({ error: error.message });
  }
  if (error.message && error.message.includes('Tipo de archivo no permitido')) {
    return res.status(400).json({ error: error.message });
  }
  res.status(500).json({ error: error.message || 'Error interno del servidor' });
});

module.exports = router;
