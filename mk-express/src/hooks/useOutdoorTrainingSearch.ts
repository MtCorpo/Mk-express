import { useCallback, useRef, useState } from 'react';
import { TRAINING_SPOTS } from '../data/poi';
import type { LatLng } from '../types/geo';
import type { OutdoorSpotFilter, TrainingSpot } from '../types/maps';
import { haversineDistanceMeters } from '../utils/geo';

interface UseOutdoorTrainingSearchResult {
  spots: TrainingSpot[];
  isSearching: boolean;
  error: string | null;
  activeFilter: OutdoorSpotFilter;
  searchOriginLabel: string | null;
  searchNearbySpots: (
    center: LatLng,
    filter?: OutdoorSpotFilter,
    originLabel?: string
  ) => Promise<TrainingSpot[]>;
  clearSpots: () => void;
}

const FILTER_CATEGORY: Record<Exclude<OutdoorSpotFilter, 'all'>, string> = {
  bieganie: 'Park / trasa biegowa',
  silownia: 'Siłownia plenerowa',
  stadion: 'Stadion / bieżnia',
};

/**
 * Miejsca treningowe z własnych danych (data/poi.ts: TRAINING_SPOTS),
 * bez Google Places i bez klucza API. Zwraca najbliższe miejsca względem
 * środka wyszukiwania, posortowane po odległości.
 */
export function useOutdoorTrainingSearch(): UseOutdoorTrainingSearchResult {
  const [spots, setSpots] = useState<TrainingSpot[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<OutdoorSpotFilter>('all');
  const [searchOriginLabel, setSearchOriginLabel] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const searchNearbySpots = useCallback(
    async (
      center: LatLng,
      filter: OutdoorSpotFilter = 'all',
      originLabel = 'Twojej lokalizacji'
    ): Promise<TrainingSpot[]> => {
      setActiveFilter(filter);
      setSearchOriginLabel(originLabel);
      const myReq = ++reqIdRef.current;
      setIsSearching(true);
      setError(null);

      // Krótka pauza, żeby UI zdążył pokazać stan wyszukiwania.
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (myReq !== reqIdRef.current) return [];

      const wantedCategory = filter === 'all' ? null : FILTER_CATEGORY[filter];
      const results = TRAINING_SPOTS.filter(
        (spot) => !wantedCategory || spot.categoryLabel === wantedCategory
      )
        .map((spot) => ({
          ...spot,
          distanceMeters: Math.round(haversineDistanceMeters(center, spot.location)),
        }))
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 8);

      setSpots(results);
      if (results.length === 0) {
        setError('Brak miejsc treningowych dla wybranego filtra.');
      }
      setIsSearching(false);
      return results;
    },
    []
  );

  const clearSpots = useCallback(() => {
    reqIdRef.current += 1;
    setSpots([]);
    setError(null);
    setSearchOriginLabel(null);
    setIsSearching(false);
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
