import { Router } from 'express';
import {
  listMessages,
  markRead,
  react,
  remove,
  search,
  sharedMedia,
} from '../controllers/messageController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { reactionSchema } from '../validators/chatValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listMessages);
router.get('/search', search);
router.get('/media', sharedMedia);
router.post('/read', markRead);
router.delete('/:id', remove);
router.post('/:id/reactions', validateBody(reactionSchema), react);

export default router;
