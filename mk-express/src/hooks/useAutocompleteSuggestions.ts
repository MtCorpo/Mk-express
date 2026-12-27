import { useCallback, useEffect, useRef, useState } from 'react';
import { searchAddress } from '../services/geocode-osrm';
import type { AddressPrediction, LatLngBounds } from '../types/geo';

export interface UseAutocompleteSuggestionsOptions {
  enabled?: boolean;
  minLength?: number;
  debounceMs?: number;
  locationBias?: LatLngBounds;
  language?: string;
  region?: string;
}

export interface UseAutocompleteSuggestionsReturn {
  suggestions: AddressPrediction[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  resetSession: () => void;
}

function serializeBounds(bounds?: LatLngBounds): string {
  if (!bounds) return '';
  return [
    bounds.north.toFixed(2),
    bounds.south.toFixed(2),
    bounds.east.toFixed(2),
    bounds.west.toFixed(2),
  ].join(',');
}

/**
 * Autouzupełnianie adresów przez Nominatim (OpenStreetMap), bez klucza API.
 * Polityka Nominatim: max 1 zapytanie/s — debounce wymuszamy min. 450 ms,
 * a serwis dodatkowo serializuje zapytania z 1 s odstępem.
 */
export function useAutocompleteSuggestions(
  inputString: string,
  options: UseAutocompleteSuggestionsOptions = {}
): UseAutocompleteSuggestionsReturn {
  const {
    enabled = true,
    minLength = 2,
    debounceMs = 450,
    locationBias,
    language = 'pl',
    region = 'PL',
  } = options;

  const lastFetchedKeyRef = useRef<string | null>(null);
  const biasRef = useRef<LatLngBounds | undefined>(locationBias);

  useEffect(() => {
    biasRef.current = locationBias;
  });

  const [suggestions, setSuggestions] = useState<AddressPrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();
  const biasKey = serializeBounds(locationBias);
  const effectiveDebounceMs = Math.max(debounceMs, 450);

  useEffect(() => {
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
    const abort = new AbortController();

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;
      setIsLoading(true);
      setError(null);

      searchAddress(trimmed, { signal: abort.signal, viewbox: biasRef.current })
        .then((results) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(results);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          // Klucz zostaje zablokowany, żeby błąd nie zapętlił automatycznych ponowień.
          setSuggestions([]);
          setIsLoading(false);
          setError('Nie udało się pobrać podpowiedzi adresów (OpenStreetMap).');
          console.error('Autocomplete request failed:', err);
        });
    }, effectiveDebounceMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      abort.abort();
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [enabled, trimmed, minLength, effectiveDebounceMs, language, region, biasKey, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setSuggestions([]);
    setIsLoading(false);
  }, []);

  return { suggestions, isLoading, error, retry, resetSession };
}
