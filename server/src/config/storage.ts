import multer from 'multer';

// Usamos memoryStorage para subir a Cloudinary en lugar de disco local
const memoryStorage = multer.memoryStorage();

export const avatarUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (_req, file, cb) => {
    const mt = (file.mimetype || '').toLowerCase();
    const on = (file.originalname || '').toLowerCase();
    if (mt.startsWith('image/')) {
      cb(null, true);
      return;
    }
    // Android / React Native a veces envían application/octet-stream u otro tipo aunque sea imagen.
    if (/\.(jpe?g|png|gif|webp|heic|heif)$/i.test(on)) {
      cb(null, true);
      return;
    }
    cb(new Error('Solo se permiten imágenes'));
  }
});

export const coverUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 8 * 1024 * 1024 // 8MB
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Solo se permiten imagenes'));
      return;
    }
    cb(null, true);
  }
});

export const communityIconUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Solo se permiten imágenes'));
      return;
    }
    cb(null, true);
  }
});

/** Adjuntos en chats privados/grupo: imagen, vídeo o audio (nota de voz). */
export const chatAttachmentUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 45 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const mt = (file.mimetype || '').toLowerCase();
    if (
      mt.startsWith('image/') ||
      mt.startsWith('video/') ||
      mt.startsWith('audio/') ||
      mt === 'application/octet-stream'
    ) {
      cb(null, true);
      return;
    }
    const on = (file.originalname || '').toLowerCase();
    if (
      /\.(jpe?g|png|gif|webp|heic|heif|mp4|mov|m4v|webm|mkv|m4a|aac|mp3|wav|ogg|opus|caf)$/i.test(
        on
      )
    ) {
      cb(null, true);
      return;
    }
    cb(new Error('Solo se permiten imágenes, videos o audio'));
  }
});

/** Adjuntos en canales de comunidad (imagen o video, subida a Cloudinary). */
export const channelAttachmentUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 45 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const mt = (file.mimetype || '').toLowerCase();
    if (mt.startsWith('image/') || mt.startsWith('video/')) {
      cb(null, true);
      return;
    }
    const on = (file.originalname || '').toLowerCase();
    if (/\.(jpe?g|png|gif|webp|heic|heif|mp4|mov|m4v|webm|mkv)$/i.test(on)) {
      cb(null, true);
      return;
    }
    cb(new Error('Solo se permiten imágenes o videos'));
  }
});

export const communityCoverUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 8 * 1024 * 1024 // 8MB
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Solo se permiten imágenes'));
      return;
    }
    cb(null, true);
  }
});
