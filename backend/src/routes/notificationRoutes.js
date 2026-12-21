import { Router } from 'express';
import { list, markAllRead, markRead } from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', list);
router.post('/read-all', markAllRead);
router.post('/:id/read', markRead);

export default router;
