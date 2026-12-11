import { Injectable } from "@nestjs/common";
import { Prisma, ListingType, ListingFee, ListingMedia, Unit } from "@prisma/client";
import { PrismaService } from "src/modules/db/prisma.service";
import { StorageService } from "src/modules/storage/storage.service";
import { ImageUploadService } from "src/modules/storage/image-upload.service";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import { omitKeys } from "src/shared/utils/omit-keys";
import { PropertiesService } from "./properties.service";
import { CreateUnitDto } from "./dto/create-unit.dto";
import { UpdateUnitDto } from "./dto/update-unit.dto";
import { CreateFeeDto } from "./dto/create-fee.dto";
import { SearchUnitsDto } from "./dto/search-units.dto";

// The schema has no currency column; every listing is priced in naira today.
const LISTING_CURRENCY = 'NGN';

@Injectable()
export class UnitsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly storageService: StorageService,
        private readonly imageUploadService: ImageUploadService,
        private readonly propertiesService: PropertiesService,
    ) {}

    /** Resolves a unit by publicId and confirms its parent property belongs to this landlord (identified by publicId). Internal use only — never returned directly to a client. */
    async getOwnedUnit(landlordPublicId: string, unitPublicId: string) {
        const unit = await this.prisma.unit.findUnique({
            where: { publicId: unitPublicId },
            include: { property: { include: { landlord: { select: { publicId: true } } } } },
        });
        if (!unit || unit.property.landlord.publicId !== landlordPublicId) {
            throw new AppError(ErrorCode.NotFound, 'Unit not found');
        }
        return unit;
    }

    /** Full unit detail for a property, including fees and signed media URLs — the drill-down counterpart to PropertiesService's trimmed list/summary view. */
    async findByProperty(landlordPublicId: string, propertyPublicId: string) {
        const property = await this.propertiesService.getOwnedProperty(landlordPublicId, propertyPublicId);

        const units = await this.prisma.unit.findMany({
            where: { propertyId: property.id },
            include: { fees: true, media: { orderBy: { order: 'asc' } } },
            orderBy: { createdAt: 'asc' },
        });

        return Promise.all(
            units.map(async (unit) => ({
                ...omitKeys(unit, ['id', 'propertyId']),
                ...(await this.mapFeesAndMedia(unit)),
            })),
        );
    }

    /** Public listing detail page — everything about one published unit, its costs, its property (with exact location) and a safe landlord profile. */
    async findPublicListing(unitPublicId: string) {
        const unit = await this.prisma.unit.findUnique({
            where: { publicId: unitPublicId },
            include: {
                fees: true,
                media: { orderBy: { order: 'asc' } },
                property: {
                    select: {
                        publicId: true,
                        name: true,
                        address: true,
                        latitude: true,
                        longitude: true,
                        publishedAt: true,
                        // Public profile only — never email, phone or last name.
                        landlord: {
                            select: { publicId: true, firstName: true, avatarUrl: true, isKycVerified: true, createdAt: true },
                        },
                        units: {
                            where: { status: 'published', publicId: { not: unitPublicId } },
                            orderBy: { createdAt: 'asc' },
                            select: {
                                publicId: true,
                                label: true,
                                listingType: true,
                                bedrooms: true,
                                bathrooms: true,
                                annualRent: true,
                                nightlyRate: true,
                                isOccupied: true,
                            },
                        },
                    },
                },
            },
        });
        if (!unit || unit.status !== 'published') {
            throw new AppError(ErrorCode.NotFound, 'Listing not found');
        }

        const { property, ...unitFields } = unit;
        const { landlord, units: otherUnits, ...propertyFields } = property;

        return {
            ...omitKeys(unitFields, ['id', 'propertyId', 'ratingScore']),
            ...(await this.mapFeesAndMedia(unit)),
            costSummary: this.buildCostSummary(unit, unit.fees),
            property: { ...propertyFields, otherUnits },
            landlord: {
                publicId: landlord.publicId,
                firstName: landlord.firstName,
                avatarUrl: landlord.avatarUrl,
                isKycVerified: landlord.isKycVerified,
                memberSince: landlord.createdAt,
            },
        };
    }

    /** Strips internal ids from fees/media and signs media URLs — shared by the landlord and public views. */
    private async mapFeesAndMedia(unit: { fees: ListingFee[]; media: ListingMedia[] }) {
        const media = await Promise.all(
            unit.media.map(async (item) => ({
                ...omitKeys(item, ['id', 'unitId']),
                url: await this.storageService.getSignedUrl(item.storageKey),
            })),
        );
        return {
            fees: unit.fees.map((fee) => omitKeys(fee, ['id', 'unitId'])),
            media,
        };
    }

    /** Itemised totals using Decimal arithmetic (never floats). Totals are null when the rent itself isn't set. */
    private buildCostSummary(
        unit: Pick<Unit, 'listingType' | 'annualRent' | 'nightlyRate' | 'minimumStayNights'>,
        fees: Pick<ListingFee, 'amount' | 'frequency'>[],
    ) {
        const sum = (frequency: ListingFee['frequency']) =>
            fees
                .filter((fee) => fee.frequency === frequency)
                .reduce((total, fee) => total.plus(fee.amount), new Prisma.Decimal(0));
        const oneTimeFees = sum('one_time');

        if (unit.listingType === ListingType.long_term) {
            const yearlyFees = sum('yearly');
            const rent = unit.annualRent;
            return {
                currency: LISTING_CURRENCY,
                rent: { amount: rent, period: 'yearly' as const },
                oneTimeFees,
                yearlyFees,
                moveInTotal: rent ? rent.plus(oneTimeFees).plus(yearlyFees) : null,
                renewalTotal: rent ? rent.plus(yearlyFees) : null,
            };
        }

        const nights = unit.minimumStayNights ?? 1;
        const rate = unit.nightlyRate;
        return {
            currency: LISTING_CURRENCY,
            rent: { amount: rate, period: 'nightly' as const },
            minimumStayNights: nights,
            oneTimeFees,
            minimumStayTotal: rate ? rate.times(nights).plus(oneTimeFees) : null,
        };
    }

    /** Public search — only ever returns published units. */
    async search(dto: SearchUnitsDto) {
        const page = dto.page ?? 1;
        const limit = dto.limit ?? 20;

        const where: Prisma.UnitWhereInput = {
            status: 'published',
            listingType: dto.listingType,
        };

        if (dto.bedrooms) where.bedrooms = dto.bedrooms;
        if (dto.propertyType) where.propertyType = dto.propertyType;
        if (dto.buildingType) where.buildingType = dto.buildingType;
        if (dto.guests) where.maxGuests = { gte: dto.guests };
        if (dto.amenities?.length) where.amenities = { hasEvery: dto.amenities };

        if (dto.minPrice !== undefined || dto.maxPrice !== undefined) {
            const priceFilter: Prisma.DecimalFilter = {};
            if (dto.minPrice !== undefined) priceFilter.gte = dto.minPrice;
            if (dto.maxPrice !== undefined) priceFilter.lte = dto.maxPrice;
            if (dto.listingType === ListingType.long_term) where.annualRent = priceFilter;
            else where.nightlyRate = priceFilter;
        }

        if (dto.location) {
            where.property = { address: { contains: dto.location, mode: 'insensitive' } };
        }

        const [total, units] = await Promise.all([
            this.prisma.unit.count({ where }),
            this.prisma.unit.findMany({
                where,
                include: {
                    property: { select: { name: true, address: true, latitude: true, longitude: true } },
                    media: { where: { type: 'image' }, orderBy: { order: 'asc' }, take: 1 },
                },
                skip: (page - 1) * limit,
                take: limit,
                // nulls last: Postgres sorts NULL first under DESC, which would put unrated units on top.
                orderBy:
                    dto.sort === 'top_rated'
                        ? [{ ratingScore: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }]
                        : { createdAt: 'desc' },
            }),
        ]);

        const results = await Promise.all(
            units.map(async ({ media, ...unit }) => ({
                // ratingScore is the internal ranking value; clients get ratingAvg/ratingCount.
                ...omitKeys(unit, ['id', 'propertyId', 'ratingScore']),
                coverImageUrl: media[0] ? await this.storageService.getSignedUrl(media[0].storageKey) : null,
            })),
        );

        return { results, page, limit, total, totalPages: Math.ceil(total / limit) };
    }

    async create(landlordPublicId: string, propertyPublicId: string, dto: CreateUnitDto) {
        const property = await this.propertiesService.getOwnedProperty(landlordPublicId, propertyPublicId);

        try {
            const unit = await this.prisma.unit.create({
                data: { propertyId: property.id, label: dto.label, listingType: dto.listingType },
            });
            return omitKeys(unit, ['id', 'propertyId']);
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw new AppError(ErrorCode.Conflict, `A unit labeled "${dto.label}" already exists in this property`);
            }
            throw error;
        }
    }

    async update(landlordPublicId: string, unitPublicId: string, dto: UpdateUnitDto) {
        const unit = await this.getOwnedUnit(landlordPublicId, unitPublicId);

        if (dto.nightlyRate !== undefined && unit.listingType !== ListingType.short_term) {
            throw new AppError(ErrorCode.BadRequest, 'nightlyRate only applies to short_term units');
        }
        if (dto.minimumStayNights !== undefined && unit.listingType !== ListingType.short_term) {
            throw new AppError(ErrorCode.BadRequest, 'minimumStayNights only applies to short_term units');
        }
        if (dto.annualRent !== undefined && unit.listingType !== ListingType.long_term) {
            throw new AppError(ErrorCode.BadRequest, 'annualRent only applies to long_term units');
        }

        const updated = await this.prisma.unit.update({ where: { id: unit.id }, data: { ...dto } });
        return omitKeys(updated, ['id', 'propertyId']);
    }

    async addFee(landlordPublicId: string, unitPublicId: string, dto: CreateFeeDto) {
        const unit = await this.getOwnedUnit(landlordPublicId, unitPublicId);
        const fee = await this.prisma.listingFee.create({ data: { unitId: unit.id, ...dto } });
        return omitKeys(fee, ['id', 'unitId']);
    }

    async removeFee(landlordPublicId: string, unitPublicId: string, feePublicId: string) {
        const unit = await this.getOwnedUnit(landlordPublicId, unitPublicId);
        await this.prisma.listingFee.deleteMany({ where: { publicId: feePublicId, unitId: unit.id } });
        return { message: 'Fee removed' };
    }

    async uploadMedia(landlordPublicId: string, unitPublicId: string, type: 'image' | 'video', file: Express.Multer.File) {
        const unit = await this.getOwnedUnit(landlordPublicId, unitPublicId);

        const existingCount = await this.prisma.listingMedia.count({ where: { unitId: unit.id, type } });
        const limit = type === 'image' ? 3 : 1;
        if (existingCount >= limit) {
            throw new AppError(ErrorCode.BadRequest, type === 'image' ? 'Maximum of 3 images allowed' : 'Only 1 video allowed');
        }

        const uploadInput = {
            buffer: file.buffer,
            fileName: file.originalname,
            contentType: file.mimetype,
            folder: `units/${type === 'image' ? 'images' : 'videos'}`,
        };
        const uploaded = type === 'image'
            ? await this.imageUploadService.uploadImage(uploadInput)
            : await this.imageUploadService.uploadVideo(uploadInput);

        const media = await this.prisma.listingMedia.create({
            data: { unitId: unit.id, type, storageKey: uploaded.key, order: existingCount },
        });
        return omitKeys(media, ['id', 'unitId']);
    }

    async removeMedia(landlordPublicId: string, unitPublicId: string, mediaPublicId: string) {
        const unit = await this.getOwnedUnit(landlordPublicId, unitPublicId);
        const media = await this.prisma.listingMedia.findFirst({ where: { publicId: mediaPublicId, unitId: unit.id } });
        if (!media) {
            throw new AppError(ErrorCode.NotFound, 'Media not found');
        }

        await this.storageService.delete(media.storageKey);
        await this.prisma.listingMedia.delete({ where: { id: media.id } });
        return { message: 'Media removed' };
    }

    async publish(landlordPublicId: string, unitPublicId: string) {
        const unit = await this.getOwnedUnit(landlordPublicId, unitPublicId);

        const problems: string[] = [];
        if (!unit.propertyType) problems.push('propertyType is required');
        if (!unit.bedrooms) problems.push('bedrooms is required');

        if (unit.listingType === ListingType.short_term && !unit.nightlyRate) {
            problems.push('nightlyRate is required');
        }
        if (unit.listingType === ListingType.long_term && !unit.annualRent) {
            problems.push('annualRent is required');
        }

        const imageCount = await this.prisma.listingMedia.count({ where: { unitId: unit.id, type: 'image' } });
        if (imageCount < 1) problems.push('at least one photo is required');

        const landlord = await this.prisma.user.findUnique({ where: { id: unit.property.landlordId } });
        if (!landlord?.isKycVerified) {
            problems.push('your identity must be verified before publishing — complete KYC first');
        }

        if (problems.length) {
            throw new AppError(ErrorCode.BadRequest, problems.join('; '));
        }

        const updated = await this.prisma.unit.update({
            where: { id: unit.id },
            data: { status: 'published', publishedAt: new Date() },
        });
        return omitKeys(updated, ['id', 'propertyId']);
    }
}
