import multer from 'multer';
import { config } from '../config/env';
import { Request } from 'express';

const storage = multer.memoryStorage();

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void {
  const allowedMimes = ['application/pdf'];
  const allowedExts = ['.pdf'];

  const ext = '.' + file.originalname.split('.').pop()?.toLowerCase();

  if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
    cb(new Error('Only PDF files are allowed'));
    return;
  }

  cb(null, true);
}

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
  },
});
