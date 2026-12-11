import { SetMetadata } from '@nestjs/common';
import { FeatureFlags } from '../enum/feature-flags.enum';

export const FEATURE_FLAG_KEY = 'featureFlag';
export const FeatureFlag = (name: FeatureFlags) =>
  SetMetadata(FEATURE_FLAG_KEY, name);
