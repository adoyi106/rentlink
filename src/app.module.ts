import { Module } from '@nestjs/common';
// import { AppController } from './app.controller';
// import { AppService } from './app.service';
import {BullModule} from '@nestjs/bullmq';
import { AuthModule } from './modules/client-module/auth/auth.module';
import { PrismaModule } from './modules/db/prisma.module';
import { RedisModule } from './modules/db/redis.module';
import { UsersModule } from './modules/client-module/users/users.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtGuard } from './modules/client-module/auth/jwt.guard';
import { RoleGuard } from './shared/guards/roles.guard';
import configuration from './libs/configuration';
import { NotificationModule } from './modules/notification/notification.module';
import { StorageModule } from './modules/storage/storage.module';
import { KycModule } from './modules/client-module/kyc/kyc.module';
import { GeocodingModule } from './modules/geocoding/geocoding.module';
import { PropertiesModule } from './modules/client-module/properties/properties.module';
import { FeatureFlagsModule } from './modules/feature-flags/feature-flags.module';
import { FeatureFlagGuard } from './shared/guards/feature-flag.guard';


const config = configuration();
@Module({
  imports: [BullModule.forRootAsync({
useFactory: ()=> ({
  connection: {
    host: config.redis.host,
    port: config.redis.port,
  }
})
  }), AuthModule, PrismaModule, RedisModule, UsersModule, NotificationModule, StorageModule, KycModule, GeocodingModule, PropertiesModule, FeatureFlagsModule],
  providers: [
    {provide: APP_GUARD, useClass: JwtGuard},
    {provide: APP_GUARD,useClass: RoleGuard },
    {provide: APP_GUARD, useClass: FeatureFlagGuard},
  ],

})
export class AppModule {}
