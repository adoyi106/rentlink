

export interface GeocodingResult {
    latitude: number;
    longitude: number;
}

export interface GeocodingStrategy {
    geocode(address: string): Promise<GeocodingResult | null>;
}