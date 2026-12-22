import { BadRequestException, Controller, HttpCode, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { randomBytes } from 'crypto';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, UPLOAD_ROOT, UploadsService } from '../services/uploads.service';

mkdirSync(UPLOAD_ROOT, { recursive: true });

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  /** KYC documents, part bills and profile photos. JPG / PNG / WEBP / PDF up to 5 MB. */
  @Post()
  @HttpCode(201)
  @ApiConsumes('multipart/form-data')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOAD_ROOT,
        filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomBytes(12).toString('hex')}${ALLOWED_MIME[file.mimetype]}`),
      }),
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
      fileFilter: (_req, file, cb) =>
        ALLOWED_MIME[file.mimetype] ? cb(null, true) : cb(new BadRequestException('Only JPG, PNG, WEBP or PDF files are allowed'), false),
    }),
  )
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choose a file to upload');
    return this.uploads.verify(file);
  }
}
