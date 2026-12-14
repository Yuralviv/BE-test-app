import { Geo } from '../data/mock-customers';

export function normalizeGeoPath(geo: unknown): Geo[] {
  if (Array.isArray(geo)) {
    return geo.filter(isGeoPoint);
  }

  if (isGeoPoint(geo)) {
    if (geo.lat === 0 && geo.lng === 0) {
      return [];
    }
    return [geo];
  }

  return [];
}

export function appendGeoPoint(path: unknown, point: Geo): Geo[] {
  const points = normalizeGeoPath(path);
  const last = points[points.length - 1];

  if (last && last.lat === point.lat && last.lng === point.lng) {
    return points;
  }

  return [...points, { lat: point.lat, lng: point.lng }];
}

function isGeoPoint(value: unknown): value is Geo {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const point = value as Geo;
  return typeof point.lat === 'number' && typeof point.lng === 'number';
}
