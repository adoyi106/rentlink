import { Injectable } from '@nestjs/common';
import { ListingType, Prisma } from '@prisma/client';
import { PrismaService } from 'src/modules/db/prisma.service';
import { AppError } from 'src/shared/errors/app-erro';
import { ErrorCode } from 'src/shared/errors/erros-codes';
import { omitKeys } from 'src/shared/utils/omit-keys';
import { CreateApplicationDto } from './dto/create-application.dto';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    tenantPublicId: string,
    unitPublicId: string,
    dto: CreateApplicationDto,
  ) {
    const tenant = await this.prisma.user.findUnique({
      where: { publicId: tenantPublicId },
    });
    if (!tenant) throw new AppError(ErrorCode.NotFound, 'Account not found');

    const unit = await this.prisma.unit.findUnique({
      where: { publicId: unitPublicId },
      include: { property: { select: { landlordId: true } } },
    });
    if (!unit || unit.status !== 'published') {
      throw new AppError(ErrorCode.NotFound, 'Unit not found');
    }
    if (unit.property.landlordId === tenant.id) {
      throw new AppError(
        ErrorCode.BadRequest,
        "You can't apply to your own unit",
      );
    }

    // One pending application per tenant per unit.
    const existing = await this.prisma.application.findFirst({
      where: { unitId: unit.id, tenantId: tenant.id, status: 'pending' },
    });
    if (existing) {
      throw new AppError(
        ErrorCode.Conflict,
        'You already have a pending application for this unit',
      );
    }

    if (unit.listingType === ListingType.short_term) {
      if (!dto.checkIn || !dto.checkOut) {
        throw new AppError(
          ErrorCode.BadRequest,
          'checkIn and checkOut are required for short_term units',
        );
      }
      const checkIn = new Date(dto.checkIn);
      const checkOut = new Date(dto.checkOut);
      if (checkOut <= checkIn) {
        throw new AppError(
          ErrorCode.BadRequest,
          'checkOut must be after checkIn',
        );
      }

      // Only approved applications block dates — a pending one doesn't reserve anything.
      const conflict = await this.prisma.application.findFirst({
        where: {
          unitId: unit.id,
          status: 'approved',
          checkIn: { lt: checkOut },
          checkOut: { gt: checkIn },
        },
      });
      if (conflict) {
        throw new AppError(
          ErrorCode.Conflict,
          'Those dates are no longer available',
        );
      }

      const application = await this.prisma.application.create({
        data: {
          unitId: unit.id,
          tenantId: tenant.id,
          checkIn,
          checkOut,
          message: dto.message,
        },
      });
      return omitKeys(application, ['id', 'unitId', 'tenantId', 'endedById']);
    }

    // long_term
    if (dto.checkIn || dto.checkOut) {
      throw new AppError(
        ErrorCode.BadRequest,
        'checkIn/checkOut only apply to short_term units',
      );
    }
    if (unit.isOccupied) {
      throw new AppError(ErrorCode.BadRequest, 'This unit is already occupied');
    }

    const application = await this.prisma.application.create({
      data: { unitId: unit.id, tenantId: tenant.id, message: dto.message },
    });
    return omitKeys(application, ['id', 'unitId', 'tenantId', 'endedById']);
  }

  async findMine(tenantPublicId: string) {
    const tenant = await this.prisma.user.findUnique({
      where: { publicId: tenantPublicId },
    });
    if (!tenant) throw new AppError(ErrorCode.NotFound, 'Account not found');

    const applications = await this.prisma.application.findMany({
      where: { tenantId: tenant.id },
      include: {
        unit: {
          select: {
            publicId: true,
            label: true,
            listingType: true,
            property: { select: { name: true, address: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return applications.map((app) =>
      omitKeys(app, ['id', 'unitId', 'tenantId', 'endedById']),
    );
  }

  /** Resolves an application by publicId and confirms the unit's property belongs to this landlord. Internal use only. */
  private async getOwnedApplication(
    landlordPublicId: string,
    applicationPublicId: string,
  ) {
    const application = await this.prisma.application.findUnique({
      where: { publicId: applicationPublicId },
      include: {
        unit: {
          include: {
            property: { include: { landlord: { select: { publicId: true } } } },
          },
        },
      },
    });
    if (
      !application ||
      application.unit.property.landlord.publicId !== landlordPublicId
    ) {
      throw new AppError(ErrorCode.NotFound, 'Application not found');
    }
    return application;
  }

  /** Row-locks the unit for the rest of the transaction so concurrent approvals/endings for it run one at a time. */
  private async lockUnit(tx: Prisma.TransactionClient, unitId: string) {
    await tx.$queryRaw`SELECT id FROM "Unit" WHERE id = ${unitId} FOR UPDATE`;
  }

  /** Moves a pending application to a decided status; fails if someone else decided it first. */
  private async decidePending(
    tx: Prisma.TransactionClient,
    applicationId: string,
    status: 'approved' | 'rejected',
  ) {
    const { count } = await tx.application.updateMany({
      where: { id: applicationId, status: 'pending' },
      data: { status, decidedAt: new Date() },
    });
    if (count !== 1) {
      throw new AppError(ErrorCode.Conflict, 'Application was already decided');
    }
  }

  async findForUnit(landlordPublicId: string, unitPublicId: string) {
    const unit = await this.prisma.unit.findUnique({
      where: { publicId: unitPublicId },
      include: {
        property: { include: { landlord: { select: { publicId: true } } } },
      },
    });
    if (!unit || unit.property.landlord.publicId !== landlordPublicId) {
      throw new AppError(ErrorCode.NotFound, 'Unit not found');
    }

    const applications = await this.prisma.application.findMany({
      where: { unitId: unit.id },
      include: {
        tenant: {
          select: {
            publicId: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            tenantRatingAvg: true,
            tenantRatingCount: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return applications.map((app) =>
      omitKeys(app, ['id', 'unitId', 'tenantId', 'endedById']),
    );
  }

  async approve(landlordPublicId: string, applicationPublicId: string) {
    const application = await this.getOwnedApplication(
      landlordPublicId,
      applicationPublicId,
    );
    if (application.status !== 'pending') {
      throw new AppError(
        ErrorCode.BadRequest,
        `Application is already ${application.status}`,
      );
    }

    const unit = application.unit;

    await this.prisma.$transaction(async (tx) => {
      await this.lockUnit(tx, unit.id);

      if (unit.listingType === ListingType.long_term) {
        // Re-read under the lock — the value loaded by getOwnedApplication may be stale.
        const fresh = await tx.unit.findUniqueOrThrow({
          where: { id: unit.id },
          select: { isOccupied: true },
        });
        if (fresh.isOccupied) {
          throw new AppError(
            ErrorCode.BadRequest,
            'This unit is already occupied',
          );
        }

        await this.decidePending(tx, application.id, 'approved');
        await tx.unit.update({
          where: { id: unit.id },
          data: { isOccupied: true },
        });
        // Every other pending application for this unit is now moot — one long-term tenant at a time.
        await tx.application.updateMany({
          where: { unitId: unit.id, status: 'pending' },
          data: { status: 'rejected', decidedAt: new Date() },
        });
        return;
      }

      // short_term — re-check for overlap now that the unit row is locked, in case another
      // application got approved for overlapping dates since this one was submitted.
      const overlap = {
        checkIn: { lt: application.checkOut! },
        checkOut: { gt: application.checkIn! },
      };
      const conflict = await tx.application.findFirst({
        where: {
          unitId: unit.id,
          status: 'approved',
          id: { not: application.id },
          ...overlap,
        },
      });
      if (conflict) {
        throw new AppError(
          ErrorCode.Conflict,
          'Those dates were just taken by another approved application',
        );
      }

      await this.decidePending(tx, application.id, 'approved');
      // Auto-reject every other pending application whose dates now overlap this approved one.
      await tx.application.updateMany({
        where: { unitId: unit.id, status: 'pending', ...overlap },
        data: { status: 'rejected', decidedAt: new Date() },
      });
    });

    return { message: 'Application approved' };
  }

  async reject(landlordPublicId: string, applicationPublicId: string) {
    const application = await this.getOwnedApplication(
      landlordPublicId,
      applicationPublicId,
    );
    if (application.status !== 'pending') {
      throw new AppError(
        ErrorCode.BadRequest,
        `Application is already ${application.status}`,
      );
    }

    await this.prisma.$transaction((tx) =>
      this.decidePending(tx, application.id, 'rejected'),
    );
    return { message: 'Application rejected' };
  }

  /** Loads an application and confirms the caller is its tenant or its unit's landlord (per `by`). 404 otherwise. */
  async getApplicationForParty(
    userPublicId: string,
    applicationPublicId: string,
    by: 'tenant' | 'landlord',
  ) {
    const application = await this.prisma.application.findUnique({
      where: { publicId: applicationPublicId },
      include: {
        tenant: { select: { publicId: true } },
        unit: {
          include: {
            property: {
              include: { landlord: { select: { id: true, publicId: true } } },
            },
          },
        },
      },
    });
    const party =
      by === 'tenant'
        ? application?.tenant
        : application?.unit.property.landlord;
    // 404 if the caller isn't that party, same as getOwnedApplication — don't leak that the application exists.
    if (!application || party!.publicId !== userPublicId) {
      throw new AppError(ErrorCode.NotFound, 'Application not found');
    }
    return application;
  }

  /** Ends an active long-term tenancy. Either the tenant or the unit's landlord can call it. */
  async endTenancy(
    userPublicId: string,
    applicationPublicId: string,
    by: 'tenant' | 'landlord',
  ) {
    const application = await this.getApplicationForParty(
      userPublicId,
      applicationPublicId,
      by,
    );
    if (application.unit.listingType !== ListingType.long_term) {
      throw new AppError(
        ErrorCode.BadRequest,
        'Only long_term tenancies can be ended',
      );
    }

    const endedById =
      by === 'tenant'
        ? application.tenantId
        : application.unit.property.landlord.id;

    await this.prisma.$transaction(async (tx) => {
      await this.lockUnit(tx, application.unitId);

      const { count } = await tx.application.updateMany({
        where: { id: application.id, status: 'approved' },
        data: { status: 'ended', endedAt: new Date(), endedById },
      });
      if (count !== 1) {
        throw new AppError(ErrorCode.BadRequest, 'This tenancy is not active');
      }
      await tx.unit.update({
        where: { id: application.unitId },
        data: { isOccupied: false },
      });
    });

    return { message: 'Tenancy ended' };
  }
}
