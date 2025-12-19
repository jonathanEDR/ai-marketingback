const AppConfig = require('../models/AppConfig');

// Obtener configuración (público)
const getConfig = async (req, res) => {
  try {
    const config = await AppConfig.getConfig();
    res.json(config);
  } catch (error) {
    console.error('Error al obtener configuración:', error);
    res.status(500).json({ error: 'Error al obtener configuración' });
  }
};

// Actualizar configuración (solo admin)
const updateConfig = async (req, res) => {
  try {
    const updates = req.body;
    
    // Campos permitidos para actualizar
    const allowedFields = [
      'appName',
      'logoUrl',
      'sidebarLogoUrl',
      'faviconUrl',
      'primaryColor',
      'secondaryColor',
      'fontFamily',
      'metaTitle',
      'metaDescription',
      'supportEmail',
      'socialLinks',
      'features'
    ];
    
    // Filtrar solo campos permitidos
    const filteredUpdates = {};
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        filteredUpdates[field] = updates[field];
      }
    }
    
    const config = await AppConfig.updateConfig(filteredUpdates);
    res.json({ message: 'Configuración actualizada', config });
  } catch (error) {
    console.error('Error al actualizar configuración:', error);
    res.status(500).json({ error: 'Error al actualizar configuración' });
  }
};

// Subir logo (placeholder - necesitarás implementar almacenamiento)
const uploadLogo = async (req, res) => {
  try {
    // Por ahora solo aceptamos URLs
    // En producción podrías usar multer + cloudinary/S3
    const { type, url } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'URL del logo requerida' });
    }
    
    const updateField = {};
    switch (type) {
      case 'logo':
        updateField.logoUrl = url;
        break;
      case 'sidebar':
        updateField.sidebarLogoUrl = url;
        break;
      case 'favicon':
        updateField.faviconUrl = url;
        break;
      default:
        return res.status(400).json({ error: 'Tipo de logo inválido' });
    }
    
    const config = await AppConfig.updateConfig(updateField);
    res.json({ message: 'Logo actualizado', config });
  } catch (error) {
    console.error('Error al subir logo:', error);
    res.status(500).json({ error: 'Error al subir logo' });
  }
};

// Resetear configuración a valores por defecto
const resetConfig = async (req, res) => {
  try {
    await AppConfig.deleteOne({ key: 'main' });
    const config = await AppConfig.getConfig();
    res.json({ message: 'Configuración reseteada', config });
  } catch (error) {
    console.error('Error al resetear configuración:', error);
    res.status(500).json({ error: 'Error al resetear configuración' });
  }
};

module.exports = {
  getConfig,
  updateConfig,
  uploadLogo,
  resetConfig
};
