import { Injectable } from "@nestjs/common";
import { PrismaService } from "../db/prisma.service";
import { FeatureFlagsService } from "./feature-flags.service";
import { SetUserCategoryDto, SetUserFeatureDto } from "./dto/user-feature-setting.dto";
import { FEATURE_CATEGORY } from "src/shared/enum/feature-flags.enum";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";

@Injectable()
export class UserFeatureSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async isEnabledForUser(publicId: string, feature: string): Promise<boolean> {
    const row = await this.prisma.userFeatureSetting.findFirst({
      where: { featureName: feature, user: { publicId } },
      select: { isEnabled: true, categoryEnabled: true },
    });
    if (row) return row.categoryEnabled && row.isEnabled;
    return this.flags.isEnabled(feature); 
  }

  async setFeature(publicId: string, dto: SetUserFeatureDto, adminPublicId: string) {
    const [user, admin] = await this.resolveUsers(publicId, adminPublicId);
    const categoryName = FEATURE_CATEGORY[dto.featureName];
   
    const sibling = await this.prisma.userFeatureSetting.findFirst({
      where: { userId: user.id, categoryName }, select: { categoryEnabled: true },
    });
    return this.prisma.userFeatureSetting.upsert({
      where: { userId_featureName: { userId: user.id, featureName: dto.featureName } },
      create: {
        userId: user.id, featureName: dto.featureName, categoryName,
        categoryEnabled: sibling?.categoryEnabled ?? true,
        isEnabled: dto.isEnabled, changedBy: admin.id,
      },
      update: { isEnabled: dto.isEnabled, changedBy: admin.id },
    });
  }

  async setCategory(publicId: string, dto: SetUserCategoryDto, adminPublicId: string) {
    const [user, admin] = await this.resolveUsers(publicId, adminPublicId);
    return this.prisma.userFeatureSetting.updateMany({
      where: { userId: user.id, categoryName: dto.categoryName },
      data: { categoryEnabled: dto.categoryEnabled, changedBy: admin.id },
    });
  }

  async resetFeature(publicId: string, feature: string) {
    await this.prisma.userFeatureSetting.deleteMany({
      where: { featureName: feature, user: { publicId } },
    });
  }

  async listForUser(publicId: string) {
    const [flags, rows] = await Promise.all([
      this.prisma.featureFlag.findMany(),
      this.prisma.userFeatureSetting.findMany({ where: { user: { publicId } } }),
    ]);
    return flags.map((f) => {
      const row = rows.find((r) => r.featureName === f.name);
      return {
        name: f.name,
        isEnabled: row ? row.categoryEnabled && row.isEnabled : f.isEnabled,
        source: row ? 'user' : 'global',
      };
    });
  }

  private async resolveUsers(publicId: string, adminPublicId: string) {
    const [user, admin] = await Promise.all([
      this.prisma.user.findUnique({ where: { publicId }, select: { id: true } }),
      this.prisma.user.findUnique({ where: { publicId: adminPublicId }, select: { id: true } }),
    ]);
    if (!user || !admin) throw new AppError(ErrorCode.NotFound, 'User not found');
    return [user, admin] as const;
  }
}