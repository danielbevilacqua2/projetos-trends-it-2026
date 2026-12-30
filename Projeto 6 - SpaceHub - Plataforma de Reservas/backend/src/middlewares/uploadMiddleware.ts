import multer from 'multer';

export function createImageUploadMiddleware(maxUploadBytes: number) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxUploadBytes,
      files: 1,
    },
  }).single('image');
}
