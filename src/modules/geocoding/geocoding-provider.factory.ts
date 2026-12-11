import { Injectable } from "@nestjs/common";
import { PrismaService } from "../db/prisma.service";
import { GeocodingStrategy } from "./strategies/geocoding-strategy.interface";
import { GoogleGeocodingStrategy } from "./strategies/google.strategy";
import { MapboxGeocodingStrategy } from "./strategies/mapbox.strategy";
import { NominatimGeocodingStrategy } from "./strategies/nominatim.strategy";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";

@Injectable()
export class GeocodingProviderFactory {
    constructor (
        private readonly prisma: PrismaService,
        private readonly google: GoogleGeocodingStrategy,
        private readonly mapbox: MapboxGeocodingStrategy,
        private readonly nominatim: NominatimGeocodingStrategy,
    ) {}

    async getStrategy(): Promise<GeocodingStrategy> {
        const active = await this.prisma.geocodingProvider.findFirst({where: {isActive: true}});
        if (!active) throw new AppError(ErrorCode.NotFound, 'No active geocoding provider configured');

        switch (active.name){
            case 'google':
                return this.google;
            case 'mapbox':
                return this.mapbox;
            case 'nominatim':
                return this.nominatim;
            default:
                throw new AppError(ErrorCode.NotFound, `Unsupported geocoding provider "${active.name}"`);
        }
    }
}
