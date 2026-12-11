import { Injectable } from "@nestjs/common";
import configuration from "src/libs/configuration";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import { GeocodingResult, GeocodingStrategy } from "./geocoding-strategy.interface";

interface NominatimResult {
  lat: string;
  lon: string;
}

@Injectable()
export class NominatimGeocodingStrategy implements GeocodingStrategy {
  async geocode(address: string): Promise<GeocodingResult | null> {
    const { baseUrl, userAgent } = configuration().geocoding.nominatim;
    const url = `${baseUrl}/search?q=${encodeURIComponent(address)}&format=jsonv2&limit=1`;

    // Nominatim's usage policy requires a custom User-Agent identifying the app —
    // a default http-library user agent can get the IP permanently blocked.
    const response = await fetch(url, { headers: { 'User-Agent': userAgent } });
    if (!response.ok) {
      throw new AppError(ErrorCode.DependencyFailure, 'Nominatim geocoding request failed');
    }

    const results = (await response.json()) as NominatimResult[];
    if (!results.length) {
      return null;
    }

    return { latitude: parseFloat(results[0].lat), longitude: parseFloat(results[0].lon) };
  }
}
