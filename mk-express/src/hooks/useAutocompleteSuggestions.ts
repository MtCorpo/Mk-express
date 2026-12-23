import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { notifyIfQuotaError } from '../utils/geo';

export interface UseAutocompleteSuggestionsOptions {
  enabled?: boolean;
  minLength?: number;
  debounceMs?: number;
  locationBias?: google.maps.LatLngBoundsLiteral;
  language?: string;
  region?: string;
}

export interface UseAutocompleteSuggestionsReturn {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  resetSession: () => void;
}

function serializeBounds(bounds?: google.maps.LatLngBoundsLiteral): string {
  if (!bounds) return '';
  return [
    bounds.north.toFixed(2),
    bounds.south.toFixed(2),
    bounds.east.toFixed(2),
    bounds.west.toFixed(2),
  ].join(',');
}

/**
 * Modern Places API (New) autocomplete hook using AutocompleteSuggestion + AutocompleteSessionToken.
 * Reference: https://developers.google.com/maps/documentation/javascript/place-autocomplete-data?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
export function useAutocompleteSuggestions(
  inputString: string,
  options: UseAutocompleteSuggestionsOptions = {}
): UseAutocompleteSuggestionsReturn {
  const {
    enabled = true,
    minLength = 2,
    debounceMs = 300,
    locationBias,
    language = 'pl',
    region = 'PL',
  } = options;

  const placesLib = useMapsLibrary('places');

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const biasRef = useRef<google.maps.LatLngBoundsLiteral | undefined>(locationBias);

  useEffect(() => {
    biasRef.current = locationBias;
  });

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();
  const biasKey = serializeBounds(locationBias);

  useEffect(() => {
    if (!placesLib) return;

    if (!enabled || trimmed.length < minLength) {
      if (trimmed.length === 0) {
        lastFetchedKeyRef.current = null;
      }
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${language}::${region}::${biasKey}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        language,
        region,
        ...(biasRef.current ? { locationBias: biasRef.current } : {}),
      };

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res?.suggestions ?? []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          // Keep lastFetchedKeyRef latched so failed requests never auto-retry in a loop
          setSuggestions([]);
          setIsLoading(false);
          const isQuota = notifyIfQuotaError(err);
          setError(
            isQuota
              ? 'Przekroczono limit zapytań Google Maps Platform.'
              : 'Nie udało się pobrać podpowiedzi adresów.'
          );
          console.error('Autocomplete request failed:', err);
        });
    }, debounceMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, enabled, trimmed, minLength, debounceMs, language, region, biasKey, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return {
    suggestions,
    isLoading,
    error,
    retry,
    resetSession,
  };
}
