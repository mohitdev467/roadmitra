import { BadRequestException, Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';

export const UPLOAD_ROOT = 'uploads';
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

const SIGNATURES: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP',
  'application/pdf': (b) => b.subarray(0, 5).toString() === '%PDF-',
};

@Injectable()
export class UploadsService {
  /** Rejects files whose content does not match the declared type (e.g. renamed executables). */
  async verify(file: Express.Multer.File) {
    const handle = await fs.open(file.path, 'r');
    const head = Buffer.alloc(12);
    try {
      await handle.read(head, 0, 12, 0);
    } finally {
      await handle.close();
    }
    if (!SIGNATURES[file.mimetype]?.(head)) {
      await fs.unlink(file.path).catch(() => undefined);
      throw new BadRequestException('File content does not match its type. Upload a real JPG, PNG, WEBP or PDF.');
    }
    return {
      url: `/${UPLOAD_ROOT}/${file.filename}`,
      name: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
    };
  }
}
