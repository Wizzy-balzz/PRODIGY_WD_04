import multer from 'multer';
import { env } from '../config/env.js';
import {
  getAuthorizedAttachment,
  saveUploadedAttachment,
} from '../services/attachmentService.js';
import { asyncHandler } from '../utils/errors.js';

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.upload.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
}).single('file');

export const upload = asyncHandler(async (req, res) => {
  const attachment = await saveUploadedAttachment(req.file, req.session.userId);
  res.status(201).json({ success: true, data: { attachment } });
});

export const download = asyncHandler(async (req, res) => {
  const att = await getAuthorizedAttachment(Number(req.params.id), req.session.userId);
  res.setHeader('Content-Type', att.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const disposition = att.fileKind === 'image' ? 'inline' : 'attachment';
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${encodeURIComponent(att.originalName)}"`
  );
  res.sendFile(att.filePath);
});
