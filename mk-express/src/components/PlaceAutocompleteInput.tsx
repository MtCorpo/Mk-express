import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Loader2, MapPin, RotateCcw, Search, X } from 'lucide-react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';

interface PlaceAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectPrediction: (
    prediction: google.maps.places.PlacePrediction,
    resetSession: () => void
  ) => void | Promise<void>;
  onSubmitQuery?: (query: string) => void;
  onClear?: () => void;
  placeholder: string;
  ariaLabel: string;
  locationBias?: google.maps.LatLngBoundsLiteral;
  leadingIcon?: React.ReactNode;
  trailingAction?: React.ReactNode;
  autoFocus?: boolean;
  disabled?: boolean;
}

export function PlaceAutocompleteInput({
  value,
  onChange,
  onSelectPrediction,
  onSubmitQuery,
  onClear,
  placeholder,
  ariaLabel,
  locationBias,
  leadingIcon,
  trailingAction,
  autoFocus = false,
  disabled = false,
}: PlaceAutocompleteInputProps) {
  const listboxId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isFocused, setIsFocused] = useState(false);
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(
    value,
    {
      enabled: isFocused && isUserTyping && !disabled,
      minLength: 2,
      debounceMs: 300,
      locationBias,
      language: 'pl',
      region: 'PL',
    }
  );

  const validSuggestions = suggestions.filter(
    (s): s is google.maps.places.AutocompleteSuggestion & {
      placePrediction: google.maps.places.PlacePrediction;
    } => Boolean(s.placePrediction)
  );

  const showDropdown =
    isFocused && isUserTyping && value.trim().length >= 2 && (validSuggestions.length > 0 || Boolean(error));

  useEffect(() => {
    setActiveIndex(-1);
  }, [value, validSuggestions.length]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelect = useCallback(
    (prediction: google.maps.places.PlacePrediction) => {
      setIsUserTyping(false);
      setIsFocused(false);
      setActiveIndex(-1);
      void onSelectPrediction(prediction, resetSession);
    },
    [onSelectPrediction, resetSession]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (validSuggestions.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % validSuggestions.length);
    } else if (event.key === 'ArrowUp') {
      if (validSuggestions.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? validSuggestions.length - 1 : prev - 1));
    } else if (event.key === 'Escape') {
      setIsFocused(false);
      setActiveIndex(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && validSuggestions[activeIndex]) {
        handleSelect(validSuggestions[activeIndex].placePrediction);
      } else if (value.trim().length > 0 && onSubmitQuery) {
        setIsUserTyping(false);
        setIsFocused(false);
        resetSession();
        onSubmitQuery(value.trim());
      } else if (validSuggestions[0]) {
        handleSelect(validSuggestions[0].placePrediction);
      }
    }
  };

  const handleClear = () => {
    onChange('');
    setIsUserTyping(false);
    setActiveIndex(-1);
    resetSession();
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div
        className={`flex items-center h-10 w-full rounded-xl border bg-[#FFFDFA] dark:bg-[#1C140F] transition-colors ${
          isFocused
            ? 'border-[#B8873D] dark:border-[#D8B26A] ring-2 ring-[#C89A4B]/20'
            : 'border-[#E2D3BC] dark:border-[#423123] hover:border-[#C89A4B]/70'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <div className="pl-3 pr-2 text-slate-400 dark:text-slate-500 flex items-center justify-center shrink-0">
          {leadingIcon ?? <Search className="w-4 h-4" aria-hidden="true" />}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={value}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-label={ariaLabel}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          placeholder={placeholder}
          onFocus={() => setIsFocused(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsUserTyping(true);
            setIsFocused(true);
          }}
          onKeyDown={handleKeyDown}
          className="flex-1 min-w-0 h-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none pr-1"
        />

        <div className="flex items-center gap-0.5 pr-1.5 shrink-0">
          {isLoading && (
            <Loader2
              className="w-4 h-4 text-slate-400 animate-spin mx-1"
              aria-label="Ładowanie podpowiedzi"
            />
          )}
          {value.length > 0 && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Wyczyść pole"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          {trailingAction}
        </div>
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden"
        >
          {error ? (
            <div
              role="alert"
              className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-400"
            >
              <span className="min-w-0">{error}</span>
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Ponów
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto karto-scroll">
              {validSuggestions.map((item, idx) => {
                const pred = item.placePrediction;
                const mainText = pred.mainText?.text || pred.text.text;
                const secondaryText = pred.secondaryText?.text || '';
                const isHighlighted = idx === activeIndex;

                return (
                  <li key={pred.placeId || `${pred.text.text}-${idx}`} role="option" aria-selected={isHighlighted}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(pred);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isHighlighted
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <MapPin
                        className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {mainText}
                        </span>
                        {secondaryText && (
                          <span className="block text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {secondaryText}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
