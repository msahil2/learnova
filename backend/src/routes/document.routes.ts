import { Router } from 'express';
import { documentController } from '../controllers/document.controller';
import { authenticate } from '../middleware/auth.middleware';
import { uploadMiddleware } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  documentIdValidator,
  paginationValidator,
} from '../validators/document.validator';

const router = Router();

// All document routes are protected
router.use(authenticate);

// POST /api/documents/upload
router.post(
  '/upload',
  uploadMiddleware.single('pdf'),
  documentController.upload.bind(documentController)
);

// GET /api/documents
router.get('/', paginationValidator, validate, documentController.getDocuments.bind(documentController));

// GET /api/documents/:id
router.get('/:id', documentIdValidator, validate, documentController.getDocument.bind(documentController));

// GET /api/documents/:id/url  (pre-signed S3 URL)
router.get('/:id/url', documentIdValidator, validate, documentController.getPresignedUrl.bind(documentController));

// DELETE /api/documents/:id
router.delete('/:id', documentIdValidator, validate, documentController.deleteDocument.bind(documentController));

export default router;
