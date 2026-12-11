import { Injectable } from "@nestjs/common";
import configuration from "src/libs/configuration";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import { GeocodingResult, GeocodingStrategy } from "./geocoding-strategy.interface";

interface MapboxGeocodeResponse {
  features: { geometry: { coordinates: [number, number] } }[];
}

@Injectable()
export class MapboxGeocodingStrategy implements GeocodingStrategy {
  async geocode(address: string): Promise<GeocodingResult | null> {
    const { accessToken } = configuration().geocoding.mapbox;
    const url = `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(address)}&access_token=${accessToken}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new AppError(ErrorCode.DependencyFailure, 'Mapbox geocoding request failed');
    }

    const body = (await response.json()) as MapboxGeocodeResponse;
    const feature = body.features?.[0];
    if (!feature) {
      return null;
    }

    // Mapbox returns coordinates as [longitude, latitude] — reversed from the usual order.
    const [longitude, latitude] = feature.geometry.coordinates;
    return { latitude, longitude };
  }
}
