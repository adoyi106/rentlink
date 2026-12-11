import { Injectable } from "@nestjs/common";
import configuration from "src/libs/configuration";
import { AppError } from "src/shared/errors/app-erro";
import { ErrorCode } from "src/shared/errors/erros-codes";
import { GeocodingResult, GeocodingStrategy } from "./geocoding-strategy.interface";

interface GoogleGeocodeResponse {
  status: string;
  results: { geometry: { location: { lat: number; lng: number } } }[];
}

@Injectable()
export class GoogleGeocodingStrategy implements GeocodingStrategy {
  async geocode(address: string): Promise<GeocodingResult | null> {
    const { apiKey } = configuration().geocoding.google;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new AppError(ErrorCode.DependencyFailure, 'Google geocoding request failed');
    }

    const body = (await response.json()) as GoogleGeocodeResponse;
    if (body.status !== 'OK' || !body.results?.length) {
      return null;
    }

    const { lat, lng } = body.results[0].geometry.location;
    return { latitude: lat, longitude: lng };
  }
}
