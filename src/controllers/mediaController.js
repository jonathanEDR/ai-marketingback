const cloudinary = require('../config/cloudinary');
const Media = require('../models/Media');
const { Readable } = require('stream');

// Subir imagen a Cloudinary
const uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó ningún archivo' });
    }

    const { category = 'general', folder = 'ai-marketing', tags = '', alt = '', description = '' } = req.body;
    
    console.log('Subiendo archivo:', req.file.originalname, 'Tipo:', req.file.mimetype, 'Tamaño:', req.file.size);
    
    // Crear stream desde el buffer
    const uploadStream = () => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `${folder}/${category}`,
            resource_type: 'image',
            // No forzamos formato para mantener transparencia en PNG
            format: null,
            // Optimización sin perder calidad ni transparencia
            quality: 'auto:best'
          },
          (error, result) => {
            if (error) {
              console.error('Error de Cloudinary:', error);
              reject(error);
            } else {
              console.log('Subida exitosa:', result.public_id);
              resolve(result);
            }
          }
        );
        
        const readable = new Readable();
        readable.push(req.file.buffer);
        readable.push(null);
        readable.pipe(stream);
      });
    };

    const result = await uploadStream();

    // Crear registro en la base de datos
    const media = new Media({
      name: req.body.name || req.file.originalname.split('.')[0],
      originalName: req.file.originalname,
      publicId: result.public_id,
      url: result.url,
      secureUrl: result.secure_url,
      format: result.format,
      resourceType: result.resource_type,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      folder: folder,
      category: category,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      alt: alt,
      description: description,
      uploadedBy: null // Simplificado para evitar errores
    });

    await media.save();

    res.status(201).json({
      message: 'Imagen subida exitosamente',
      media: media
    });
  } catch (error) {
    console.error('Error al subir imagen:', error);
    res.status(500).json({ error: 'Error al subir imagen', details: error.message });
  }
};

// Subir múltiples imágenes
const uploadMultipleMedia = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No se proporcionaron archivos' });
    }

    const { category = 'general', folder = 'ai-marketing' } = req.body;
    const uploadedMedia = [];

    for (const file of req.files) {
      const uploadStream = () => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: `${folder}/${category}`,
              resource_type: 'auto',
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          
          const readable = new Readable();
          readable.push(file.buffer);
          readable.push(null);
          readable.pipe(stream);
        });
      };

      const result = await uploadStream();

      const media = new Media({
        name: file.originalname.split('.')[0],
        originalName: file.originalname,
        publicId: result.public_id,
        url: result.url,
        secureUrl: result.secure_url,
        format: result.format,
        resourceType: result.resource_type,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        folder: folder,
        category: category,
        uploadedBy: req.auth?.userId ? req.dbUser?._id : null
      });

      await media.save();
      uploadedMedia.push(media);
    }

    res.status(201).json({
      message: `${uploadedMedia.length} imágenes subidas exitosamente`,
      media: uploadedMedia
    });
  } catch (error) {
    console.error('Error al subir imágenes:', error);
    res.status(500).json({ error: 'Error al subir imágenes', details: error.message });
  }
};

