import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FeatureFlagsService } from 'src/modules/feature-flags/feature-flags.service';
import { AppError } from '../errors/app-erro';
import { ErrorCode } from '../errors/erros-codes';
import { FEATURE_FLAG_KEY } from '../decorators/feature-flag.decorator';
import { FeatureFlags } from '../enum/feature-flags.enum';
import { UserFeatureSetting } from '@prisma/client';
import { UserFeatureSettingsService } from 'src/modules/feature-flags/user-feature-settings.service';

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private featureFlags: FeatureFlagsService,
    private userFeatures: UserFeatureSettingsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const flag = this.reflector.getAllAndOverride<FeatureFlags>(
      FEATURE_FLAG_KEY,
      [context.getHandler(), context.getClass()],
    );
    // if (!flag) return true;
    const userId = context.switchToHttp().getRequest().user?.sub;
    const enabled = userId
      ? await this.userFeatures.isEnabledForUser(userId, flag)
      : await this.featureFlags.isEnabled(flag);
    if (enabled) return true;
    if (await this.featureFlags.isEnabled(flag)) return true;
    // 404, not 403 — a switched-off feature should look like it doesn't exist.
    throw new AppError(ErrorCode.NotFound, 'Not found');
  }
}
