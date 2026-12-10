import 'server-only';
import sharp from 'sharp';
import { requireAdmin } from './authorization';
import { imageInput, uuid } from './validation';
import { auditedImageWrite } from './audit';
export async function uploadImage(form: FormData) {
  const { db } = await requireAdmin();
  const kind = form.get('kind');
  if (kind !== 'vehicle' && kind !== 'showroom') throw new Error('Invalid image target');
  const target = uuid(form.get('target'));
  const file = form.get('file');
  if (!(file instanceof File)) throw new Error('Image required');
  const alt = imageInput(file, form.get('alt'), form.get('privacyReviewed') === 'true');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = bytes.slice(0,8).join(',') === '137,80,78,71,13,10,26,10';
  const webp = String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
  if (!(file.type === 'image/jpeg' && jpeg || file.type === 'image/png' && png || file.type === 'image/webp' && webp)) throw new Error('Image signature mismatch');
  // Re-encode to strip EXIF/GPS/comments and reject corrupt/decompression-bomb inputs.
  const clean = await sharp(bytes, { limitInputPixels: 24000000 }).rotate().webp({ quality: 88 }).toBuffer();
  // Real image, explicitly reviewed by admin before upload to the public bucket.
  const path = `${target}/${crypto.randomUUID()}.webp`;
  const bucket = kind === 'vehicle' ? 'vehicle-images' : 'showroom-images';
  const { error } = await db.storage.from(bucket).upload(path, clean, { contentType: 'image/webp', upsert: false });
  if (error) throw new Error('Image upload failed');
  try {
    await auditedImageWrite(db, {kind, target, path, alt});
  } catch (error) {
    await db.storage.from(bucket).remove([path]);
    throw error;
  }
  return { path };
}
