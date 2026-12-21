import {
  deleteMessage,
  getMessages,
  getSharedMediaAndFiles,
  markMessagesRead,
  searchMessages,
  toggleMessageReaction,
} from '../services/messageService.js';
import { getConversationMemberIds } from '../services/conversationService.js';
import { getRoomMemberIds } from '../services/roomService.js';
import { emitToUsers } from '../websocket/wsServer.js';
import { asyncHandler, AppError } from '../utils/errors.js';

export const listMessages = asyncHandler(async (req, res) => {
  const conversationId = req.query.conversationId ? Number(req.query.conversationId) : null;
  const roomId = req.query.roomId ? Number(req.query.roomId) : null;
  const beforeId = req.query.beforeId ? Number(req.query.beforeId) : null;
  const limit = req.query.limit ? Number(req.query.limit) : 30;

  if (!conversationId && !roomId) {
    throw new AppError(400, 'Provide conversationId or roomId', 'INVALID_QUERY');
  }

  const data = await getMessages({
    conversationId,
    roomId,
    userId: req.session.userId,
    beforeId,
    limit,
  });

  res.json({ success: true, data });
});

export const search = asyncHandler(async (req, res) => {
  const conversationId = req.query.conversationId ? Number(req.query.conversationId) : null;
  const roomId = req.query.roomId ? Number(req.query.roomId) : null;
  const q = req.query.q || '';

  const messages = await searchMessages({
    conversationId,
    roomId,
    userId: req.session.userId,
    q,
  });

  res.json({ success: true, data: { messages } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await deleteMessage(Number(req.params.id), req.session.userId);
  const memberIds = result.conversationId
    ? await getConversationMemberIds(result.conversationId)
    : await getRoomMemberIds(result.roomId);

  emitToUsers(memberIds, 'message:deleted', result);
  res.json({ success: true, data: result });
});

export const react = asyncHandler(async (req, res) => {
  const message = await toggleMessageReaction(
    Number(req.params.id),
    req.session.userId,
    req.body.emoji
  );
  const memberIds = message.conversationId
    ? await getConversationMemberIds(message.conversationId)
    : await getRoomMemberIds(message.roomId);

  emitToUsers(memberIds, 'message:reaction_updated', { message });
  res.json({ success: true, data: { message } });
});

export const markRead = asyncHandler(async (req, res) => {
  const conversationId = req.body.conversationId ? Number(req.body.conversationId) : null;
  const roomId = req.body.roomId ? Number(req.body.roomId) : null;
  const upToMessageId = req.body.upToMessageId ? Number(req.body.upToMessageId) : null;

  const updated = await markMessagesRead({
    conversationId,
    roomId,
    userId: req.session.userId,
    upToMessageId,
  });

  if (updated.length > 0) {
    const senderIds = [...new Set(updated.map((u) => Number(u.senderId)))];
    emitToUsers(senderIds, 'message:read_receipt', {
      conversationId,
      roomId,
      readerId: req.session.userId,
      messageIds: updated.map((u) => u.messageId),
      readAt: new Date().toISOString(),
    });
  }

  res.json({ success: true, data: { markedCount: updated.length } });
});

export const sharedMedia = asyncHandler(async (req, res) => {
  const conversationId = req.query.conversationId ? Number(req.query.conversationId) : null;
  const roomId = req.query.roomId ? Number(req.query.roomId) : null;

  if (!conversationId && !roomId) {
    throw new AppError(400, 'Provide conversationId or roomId', 'INVALID_QUERY');
  }

  const items = await getSharedMediaAndFiles({
    conversationId,
    roomId,
    userId: req.session.userId,
  });

  res.json({ success: true, data: { items } });
});
