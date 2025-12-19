const mongoose = require('mongoose');

// Definición de roles
const ROLES = {
  SUPER_ADMIN: 'super_admin',
  CLIENTE: 'cliente',
  USER: 'user',
  RESTRINGIDO: 'restringido',
};

const userSchema = new mongoose.Schema(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    firstName: {
      type: String,
      default: '',
    },
    lastName: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    // Sistema de roles
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.USER, // Por defecto siempre se registran como 'user'
    },
    // Campos adicionales para tu aplicación
    plan: {
      type: String,
      enum: ['free', 'basic', 'pro'],
      default: 'free',
    },
    credits: {
      type: Number,
      default: 100,
    },
    // Estado de la cuenta
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // Agrega createdAt y updatedAt automáticamente
  }
);

// Método para verificar si el usuario tiene un rol específico
userSchema.methods.hasRole = function (role) {
  return this.role === role;
};

// Método para verificar si es admin
userSchema.methods.isAdmin = function () {
  return this.role === ROLES.SUPER_ADMIN;
};

// Método para verificar si puede acceder (no está restringido)
userSchema.methods.canAccess = function () {
  return this.role !== ROLES.RESTRINGIDO && this.isActive;
};

const User = mongoose.model('User', userSchema);

// Exportar el modelo y los roles
module.exports = User;
module.exports.ROLES = ROLES;
