import { Global, Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { StorageProviderFactory } from './storage-provider.factory';
import { ImageUploadService } from './image-upload.service';

@Global()
@Module({
  providers: [StorageService, StorageProviderFactory, ImageUploadService],
  exports: [StorageService, ImageUploadService],
})
export class StorageModule {}
