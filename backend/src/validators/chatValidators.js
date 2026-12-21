import { z } from 'zod';

export const createConversationSchema = z.object({
  targetUserId: z.coerce.number().int().positive('Valid targetUserId is required'),
});

export const createRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Room name must be at least 2 characters')
    .max(100, 'Room name must be at most 100 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .optional()
    .default(''),
  isPrivate: z.boolean().optional().default(false),
  avatarUrl: z.string().trim().max(512).optional().nullable(),
});

export const updateRoomSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  avatarUrl: z.string().trim().max(512).optional().nullable(),
});

export const sendMessageSchema = z.object({
  conversationId: z.coerce.number().int().positive().optional().nullable(),
  roomId: z.coerce.number().int().positive().optional().nullable(),
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(4000, 'Message cannot exceed 4000 characters'),
  messageType: z.enum(['text', 'image', 'file']).optional().default('text'),
  replyToMessageId: z.coerce.number().int().positive().optional().nullable(),
  clientMessageId: z.string().trim().max(64).optional().nullable(),
  attachmentIds: z.array(z.coerce.number().int().positive()).max(5).optional().default([]),
}).refine((data) => Boolean(data.conversationId) !== Boolean(data.roomId), {
  message: 'Provide either conversationId or roomId, not both',
});

export const reactionSchema = z.object({
  emoji: z.string().trim().min(1).max(32),
});

export const pinConversationSchema = z.object({
  targetType: z.enum(['conversation', 'room']),
  targetId: z.coerce.number().int().positive(),
});

export const toggleMuteArchiveSchema = z.object({
  isMuted: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});
