import { useCallback, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { OUTDOOR_TRAINING_FILTERS } from '../data/poi';
import type { OutdoorSpotFilter, TrainingSpot } from '../types/maps';
import {
  haversineDistanceMeters,
  notifyIfQuotaError,
  toLatLngLiteral,
} from '../utils/geo';

interface UseOutdoorTrainingSearchResult {
  spots: TrainingSpot[];
  isSearching: boolean;
  error: string | null;
  activeFilter: OutdoorSpotFilter;
  searchOriginLabel: string | null;
  searchNearbySpots: (
    center: google.maps.LatLngLiteral,
    filter?: OutdoorSpotFilter,
    originLabel?: string
  ) => Promise<TrainingSpot[]>;
  clearSpots: () => void;
}

/**
 * Searches real nearby running routes, parks, street-workout / outdoor gyms,
 * and athletic tracks around the user's location using Google Places API (New)
 * (`Place.searchByText` + `Place.searchNearby` fallback).
 *
 * Ref: https://developers.google.com/maps/documentation/javascript/place-search
 * Never runs automatically on mount — only on explicit user click to protect quota.
 */
export function useOutdoorTrainingSearch(): UseOutdoorTrainingSearchResult {
  const placesLib = useMapsLibrary('places');
  const [spots, setSpots] = useState<TrainingSpot[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<OutdoorSpotFilter>('all');
  const [searchOriginLabel, setSearchOriginLabel] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const searchNearbySpots = useCallback(
    async (
      center: google.maps.LatLngLiteral,
      filter: OutdoorSpotFilter = 'all',
      originLabel = 'Twojej lokalizacji'
    ): Promise<TrainingSpot[]> => {
      setActiveFilter(filter);
      setSearchOriginLabel(originLabel);

      if (!placesLib) {
        setError('Ładowanie usługi Google Places — spróbuj ponownie za chwilę.');
        return [];
      }

      const myReq = ++reqIdRef.current;
      setIsSearching(true);
      setError(null);

      const preset =
        OUTDOOR_TRAINING_FILTERS.find((f) => f.id === filter) ?? OUTDOOR_TRAINING_FILTERS[0];

      const mapPlaces = (places: google.maps.places.Place[]): TrainingSpot[] => {
        const mapped: TrainingSpot[] = [];
        const seen = new Set<string>();

        for (const p of places) {
          const loc = toLatLngLiteral(p.location);
          if (!loc) continue;
          const id = p.id || `${loc.lat.toFixed(5)},${loc.lng.toFixed(5)}`;
          if (seen.has(id)) continue;
          seen.add(id);

          const dist = Math.round(haversineDistanceMeters(center, loc));
          const displayName =
            typeof p.displayName === 'string' && p.displayName.trim()
              ? p.displayName.trim()
              : 'Miejsce treningowe';
          const primaryType =
            typeof p.primaryTypeDisplayName === 'string' && p.primaryTypeDisplayName.trim()
              ? p.primaryTypeDisplayName.trim()
              : filter === 'silownia'
                ? 'Siłownia plenerowa'
                : filter === 'stadion'
                  ? 'Obiekt sportowy'
                  : 'Park / trasa biegowa';

          mapped.push({
            id,
            placeId: p.id ?? undefined,
            name: displayName,
            address: p.formattedAddress || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`,
            categoryLabel: primaryType,
            location: loc,
            distanceMeters: dist,
            rating: typeof p.rating === 'number' ? p.rating : undefined,
          });
        }

        return mapped.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 8);
      };

      try {
        // Primary: Places API (New) Text Search biased to a 6 km circle around the user
        const { places } = await placesLib.Place.searchByText({
          textQuery: preset.query,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'primaryTypeDisplayName',
          ],
          locationBias: {
            center,
            radius: 6000,
          },
          language: 'pl',
          region: 'PL',
          maxResultCount: 8,
        });

        let results = mapPlaces(places ?? []);

        // Fallback: Places API (New) Nearby Search for parks / sports fields if text returned nothing
        if (results.length === 0 && typeof placesLib.Place.searchNearby === 'function') {
          const nearby = await placesLib.Place.searchNearby({
            fields: [
              'id',
              'displayName',
              'formattedAddress',
              'location',
              'rating',
              'primaryTypeDisplayName',
            ],
            locationRestriction: {
              center,
              radius: 7500,
            },
            includedPrimaryTypes: ['park', 'athletic_field', 'sports_complex', 'hiking_area'],
            language: 'pl',
            region: 'PL',
            maxResultCount: 8,
          });
          results = mapPlaces(nearby.places ?? []);
        }

        if (myReq !== reqIdRef.current) return [];

        setSpots(results);
        if (results.length === 0) {
          setError('Nie znaleziono miejsc treningowych w promieniu 7,5 km. Przesuń mapę lub zmień filtr.');
        }
        return results;
      } catch (err) {
        if (myReq !== reqIdRef.current) return [];
        notifyIfQuotaError(err);
        setError('Nie udało się wyszukać miejsc treningowych w Google Places.');
        return [];
      } finally {
        if (myReq === reqIdRef.current) {
          setIsSearching(false);
        }
      }
    },
    [placesLib]
  );

  const clearSpots = useCallback(() => {
    reqIdRef.current += 1;
    setSpots([]);
    setError(null);
    setSearchOriginLabel(null);
  }, []);

  return {
    spots,
    isSearching,
    error,
    activeFilter,
    searchOriginLabel,
    searchNearbySpots,
    clearSpots,
  };
}
