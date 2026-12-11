export enum FeatureFlags {
  Reviews = 'reviews',
}
export enum FeatureCategory { Engagement = "engagement"}

export const FEATURE_CATEGORY: Record<FeatureFlags, FeatureCategory> = {
  [FeatureFlags.Reviews]: FeatureCategory.Engagement,
};
