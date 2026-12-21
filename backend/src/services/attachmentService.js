import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { isConversationMember } from './conversationService.js';
import { isRoomMember } from './roomService.js';

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.pdf',
  '.txt',
  '.csv',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
]);

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

function hasValidMagicBytes(buffer, ext) {
  if (!buffer || buffer.length < 4) return ext === '.txt' || ext === '.csv';
  const hex = buffer.subarray(0, 8).toString('hex').toLowerCase();
  if (ext === '.png') return hex.startsWith('89504e47');
  if (ext === '.jpg' || ext === '.jpeg') return hex.startsWith('ffd8ff');
  if (ext === '.gif') return hex.startsWith('47494638');
  if (ext === '.webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (ext === '.pdf') return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  if (['.docx', '.xlsx', '.pptx'].includes(ext)) return hex.startsWith('504b0304');
  if (['.doc', '.xls', '.ppt'].includes(ext)) return hex.startsWith('d0cf11e0');
  if (ext === '.txt' || ext === '.csv') {
    // Reject obvious binary/executable headers (MZ, ELF)
    return !hex.startsWith('4d5a') && !hex.startsWith('7f454c46');
  }
  return false;
}

export async function saveUploadedAttachment(file, uploaderId) {
  if (!file) {
    throw new AppError(400, 'No file provided', 'NO_FILE');
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new AppError(400, `File type "${ext || 'unknown'}" is not allowed`, 'UNSUPPORTED_FILE_TYPE');
  }

  if (!hasValidMagicBytes(file.buffer, ext)) {
    throw new AppError(400, 'File content does not match its declared extension', 'INVALID_FILE_SIGNATURE');
  }

  await fs.mkdir(env.upload.dir, { recursive: true });

  const safeStoredName = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.resolve(env.upload.dir, safeStoredName);

  // Path traversal guard
  if (!fullPath.startsWith(path.resolve(env.upload.dir) + path.sep)) {
    throw new AppError(400, 'Invalid file path', 'INVALID_PATH');
  }

  await fs.writeFile(fullPath, file.buffer);

  const fileKind = IMAGE_EXTENSIONS.has(ext) ? 'image' : 'document';
  const safeMime = MIME_BY_EXT[ext] || 'application/octet-stream';
  const sanitizedOriginal = path.basename(file.originalname).slice(0, 255);

  const res = await query(
    `INSERT INTO attachments (uploader_id, original_name, stored_name, mime_type, file_size, file_kind)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [uploaderId, sanitizedOriginal, safeStoredName, safeMime, file.size, fileKind]
  );

  return {
    id: res.insertId,
    originalName: sanitizedOriginal,
    mimeType: safeMime,
    fileSize: file.size,
    fileKind,
    url: `/api/attachments/${res.insertId}/download`,
  };
}

export async function getAuthorizedAttachment(attachmentId, userId) {
  const rows = await query(
    `SELECT a.id, a.message_id AS messageId, a.uploader_id AS uploaderId,
            a.original_name AS originalName, a.stored_name AS storedName,
            a.mime_type AS mimeType, a.file_size AS fileSize, a.file_kind AS fileKind,
            m.conversation_id AS conversationId, m.room_id AS roomId
     FROM attachments a
     LEFT JOIN messages m ON m.id = a.message_id
     WHERE a.id = ?
     LIMIT 1`,
    [attachmentId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'Attachment not found', 'NOT_FOUND');
  }

  const att = rows[0];
  let authorized = Number(att.uploaderId) === Number(userId);

  if (!authorized && att.conversationId) {
    authorized = await isConversationMember(att.conversationId, userId);
  } else if (!authorized && att.roomId) {
    authorized = Boolean(await isRoomMember(att.roomId, userId));
  }

  if (!authorized) {
    throw new AppError(403, 'You are not authorized to access this file', 'FORBIDDEN');
  }

  const filePath = path.resolve(env.upload.dir, path.basename(att.storedName));
  if (!filePath.startsWith(path.resolve(env.upload.dir) + path.sep)) {
    throw new AppError(400, 'Invalid attachment path', 'INVALID_PATH');
  }

  return { ...att, filePath };
}
