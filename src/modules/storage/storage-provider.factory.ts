import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/modules/db/prisma.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { StorageStrategy } from './strategies/storage-strategy.interface';
import { S3CompatibleStorageStrategy } from './strategies/s3-compatible.strategy';

@Injectable()
export class StorageProviderFactory {
  constructor(private readonly prisma: PrismaService) {}

  async getStrategy(): Promise<StorageStrategy> {
    const active = await this.prisma.storageProvider.findFirst({ where: { isActive: true } });
    if (!active) throw new AppError(ErrorCode.NotFound, 'No active storage provider configured');

    // All settings (not just credentials) come from env vars, keyed by provider name —
    // matches how StorageProvider carries no `config` column.
    const envPrefix = active.name.toUpperCase();
    const bucket = process.env[`${envPrefix}_BUCKET`];
    const region = process.env[`${envPrefix}_REGION`];
    const endpoint = process.env[`${envPrefix}_ENDPOINT`];
    const accessKeyId = process.env[`${envPrefix}_ACCESS_KEY_ID`];
    const secretAccessKey = process.env[`${envPrefix}_SECRET_ACCESS_KEY`];

    if (!bucket || !region || !accessKeyId || !secretAccessKey) {
      throw new AppError(ErrorCode.Internal, `Missing configuration for storage provider "${active.name}"`);
    }

    switch (active.name) {
      case 'cloudflare_r2':
      case 'aws_s3':
        return new S3CompatibleStorageStrategy(bucket, endpoint, region, accessKeyId, secretAccessKey);
      default:
        throw new AppError(ErrorCode.NotFound, `Unsupported storage provider "${active.name}"`);
    }
  }
}
