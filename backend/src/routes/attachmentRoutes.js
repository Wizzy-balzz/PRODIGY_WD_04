import { Router } from 'express';
import { download, upload, uploadMiddleware } from '../controllers/attachmentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/upload', uploadMiddleware, upload);
router.get('/:id/download', download);

export default router;
