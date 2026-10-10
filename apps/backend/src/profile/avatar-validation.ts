import { BadRequestException } from '@nestjs/common';

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export function validateAvatar(file?: {
  buffer: Buffer;
  mimetype: string;
  size: number;
}) {
  if (
    !file ||
    !file.size ||
    file.size > AVATAR_MAX_BYTES ||
    file.buffer.length > AVATAR_MAX_BYTES
  ) {
    throw new BadRequestException(
      'Choose a JPEG, PNG or WebP image up to 2 MB.',
    );
  }
  const b = file.buffer;
  const valid =
    (file.mimetype === 'image/jpeg' &&
      b.length > 3 &&
      b.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) ||
    (file.mimetype === 'image/png' &&
      b.length > 8 &&
      b
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (file.mimetype === 'image/webp' &&
      b.length > 16 &&
      b.toString('ascii', 0, 4) === 'RIFF' &&
      b.toString('ascii', 8, 12) === 'WEBP' &&
      ['VP8 ', 'VP8L', 'VP8X'].includes(b.toString('ascii', 12, 16)));
  if (!valid)
    throw new BadRequestException(
      'The image contents must match JPEG, PNG or WebP format.',
    );
  return file;
}
