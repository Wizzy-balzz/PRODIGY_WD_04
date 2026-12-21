import { Router } from 'express';
import {
  create,
  getOne,
  join,
  leave,
  listMine,
  listPublic,
  mute,
  removeMember,
  update,
} from '../controllers/roomController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createRoomSchema, updateRoomSchema } from '../validators/chatValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/public', listPublic);
router.get('/mine', listMine);
router.post('/', validateBody(createRoomSchema), create);
router.get('/:id', getOne);
router.patch('/:id', validateBody(updateRoomSchema), update);
router.post('/:id/join', join);
router.post('/:id/leave', leave);
router.post('/:id/mute', mute);
router.delete('/:id/members/:userId', removeMember);

export default router;
