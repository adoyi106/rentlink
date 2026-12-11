import { Injectable } from '@nestjs/common';
import { ListingType, Prisma, Review, ReviewerRole } from '@prisma/client';
import { PrismaService } from 'src/modules/db/prisma.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { omitKeys } from 'src/shared/utils/omit-keys';
import { ApplicationsService } from './applications.service';
import {
  CreateReviewDto,
  ListReviewsQueryDto,
  UpdateReviewDto,
} from './dto/review.dto';

const EDIT_WINDOW_MS = 2 * 60 * 60 * 1000;
// Bayesian prior weight: roughly how many reviews a unit needs before its own average outweighs the platform average.
const PRIOR_WEIGHT = 5;

const round1 = (n: number) => Math.round(n * 10) / 10;

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly applicationsService: ApplicationsService,
  ) {}

  async create(
    userPublicId: string,
    applicationPublicId: string,
    by: ReviewerRole,
    dto: CreateReviewDto,
  ) {
    const application = await this.applicationsService.getApplicationForParty(
      userPublicId,
      applicationPublicId,
      by,
    );
    if (!this.isStayOver(application)) {
      throw new AppError(
        ErrorCode.BadRequest,
        'You can review this stay once it is over',
      );
    }

    const tenantId = application.tenantId;
    const landlordId = application.unit.property.landlord.id;
    const [reviewerId, revieweeId] =
      by === 'tenant' ? [tenantId, landlordId] : [landlordId, tenantId];

    try {
      const review = await this.prisma.$transaction(async (tx) => {
        const created = await tx.review.create({
          data: {
            applicationId: application.id,
            unitId: application.unitId,
            reviewerId,
            revieweeId,
            reviewerRole: by,
            rating: dto.rating,
            comment: dto.comment,
          },
        });
        await this.refreshAggregates(tx, created);
        return created;
      });
      return this.toResponse(review);
    } catch (e) {
      // The (applicationId, reviewerRole) unique constraint is what enforces one review per party per stay.
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new AppError(
          ErrorCode.Conflict,
          'You have already reviewed this stay',
        );
      }
      throw e;
    }
  }

  async update(
    userPublicId: string,
    applicationPublicId: string,
    by: ReviewerRole,
    dto: UpdateReviewDto,
  ) {
    const application = await this.applicationsService.getApplicationForParty(
      userPublicId,
      applicationPublicId,
      by,
    );
    const review = await this.prisma.review.findUnique({
      where: {
        applicationId_reviewerRole: {
          applicationId: application.id,
          reviewerRole: by,
        },
      },
    });
    if (!review) throw new AppError(ErrorCode.NotFound, 'Review not found');

    const cutoff = new Date(Date.now() - EDIT_WINDOW_MS);
    const updated = await this.prisma.$transaction(async (tx) => {
      // The window check is part of the write itself, so it can't go stale between check and update.
      const { count } = await tx.review.updateMany({
        where: { id: review.id, createdAt: { gt: cutoff } },
        data: { rating: dto.rating, comment: dto.comment },
      });
      if (count !== 1) {
        throw new AppError(
          ErrorCode.BadRequest,
          'Reviews can only be edited within 2 hours of posting',
        );
      }
      await this.refreshAggregates(tx, review);
      return tx.review.findUniqueOrThrow({ where: { id: review.id } });
    });
    return this.toResponse(updated);
  }

  /** Public: tenant-written reviews of a published unit. */
  async findForUnit(unitPublicId: string, query: ListReviewsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const unit = await this.prisma.unit.findUnique({
      where: { publicId: unitPublicId },
      select: { id: true, status: true, ratingAvg: true, ratingCount: true },
    });
    if (!unit || unit.status !== 'published') {
      throw new AppError(ErrorCode.NotFound, 'Unit not found');
    }

    const reviews = await this.prisma.review.findMany({
      where: { unitId: unit.id, reviewerRole: 'tenant' },
      // First name only — reviews are public.
      include: { reviewer: { select: { firstName: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      averageRating: unit.ratingAvg,
      reviewCount: unit.ratingCount,
      results: reviews.map((r) => this.toResponse(r)),
      page,
      limit,
      totalPages: Math.ceil(unit.ratingCount / limit),
    };
  }

  /** Landlord-only: what other landlords said about a tenant. */
  async findForTenant(tenantPublicId: string, query: ListReviewsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const tenant = await this.prisma.user.findUnique({
      where: { publicId: tenantPublicId },
      select: { id: true, tenantRatingAvg: true, tenantRatingCount: true },
    });
    if (!tenant) throw new AppError(ErrorCode.NotFound, 'Tenant not found');

    const reviews = await this.prisma.review.findMany({
      where: { revieweeId: tenant.id, reviewerRole: 'landlord' },
      include: { reviewer: { select: { firstName: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      averageRating: tenant.tenantRatingAvg,
      reviewCount: tenant.tenantRatingCount,
      results: reviews.map((r) => this.toResponse(r)),
      page,
      limit,
      totalPages: Math.ceil(tenant.tenantRatingCount / limit),
    };
  }

  private isStayOver(application: {
    status: string;
    checkOut: Date | null;
    unit: { listingType: ListingType };
  }) {
    if (application.unit.listingType === ListingType.long_term) {
      return application.status === 'ended';
    }
    return (
      application.status === 'approved' &&
      application.checkOut !== null &&
      application.checkOut <= new Date()
    );
  }

  /**
   * Recomputes the stored rating aggregates from the Review table (never incremented, so they can't drift).
   * The row lock is taken after this transaction's write, so a concurrent writer waits and then sees both rows.
   */
  private async refreshAggregates(
    tx: Prisma.TransactionClient,
    review: Pick<Review, 'unitId' | 'revieweeId' | 'reviewerRole'>,
  ) {
    if (review.reviewerRole === 'tenant') {
      await tx.$queryRaw`SELECT id FROM "Unit" WHERE id = ${review.unitId} FOR UPDATE`;

      const unitStats = await tx.review.aggregate({
        where: { unitId: review.unitId, reviewerRole: 'tenant' },
        _avg: { rating: true },
        _count: true,
      });
      const platform = await tx.review.aggregate({
        where: { reviewerRole: 'tenant' },
        _avg: { rating: true },
      });

      const n = unitStats._count;
      const avg = unitStats._avg.rating ?? 0;
      const m = platform._avg.rating ?? avg;

      await tx.unit.update({
        where: { id: review.unitId },
        data: {
          ratingCount: n,
          ratingAvg: n ? round1(avg) : null,
          ratingScore: n
            ? (PRIOR_WEIGHT * m + n * avg) / (PRIOR_WEIGHT + n)
            : null,
        },
      });
      return;
    }

    // landlord → tenant
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${review.revieweeId} FOR UPDATE`;

    const tenantStats = await tx.review.aggregate({
      where: { revieweeId: review.revieweeId, reviewerRole: 'landlord' },
      _avg: { rating: true },
      _count: true,
    });

    await tx.user.update({
      where: { id: review.revieweeId },
      data: {
        tenantRatingCount: tenantStats._count,
        tenantRatingAvg: tenantStats._count
          ? round1(tenantStats._avg.rating ?? 0)
          : null,
      },
    });
  }

  private toResponse<T extends Review>(review: T) {
    return omitKeys(review, [
      'id',
      'applicationId',
      'unitId',
      'reviewerId',
      'revieweeId',
    ]);
  }
}
