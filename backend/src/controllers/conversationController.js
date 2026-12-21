import {
  getConversationByIdForUser,
  getOrCreateDirectConversation,
  listUserConversations,
  togglePinTarget,
  updateConversationMemberFlags,
} from '../services/conversationService.js';
import { asyncHandler } from '../utils/errors.js';

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await listUserConversations(req.session.userId);
  res.json({ success: true, data: { conversations } });
});

export const createOrGetConversation = asyncHandler(async (req, res) => {
  const conversation = await getOrCreateDirectConversation(
    req.session.userId,
    req.body.targetUserId
  );
  res.status(201).json({ success: true, data: { conversation } });
});

export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await getConversationByIdForUser(
    Number(req.params.id),
    req.session.userId
  );
  res.json({ success: true, data: { conversation } });
});

export const updateConversationFlags = asyncHandler(async (req, res) => {
  const conversation = await updateConversationMemberFlags(
    Number(req.params.id),
    req.session.userId,
    req.body
  );
  res.json({ success: true, data: { conversation } });
});

export const togglePin = asyncHandler(async (req, res) => {
  const result = await togglePinTarget(
    req.session.userId,
    req.body.targetType,
    req.body.targetId
  );
  res.json({ success: true, data: result });
});
