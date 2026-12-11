import { Global, Module } from "@nestjs/common";
import { GeocodingProviderFactory } from "./geocoding-provider.factory";
import { GoogleGeocodingStrategy } from "./strategies/google.strategy";
import { MapboxGeocodingStrategy } from "./strategies/mapbox.strategy";
import { NominatimGeocodingStrategy } from "./strategies/nominatim.strategy";

@Global()
@Module({
    providers: [GeocodingProviderFactory, GoogleGeocodingStrategy, MapboxGeocodingStrategy, NominatimGeocodingStrategy],
    exports: [GeocodingProviderFactory],
})
export class GeocodingModule {}
