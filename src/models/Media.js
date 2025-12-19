const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema({
  // Información básica
  name: {
    type: String,
    required: true,
    trim: true
  },
  originalName: {
    type: String,
    required: true
  },
  
  // Información de Cloudinary
  publicId: {
    type: String,
    required: true,
    unique: true
  },
  url: {
    type: String,
    required: true
  },
  secureUrl: {
    type: String,
    required: true
  },
  
  // Metadatos del archivo
  format: {
    type: String,
    required: true
  },
  resourceType: {
    type: String,
    enum: ['image', 'video', 'raw'],
    default: 'image'
  },
  bytes: {
    type: Number,
    default: 0
  },
  width: {
    type: Number
  },
  height: {
    type: Number
  },
  
  // Organización
  folder: {
    type: String,
    default: 'general'
  },
  category: {
    type: String,
    enum: ['logo', 'favicon', 'banner', 'avatar', 'content', 'product', 'general'],
    default: 'general'
  },
  tags: [{
    type: String,
    trim: true
  }],
  
  // Descripción y alt text para SEO
  alt: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  
  // Uso en la aplicación
  usedIn: [{
    module: String,  // 'config', 'user', 'campaign', etc.
    field: String,   // 'logoUrl', 'avatar', etc.
    entityId: mongoose.Schema.Types.ObjectId
  }],
  
  // Usuario que subió la imagen
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Estado
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Índices para búsquedas eficientes
mediaSchema.index({ category: 1 });
mediaSchema.index({ folder: 1 });
mediaSchema.index({ tags: 1 });
mediaSchema.index({ createdAt: -1 });
mediaSchema.index({ 'usedIn.module': 1 });

// Virtual para obtener thumbnail
mediaSchema.virtual('thumbnail').get(function() {
  if (this.resourceType === 'image') {
    // Generar URL de thumbnail usando transformaciones de Cloudinary
    return this.secureUrl.replace('/upload/', '/upload/c_thumb,w_150,h_150/');
  }
  return this.secureUrl;
});

// Virtual para obtener versión optimizada
mediaSchema.virtual('optimized').get(function() {
  if (this.resourceType === 'image') {
    return this.secureUrl.replace('/upload/', '/upload/q_auto,f_auto/');
  }
  return this.secureUrl;
});

// Método para obtener URL con transformaciones personalizadas
mediaSchema.methods.getTransformedUrl = function(transformations) {
  if (this.resourceType !== 'image') return this.secureUrl;
  return this.secureUrl.replace('/upload/', `/upload/${transformations}/`);
};

// Método estático para buscar por categoría
mediaSchema.statics.findByCategory = function(category) {
  return this.find({ category, isActive: true }).sort({ createdAt: -1 });
};

// Método estático para buscar imágenes usadas en un módulo
mediaSchema.statics.findByModule = function(module) {
  return this.find({ 'usedIn.module': module, isActive: true });
};

// Asegurar que los virtuals se incluyan en JSON
mediaSchema.set('toJSON', { virtuals: true });
mediaSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Media', mediaSchema);
