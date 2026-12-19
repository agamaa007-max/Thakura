import crypto from 'node:crypto';
import path from 'node:path';
import { AppError } from '../utils/errors.js';

const BUCKET = 'documents';

function sanitizeExt(filename, mimeType) {
  const ext = path.extname(filename || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  if (['.pdf', '.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return ext;
  const map = {
    'application/pdf': '.pdf',
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
  };
  return map[mimeType] || '.bin';
}

export async function uploadPrivateDocument(supabase, { organizationId, folder, file }) {
  const ext = sanitizeExt(file.originalname, file.mimetype);
  const safeName = `${crypto.randomUUID()}${ext}`;
  const storagePath = `${organizationId}/${folder}/${safeName}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new AppError(500, 'STORAGE_UPLOAD_FAILED', 'Failed to upload document to Supabase Storage.');
  }

  return {
    path: storagePath,
    name: file.originalname.slice(0, 180),
    mime: file.mimetype,
  };
}

export async function createSignedDocumentUrl(supabase, storagePath, expiresInSeconds = 300) {
  if (!storagePath) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'No document is attached to this record.');
  }
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new AppError(500, 'SIGNED_URL_FAILED', 'Unable to generate secure document download link.');
  }

  return data.signedUrl;
}
