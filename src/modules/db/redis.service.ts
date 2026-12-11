import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import configuration from 'src/libs/configuration';

const config = configuration();

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    super({ host: config.redis.host, port: config.redis.port });
  }

  async onModuleDestroy() {
    await this.quit();
  }
}