// Obtener todas las imágenes con filtros
const getAllMedia = async (req, res) => {
  try {
    const { 
      category, 
      folder, 
      search, 
      page = 1, 
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = { isActive: true };

    if (category) query.category = category;
    if (folder) query.folder = folder;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
        { alt: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const [media, total] = await Promise.all([
      Media.find(query)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('uploadedBy', 'firstName lastName email'),
      Media.countDocuments(query)
    ]);

    res.json({
      media,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error al obtener imágenes:', error);
    res.status(500).json({ error: 'Error al obtener imágenes' });
  }
};

// Obtener una imagen por ID
const getMediaById = async (req, res) => {
  try {
    const media = await Media.findById(req.params.id)
      .populate('uploadedBy', 'firstName lastName email');
    
    if (!media) {
      return res.status(404).json({ error: 'Imagen no encontrada' });
    }

    res.json(media);
  } catch (error) {
    console.error('Error al obtener imagen:', error);
    res.status(500).json({ error: 'Error al obtener imagen' });
  }
};

// Actualizar información de una imagen
const updateMedia = async (req, res) => {
  try {
    const { name, alt, description, tags, category } = req.body;
    
    const media = await Media.findByIdAndUpdate(
      req.params.id,
      { 
        name, 
        alt, 
        description, 
        tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : undefined,
        category 
      },
      { new: true, runValidators: true }
    );

    if (!media) {
      return res.status(404).json({ error: 'Imagen no encontrada' });
    }

    res.json({ message: 'Imagen actualizada', media });
  } catch (error) {
    console.error('Error al actualizar imagen:', error);
    res.status(500).json({ error: 'Error al actualizar imagen' });
  }
};

// Eliminar imagen (soft delete)
const deleteMedia = async (req, res) => {
  try {
    const media = await Media.findById(req.params.id);
    
    if (!media) {
      return res.status(404).json({ error: 'Imagen no encontrada' });
    }

    // Eliminar de Cloudinary
    await cloudinary.uploader.destroy(media.publicId);

    // Eliminar de la base de datos (o soft delete)
    await Media.findByIdAndDelete(req.params.id);

    res.json({ message: 'Imagen eliminada exitosamente' });
  } catch (error) {
    console.error('Error al eliminar imagen:', error);
    res.status(500).json({ error: 'Error al eliminar imagen' });
  }
};

// Eliminar múltiples imágenes
const deleteMultipleMedia = async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Se requiere un array de IDs' });
    }

    const mediaItems = await Media.find({ _id: { $in: ids } });
    
    // Eliminar de Cloudinary
    const publicIds = mediaItems.map(m => m.publicId);
    if (publicIds.length > 0) {
      await cloudinary.api.delete_resources(publicIds);
    }

    // Eliminar de la base de datos
    await Media.deleteMany({ _id: { $in: ids } });

    res.json({ message: `${ids.length} imágenes eliminadas exitosamente` });
  } catch (error) {
    console.error('Error al eliminar imágenes:', error);
    res.status(500).json({ error: 'Error al eliminar imágenes' });
  }
};

// Marcar imagen como usada en un módulo
const markMediaAsUsed = async (req, res) => {
  try {
    const { module, field, entityId } = req.body;
    
    const media = await Media.findByIdAndUpdate(
      req.params.id,
      { 
        $addToSet: { 
          usedIn: { module, field, entityId } 
        } 
      },
      { new: true }
    );

    if (!media) {
      return res.status(404).json({ error: 'Imagen no encontrada' });
    }

    res.json({ message: 'Uso registrado', media });
  } catch (error) {
    console.error('Error al registrar uso:', error);
    res.status(500).json({ error: 'Error al registrar uso' });
  }
};

// Obtener estadísticas de media
const getMediaStats = async (req, res) => {
  try {
    const stats = await Media.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalBytes: { $sum: '$bytes' }
        }
      }
    ]);

    const totalMedia = await Media.countDocuments({ isActive: true });
    const totalBytes = stats.reduce((acc, s) => acc + s.totalBytes, 0);

    res.json({
      total: totalMedia,
      totalSize: totalBytes,
      totalSizeMB: (totalBytes / (1024 * 1024)).toFixed(2),
      byCategory: stats.reduce((acc, s) => {
        acc[s._id] = { count: s.count, bytes: s.totalBytes };
        return acc;
      }, {})
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
};

// Obtener imágenes por categoría específica (para selectores)
const getMediaByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const media = await Media.findByCategory(category);
    res.json(media);
  } catch (error) {
    console.error('Error al obtener imágenes por categoría:', error);
    res.status(500).json({ error: 'Error al obtener imágenes' });
  }
};

module.exports = {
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
};
