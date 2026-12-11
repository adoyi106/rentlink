import { Injectable } from '@nestjs/common';
import { StorageService } from './storage.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';

export interface ImageUploadInput {
  buffer: Buffer;
  fileName: string;
  contentType: string;
  folder: string;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime'];
const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024;

@Injectable()
export class ImageUploadService {
  constructor(private readonly storageService: StorageService) {}

  async uploadImage(input: ImageUploadInput): Promise<{ key: string }> {
    if (!ALLOWED_IMAGE_TYPES.includes(input.contentType)) {
      throw new AppError(ErrorCode.BadRequest, 'Only JPG and PNG images are allowed');
    }
    if (input.buffer.length > MAX_IMAGE_SIZE_BYTES) {
      throw new AppError(ErrorCode.BadRequest, 'Image must be 5MB or smaller');
    }
    return this.storageService.upload(input);
  }

  async uploadVideo(input: ImageUploadInput): Promise<{ key: string }> {
    if (!ALLOWED_VIDEO_TYPES.includes(input.contentType)) {
      throw new AppError(ErrorCode.BadRequest, 'Only MP4 and MOV videos are allowed');
    }
    if (input.buffer.length > MAX_VIDEO_SIZE_BYTES) {
      throw new AppError(ErrorCode.BadRequest, 'Video must be 100MB or smaller');
    }
    return this.storageService.upload(input);
  }
}
