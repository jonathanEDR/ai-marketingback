const { clerkMiddleware, getAuth, requireAuth } = require('@clerk/express');

// Middleware para inicializar Clerk en todas las rutas
const initClerk = clerkMiddleware();

// Middleware para rutas que REQUIEREN autenticación
// Retorna 401 si no hay usuario autenticado
const requireAuthentication = requireAuth();

// Middleware opcional - no bloquea, pero agrega auth info si existe
const optionalAuth = (req, res, next) => {
  const auth = getAuth(req);
  req.auth = auth;
  next();
};

// Middleware personalizado para obtener el userId
const getUserId = (req, res, next) => {
  const auth = getAuth(req);
  if (!auth || !auth.userId) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  req.userId = auth.userId;
  next();
};

module.exports = {
  initClerk,
  requireAuthentication,
  optionalAuth,
  getUserId,
  getAuth,
};
