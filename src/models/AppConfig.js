const mongoose = require('mongoose');

const appConfigSchema = new mongoose.Schema({
  // Solo habrá un documento de configuración
  key: {
    type: String,
    default: 'main',
    unique: true
  },
  
  // Configuración de la aplicación
  appName: {
    type: String,
    default: 'AI Marketing'
  },
  
  // Logos
  logoUrl: {
    type: String,
    default: ''
  },
  sidebarLogoUrl: {
    type: String,
    default: ''
  },
  faviconUrl: {
    type: String,
    default: ''
  },
  
  // Colores del tema
  primaryColor: {
    type: String,
    default: '#646cff'
  },
  secondaryColor: {
    type: String,
    default: '#61dafb'
  },
  
  // Tipografía
  fontFamily: {
    type: String,
    default: 'Montserrat'
  },
  
  // Metadatos
  metaTitle: {
    type: String,
    default: 'AI Marketing - Plataforma de Marketing con IA'
  },
  metaDescription: {
    type: String,
    default: 'Plataforma de marketing potenciada por inteligencia artificial'
  },
  
  // Configuración de contacto
  supportEmail: {
    type: String,
    default: ''
  },
  
  // Redes sociales
  socialLinks: {
    facebook: { type: String, default: '' },
    twitter: { type: String, default: '' },
    instagram: { type: String, default: '' },
    linkedin: { type: String, default: '' }
  },
  
  // Configuración de features
  features: {
    enableRegistration: { type: Boolean, default: true },
    enableSocialLogin: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

// Método estático para obtener la configuración (siempre devuelve una)
appConfigSchema.statics.getConfig = async function() {
  let config = await this.findOne({ key: 'main' });
  if (!config) {
    config = await this.create({ key: 'main' });
  }
  return config;
};

// Método estático para actualizar la configuración
appConfigSchema.statics.updateConfig = async function(updates) {
  const config = await this.findOneAndUpdate(
    { key: 'main' },
    { $set: updates },
    { new: true, upsert: true, runValidators: true }
  );
  return config;
};

module.exports = mongoose.model('AppConfig', appConfigSchema);
