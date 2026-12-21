import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  statusText: z.string().trim().max(120).optional(),
  avatarUrl: z.string().trim().max(512).optional().nullable(),
});

export const updateSettingsSchema = z.object({
  theme: z.enum(['light', 'dark']).optional(),
  browserNotifications: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  showReadReceipts: z.boolean().optional(),
});
