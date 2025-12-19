const User = require('../models/User');
const { ROLES } = require('../models/User');
const { getAuth } = require('@clerk/express');

// Sincronizar usuario - crear si no existe, actualizar si existe
exports.syncUser = async (req, res) => {
  try {
    const auth = getAuth(req);
    
    console.log('Auth recibido:', auth);
    console.log('Body recibido:', req.body);
    
    if (!auth || !auth.userId) {
      console.log('No hay auth o userId');
      return res.status(401).json({ error: 'No autorizado' });
    }

    // Datos enviados desde el frontend (de Clerk)
    const { email, firstName, lastName, imageUrl } = req.body;

    // Buscar usuario existente
    let user = await User.findOne({ clerkId: auth.userId });

    if (user) {
      // Usuario existe - actualizar datos (NO el rol)
      user.email = email || user.email;
      user.firstName = firstName || user.firstName;
      user.lastName = lastName || user.lastName;
      user.imageUrl = imageUrl || user.imageUrl;
      await user.save();
      
      console.log(`Usuario sincronizado: ${user.email} (${user.clerkId}) - Rol: ${user.role}`);
    } else {
      // Usuario no existe - crear nuevo con rol 'user' por defecto
      user = new User({
        clerkId: auth.userId,
        email: email || '',
        firstName: firstName || '',
        lastName: lastName || '',
        imageUrl: imageUrl || '',
        role: ROLES.USER, // Siempre se registran como 'user'
      });
      await user.save();
      
      console.log(`Usuario creado desde frontend: ${user.email} (${user.clerkId}) - Rol: ${user.role}`);
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        clerkId: user.clerkId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl: user.imageUrl,
        role: user.role,
        plan: user.plan,
        credits: user.credits,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Error sincronizando usuario:', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: 'Error del servidor', details: error.message });
  }
};

// Obtener el usuario actual desde MongoDB
exports.getCurrentUser = async (req, res) => {
  try {
    const auth = getAuth(req);
    
    if (!auth || !auth.userId) {
      return res.status(401).json({ error: 'No autorizado' });
    }

    const user = await User.findOne({ clerkId: auth.userId });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado en la base de datos' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        clerkId: user.clerkId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl: user.imageUrl,
        role: user.role,
        plan: user.plan,
        credits: user.credits,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Error obteniendo usuario:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// Actualizar perfil del usuario
exports.updateProfile = async (req, res) => {
  try {
    const auth = getAuth(req);
    
    if (!auth || !auth.userId) {
      return res.status(401).json({ error: 'No autorizado' });
    }

    const { plan } = req.body;

    const user = await User.findOneAndUpdate(
      { clerkId: auth.userId },
      { plan },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Error actualizando usuario:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// Cambiar rol de un usuario (solo super_admin)
exports.changeUserRole = async (req, res) => {
  try {
    const { userId, newRole } = req.body;

    // Validar que el rol sea válido
    if (!Object.values(ROLES).includes(newRole)) {
      return res.status(400).json({ 
        error: 'Rol inválido',
        validRoles: Object.values(ROLES),
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Evitar que un super_admin se quite el rol a sí mismo
    const auth = getAuth(req);
    if (user.clerkId === auth.userId && newRole !== ROLES.SUPER_ADMIN) {
      return res.status(400).json({ 
        error: 'No puedes cambiar tu propio rol de super_admin',
      });
    }

    const oldRole = user.role;
    user.role = newRole;
    await user.save();

    console.log(`Rol cambiado: ${user.email} de '${oldRole}' a '${newRole}'`);

    res.json({
      success: true,
      message: `Rol actualizado de '${oldRole}' a '${newRole}'`,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Error cambiando rol:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// Activar/Desactivar usuario (solo super_admin)
exports.toggleUserActive = async (req, res) => {
  try {
    const { userId } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Evitar desactivarse a sí mismo
    const auth = getAuth(req);
    if (user.clerkId === auth.userId) {
      return res.status(400).json({ error: 'No puedes desactivarte a ti mismo' });
    }

    user.isActive = !user.isActive;
    await user.save();

    console.log(`Usuario ${user.isActive ? 'activado' : 'desactivado'}: ${user.email}`);

    res.json({
      success: true,
      message: `Usuario ${user.isActive ? 'activado' : 'desactivado'}`,
      user: {
        id: user._id,
        email: user.email,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error('Error toggling usuario:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// Obtener todos los usuarios (solo para admin)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-__v').sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// Obtener estadísticas de usuarios por rol (solo super_admin)
exports.getUserStats = async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });

    res.json({
      success: true,
      stats: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
        byRole: stats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// Exportar roles para uso en otros módulos
exports.ROLES = ROLES;
