import { Router } from 'express';
import {
  createOrGetConversation,
  getConversation,
  listConversations,
  togglePin,
  updateConversationFlags,
} from '../controllers/conversationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createConversationSchema,
  pinConversationSchema,
  toggleMuteArchiveSchema,
} from '../validators/chatValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listConversations);
router.post('/', validateBody(createConversationSchema), createOrGetConversation);
router.post('/pin', validateBody(pinConversationSchema), togglePin);
router.get('/:id', getConversation);
router.patch('/:id/flags', validateBody(toggleMuteArchiveSchema), updateConversationFlags);

export default router;
