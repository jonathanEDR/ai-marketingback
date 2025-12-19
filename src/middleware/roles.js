const User = require('../models/User');
const { ROLES } = require('../models/User');
const { getAuth } = require('@clerk/express');

// Middleware para verificar si el usuario tiene un rol permitido
const requireRole = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const auth = getAuth(req);

      if (!auth || !auth.userId) {
        return res.status(401).json({ error: 'No autorizado' });
      }

      const user = await User.findOne({ clerkId: auth.userId });

      if (!user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      // Verificar si el usuario está activo
      if (!user.isActive) {
        return res.status(403).json({ error: 'Cuenta desactivada' });
      }

      // Verificar si el usuario tiene uno de los roles permitidos
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ 
          error: 'No tienes permisos para realizar esta acción',
          requiredRoles: allowedRoles,
          yourRole: user.role,
        });
      }

      // Agregar usuario a la request para uso posterior
      req.dbUser = user;
      next();
    } catch (error) {
      console.error('Error verificando rol:', error);
      res.status(500).json({ error: 'Error del servidor' });
    }
  };
};

// Middleware específico para super admin
const requireSuperAdmin = requireRole(ROLES.SUPER_ADMIN);

// Middleware para admins y clientes
const requireAdminOrCliente = requireRole(ROLES.SUPER_ADMIN, ROLES.CLIENTE);

// Middleware para usuarios no restringidos
const requireActiveUser = requireRole(ROLES.SUPER_ADMIN, ROLES.CLIENTE, ROLES.USER);

// Middleware para verificar si el usuario puede acceder (no restringido)
const checkNotRestricted = async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth || !auth.userId) {
      return res.status(401).json({ error: 'No autorizado' });
    }

    const user = await User.findOne({ clerkId: auth.userId });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (user.role === ROLES.RESTRINGIDO) {
      return res.status(403).json({ 
        error: 'Tu cuenta ha sido restringida. Contacta al administrador.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Cuenta desactivada' });
    }

    req.dbUser = user;
    next();
  } catch (error) {
    console.error('Error verificando restricción:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

module.exports = {
  requireRole,
  requireSuperAdmin,
  requireAdminOrCliente,
  requireActiveUser,
  checkNotRestricted,
  ROLES,
};
