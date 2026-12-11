import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/modules/db/prisma.service";
import { StorageService } from "src/modules/storage/storage.service";
import { GeocodingProviderFactory } from "src/modules/geocoding/geocoding-provider.factory";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import { omitKeys } from "src/shared/utils/omit-keys";
import { CreatePropertyDto } from "./dto/create-property.dto";
import { UpdatePropertyDto } from "./dto/update-property.dto";

@Injectable()
export class PropertiesService {
    private readonly logger = new Logger(PropertiesService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly storageService: StorageService,
        private readonly geocodingFactory: GeocodingProviderFactory,
    ) {}

   
    async getOwnedProperty(landlordPublicId: string, propertyPublicId: string) {
        const property = await this.prisma.property.findUnique({
            where: { publicId: propertyPublicId },
            include: { landlord: { select: { publicId: true } } },
        });
        if (!property || property.landlord.publicId !== landlordPublicId) {
            throw new AppError(ErrorCode.NotFound, 'Property not found');
        }
        return property;
    }

    /** Best-effort geocode of a free-text address; swallows failures (soft miss or hard API error) and returns {} instead. */
    private async maybeGeocode(address: string | undefined): Promise<{ latitude?: number; longitude?: number }> {
        if (!address) return {};

        try {
            const strategy = await this.geocodingFactory.getStrategy();
            const result = await strategy.geocode(address);
            if (result) {
                return { latitude: result.latitude, longitude: result.longitude };
            }
        } catch (error) {
            this.logger.warn(`Geocoding failed for address "${address}": ${error instanceof Error ? error.message : error}`);
        }
        return {};
    }

    
    async previewGeocode(address: string) {
        const strategy = await this.geocodingFactory.getStrategy();
        return strategy.geocode(address);
    }

    async create(landlordPublicId: string, dto: CreatePropertyDto) {
        const landlord = await this.prisma.user.findUnique({ where: { publicId: landlordPublicId } });
        if (!landlord) {
            throw new AppError(ErrorCode.NotFound, 'Account not found');
        }

        const coords = await this.maybeGeocode(dto.address);

        const property = await this.prisma.property.create({
            data: { landlordId: landlord.id, name: dto.name, address: dto.address, ...coords },
        });
        return omitKeys(property, ['id']);
    }

    async update(landlordPublicId: string, propertyPublicId: string, dto: UpdatePropertyDto) {
        // A pin needs both halves — reject before touching the DB so we never store half a coordinate.
        if ((dto.latitude === undefined) !== (dto.longitude === undefined)) {
            throw new AppError(ErrorCode.BadRequest, 'latitude and longitude must be provided together');
        }

        const property = await this.getOwnedProperty(landlordPublicId, propertyPublicId);

        const data: Prisma.PropertyUpdateInput = { ...dto };

        // Only auto-geocode when an address is being set and the caller didn't already supply
        // explicit coordinates (e.g. via the device-location button) — never clobber a
        // coordinate the landlord/agent deliberately placed.
        if (dto.address && dto.latitude === undefined && dto.longitude === undefined) {
            const coords = await this.maybeGeocode(dto.address);
            if (coords.latitude !== undefined) {
                data.latitude = coords.latitude;
                data.longitude = coords.longitude;
            }
        }

        const updated = await this.prisma.property.update({ where: { id: property.id }, data });
        return omitKeys(updated, ['id']);
    }

    /**
     * Trims a property + its units/media down to {...property, unitCount, occupiedCount,
     * vacantCount, coverImageUrl} for list/summary views.
     *
     * occupiedCount/vacantCount: there's no Tenancy model yet (deferred to a later phase), so
     * there's no real occupancy data to query — but with zero tenancies in existence,
     * occupiedCount: 0 and vacantCount: unitCount is the factually correct answer today, not a
     * placeholder. It's the degenerate case of the real formula (occupiedCount = units with an
     * active tenancy, vacantCount = unitCount - occupiedCount) that applies once Tenancy exists —
     * only this computation needs to change then, not the response shape itself.
     */
    private async toSummary<T extends { media: { storageKey: string }[] }>(
        property: Record<string, unknown> & { units: T[]; _count: { units: number } },
    ) {
        const { units, _count, id, ...rest } = property;
        const coverImage = units.find((unit) => unit.media.length > 0)?.media[0];
        const unitCount = _count.units;
        return {
            ...rest,
            unitCount,
            occupiedCount: 0,
            vacantCount: unitCount,
            coverImageUrl: coverImage ? await this.storageService.getSignedUrl(coverImage.storageKey) : null,
        };
    }

    async findMine(landlordPublicId: string) {
        const landlord = await this.prisma.user.findUnique({ where: { publicId: landlordPublicId } });
        if (!landlord) {
            throw new AppError(ErrorCode.NotFound, 'Account not found');
        }

        const properties = await this.prisma.property.findMany({
            where: { landlordId: landlord.id },
            include: {
                _count: { select: { units: true } },
                units: {
                    orderBy: { createdAt: 'asc' },
                    include: { media: { where: { type: 'image' }, orderBy: { order: 'asc' }, take: 1 } },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return Promise.all(properties.map((property) => this.toSummary(property)));
    }

    async findOne(landlordPublicId: string, propertyPublicId: string) {
        const owned = await this.getOwnedProperty(landlordPublicId, propertyPublicId);

        const property = await this.prisma.property.findUniqueOrThrow({
            where: { id: owned.id },
            include: {
                _count: { select: { units: true } },
                units: {
                    orderBy: { createdAt: 'asc' },
                    include: { media: { where: { type: 'image' }, orderBy: { order: 'asc' }, take: 1 } },
                },
            },
        });

        return this.toSummary(property);
    }

    async publish(landlordPublicId: string, propertyPublicId: string) {
        const property = await this.getOwnedProperty(landlordPublicId, propertyPublicId);

        const problems: string[] = [];
        if (!property.address) problems.push('address is required');

        const publishedUnitCount = await this.prisma.unit.count({
            where: { propertyId: property.id, status: 'published' },
        });
        if (publishedUnitCount < 1) problems.push('at least one published unit is required');

        if (problems.length) {
            throw new AppError(ErrorCode.BadRequest, problems.join('; '));
        }

        const updated = await this.prisma.property.update({
            where: { id: property.id },
            data: { status: 'published', publishedAt: new Date() },
        });
        return omitKeys(updated, ['id']);
    }
}
