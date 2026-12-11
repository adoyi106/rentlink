import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/modules/db/prisma.service';
import { RedisService } from 'src/modules/db/redis.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { CreateFeatureFlagDto } from './dto/feature-flag.dto';

const CACHE_TTL_SECONDS = 30;
const cacheKey = (name: string) => `feature-flag:${name}`;

@Injectable()
export class FeatureFlagsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Unknown flags count as disabled. Redis is a cache only — if it's down, we read Postgres. */
  async isEnabled(name: string): Promise<boolean> {
    if (this.cacheReady()) {
      try {
        const cached = await this.redis.get(cacheKey(name));
        if (cached !== null) return cached === '1';
      } catch {}
    }

    const flag = await this.prisma.featureFlag.findUnique({
      where: { name },
      select: { isEnabled: true },
    });
    const enabled = flag?.isEnabled ?? false;

    if (this.cacheReady()) {
      try {
        await this.redis.set(
          cacheKey(name),
          enabled ? '1' : '0',
          'EX',
          CACHE_TTL_SECONDS,
        );
      } catch {}
    }
    return enabled;
  }

  // ioredis doesn't throw while disconnected — it queues commands and retries, which would hang the request.
  // So only touch the cache when the connection is actually up.
  private cacheReady() {
    return this.redis.status === 'ready';
  }

  findAll() {
    return this.prisma.featureFlag.findMany({ orderBy: { name: 'asc' } });
  }

  async create(dto: CreateFeatureFlagDto) {
    try {
      const flag = await this.prisma.featureFlag.create({ data: dto });
      await this.invalidate(flag.name);
      return flag;
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new AppError(
          ErrorCode.Conflict,
          `Feature flag "${dto.name}" already exists`,
        );
      }
      throw e;
    }
  }

  async setEnabled(name: string, isEnabled: boolean) {
    try {
      const flag = await this.prisma.featureFlag.update({
        where: { name },
        data: { isEnabled },
      });
      await this.invalidate(name);
      return flag;
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2025'
      ) {
        throw new AppError(ErrorCode.NotFound, 'Feature flag not found');
      }
      throw e;
    }
  }

  // Drop the cached value so the change applies on the next request, not after the TTL.
  private async invalidate(name: string) {
    if (!this.cacheReady()) return;
    try {
      await this.redis.del(cacheKey(name));
    } catch {}
  }
}
