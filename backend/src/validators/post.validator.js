import { limits } from '../config/limits.js';
import { InputError } from '../utils/inputError.js';

const objectIdPattern = /^[a-f0-9]{24}$/i;

/** Reject malformed IDs before Mongoose attempts to cast a route parameter. */
export function postId(id) {
  if (!objectIdPattern.test(id)) throw new InputError('Post not found.', 404);
  return id;
}

/** Verify that the image header matches the declared file type. */
function hasImageSignature(bytes, format) {
  switch (format) {
    case 'png':
      return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case 'jpeg':
      return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case 'gif':
      return ['GIF87a', 'GIF89a'].includes(bytes.toString('latin1', 0, 6));
    case 'webp':
      return (
        bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP'
      );
    default:
      return false;
  }
}

/** Check a base64 image data URL, its decoded size and its file signature. */
function validateImage(image) {
  const match = image.match(/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match || match[2].length % 4 !== 0)
    throw new InputError('Image must be a PNG, JPEG, WebP or GIF.');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > limits.imageBytes) throw new InputError('Image must be at most 1 MB.');
  if (!hasImageSignature(bytes, match[1])) throw new InputError('Invalid image file signature.');
}

/** Accept text, an image, or both, and discard any client-supplied author fields. */
export function postInput(body = {}) {
  if (!body || typeof body !== 'object') throw new InputError('Invalid request.');
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const image = typeof body.image === 'string' ? body.image : '';
  if (text.length > limits.text) throw new InputError('Post exceeds 600 characters.');
  if (!text && !image) throw new InputError('Add text, an image, or both.');
  if (image) validateImage(image);
  return { text, image };
}

/** Require an explicit boolean so retrying a like request cannot reverse it. */
export function likeInput(body) {
  if (typeof body?.liked !== 'boolean') throw new InputError('liked must be true or false.');
  return body.liked;
}

/** Trim comment text and reject empty or oversized replies. */
export function commentInput(body = {}) {
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > limits.comment)
    throw new InputError('Comment must have 1–280 characters.');
  return text;
}

/** Parse the optional feed cursor and constrain the page size to 1–30 posts. */
export function pageInput(query = {}) {
  const limit = Number(query.limit ?? '12');
  if (!Number.isInteger(limit) || limit < 1 || limit > 30)
    throw new InputError('Invalid page size.');
  const cursor = query.cursor;
  if (cursor !== undefined && (typeof cursor !== 'string' || !objectIdPattern.test(cursor))) {
    throw new InputError('Invalid page cursor.');
  }
  return { limit, cursor };
}
