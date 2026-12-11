import { Injectable } from '@nestjs/common';
import { StorageProviderFactory } from './storage-provider.factory';
import { UploadParams } from './strategies/storage-strategy.interface';

@Injectable()
export class StorageService {
  constructor(private readonly factory: StorageProviderFactory) {}

  async upload(params: UploadParams) {
    return (await this.factory.getStrategy()).upload(params);
  }

  async getSignedUrl(key: string) {
    return (await this.factory.getStrategy()).getSignedUrl(key);
  }

  async delete(key: string) {
    return (await this.factory.getStrategy()).delete(key);
  }
}
