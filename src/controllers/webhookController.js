const { Webhook } = require('svix');
const User = require('../models/User');

// Manejar webhooks de Clerk
exports.handleClerkWebhook = async (req, res) => {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error('CLERK_WEBHOOK_SECRET no está configurado');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  // Obtener headers de Svix
  const svix_id = req.headers['svix-id'];
  const svix_timestamp = req.headers['svix-timestamp'];
  const svix_signature = req.headers['svix-signature'];

  // Si no hay headers de Svix, rechazar la petición
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return res.status(400).json({ error: 'Missing Svix headers' });
  }

  // Obtener el body raw
  const payload = req.body;
  const body = JSON.stringify(payload);

  // Verificar el webhook con Svix
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt;

  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err) {
    console.error('Error verificando webhook:', err.message);
    return res.status(400).json({ error: 'Webhook verification failed' });
  }

  // Procesar el evento
  const eventType = evt.type;
  const eventData = evt.data;

  console.log(`Webhook recibido: ${eventType}`);

  try {
    switch (eventType) {
      case 'user.created':
        await handleUserCreated(eventData);
        break;

      case 'user.updated':
        await handleUserUpdated(eventData);
        break;

      case 'user.deleted':
        await handleUserDeleted(eventData);
        break;

      default:
        console.log(`Evento no manejado: ${eventType}`);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error(`Error procesando evento ${eventType}:`, error);
    return res.status(500).json({ error: 'Error processing webhook' });
  }
};

// Crear usuario cuando se registra en Clerk
async function handleUserCreated(data) {
  const { id, email_addresses, first_name, last_name, image_url } = data;

  // Obtener el email principal
  const primaryEmail = email_addresses?.find(
    (email) => email.id === data.primary_email_address_id
  );

  const newUser = new User({
    clerkId: id,
    email: primaryEmail?.email_address || '',
    firstName: first_name || '',
    lastName: last_name || '',
    imageUrl: image_url || '',
  });

  await newUser.save();
  console.log(`Usuario creado en MongoDB: ${newUser.email} (${newUser.clerkId})`);
}

// Actualizar usuario cuando se modifica en Clerk
async function handleUserUpdated(data) {
  const { id, email_addresses, first_name, last_name, image_url } = data;

  const primaryEmail = email_addresses?.find(
    (email) => email.id === data.primary_email_address_id
  );

  const updatedUser = await User.findOneAndUpdate(
    { clerkId: id },
    {
      email: primaryEmail?.email_address || '',
      firstName: first_name || '',
      lastName: last_name || '',
      imageUrl: image_url || '',
    },
    { new: true }
  );

  if (updatedUser) {
    console.log(`Usuario actualizado: ${updatedUser.email} (${updatedUser.clerkId})`);
  } else {
    console.log(`Usuario no encontrado para actualizar: ${id}`);
  }
}

// Eliminar usuario cuando se elimina de Clerk
async function handleUserDeleted(data) {
  const { id } = data;

  const deletedUser = await User.findOneAndDelete({ clerkId: id });

  if (deletedUser) {
    console.log(`Usuario eliminado: ${deletedUser.email} (${deletedUser.clerkId})`);
  } else {
    console.log(`Usuario no encontrado para eliminar: ${id}`);
  }
}
