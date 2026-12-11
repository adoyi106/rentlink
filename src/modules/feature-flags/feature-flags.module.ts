import { Global, Module } from '@nestjs/common';
import { FeatureFlagsController } from './feature-flags.controller';
import { FeatureFlagsService } from './feature-flags.service';
import { UserFeatureSettingsController } from './user-feature-settings.controller';
import { UserFeatureSettingsService } from './user-feature-settings.service';

// Global so FeatureFlagGuard (registered as APP_GUARD) can inject the service.
@Global()
@Module({
  controllers: [FeatureFlagsController, UserFeatureSettingsController],
  providers: [FeatureFlagsService, UserFeatureSettingsService],
  exports: [FeatureFlagsService, UserFeatureSettingsService],
})
export class FeatureFlagsModule {}
