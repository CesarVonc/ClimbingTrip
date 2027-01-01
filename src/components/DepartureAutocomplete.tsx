import { useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import type { LatLngPoint } from '../types/trip';

interface DepartureAutocompleteProps {
  value: string;
  hasMapsKey: boolean;
  onChange: (label: string, location: LatLngPoint | null) => void;
}

export function DepartureAutocomplete({
  value,
  hasMapsKey,
  onChange,
}: DepartureAutocompleteProps) {
  if (!hasMapsKey) {
    return (
      <DepartureAutocompleteBase
        value={value}
        onChange={onChange}
        suggestions={[]}
        isLoading={false}
        error={null}
        onRetry={() => {}}
        onResetSession={() => {}}
        onSelectSuggestion={async () => {}}
      />
    );
  }

  return (
    <DepartureAutocompleteWithPlaces
      value={value}
      onChange={onChange}
    />
  );
}

function DepartureAutocompleteWithPlaces({
  value,
  onChange,
}: {
  value: string;
  onChange: (label: string, location: LatLngPoint | null) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [isOpen, setIsOpen] = useState(false);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(value, isOpen);

  const handleSelectSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    const prediction = suggestion.placePrediction;
    if (!placesLib || !prediction) return;

    const fallbackText = prediction.text?.text ?? value;
    setIsOpen(false);

    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ['location', 'formattedAddress', 'displayName'],
      });

      const resolvedLabel =
        place.formattedAddress || place.displayName || fallbackText;
      const resolvedLocation: LatLngPoint | null = place.location
        ? {
            lat: place.location.lat(),
            lng: place.location.lng(),
          }
        : null;

      onChange(resolvedLabel, resolvedLocation);
      resetSession();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('OVER_QUERY_LIMIT')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      console.error('Place detail fetch failed:', err);
      onChange(fallbackText, null);
      resetSession();
    }
  };

  return (
    <DepartureAutocompleteBase
      value={value}
      onChange={onChange}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      suggestions={suggestions}
      isLoading={isLoading}
      error={error}
      onRetry={retry}
      onResetSession={resetSession}
      onSelectSuggestion={handleSelectSuggestion}
    />
  );
}

interface DepartureAutocompleteBaseProps {
  value: string;
  onChange: (label: string, location: LatLngPoint | null) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  onResetSession: () => void;
  onSelectSuggestion: (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => Promise<void>;
}

function DepartureAutocompleteBase({
  value,
  onChange,
  isOpen = false,
  onOpenChange,
  suggestions,
  isLoading,
  error,
  onRetry,
  onResetSession,
  onSelectSuggestion,
}: DepartureAutocompleteBaseProps) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [locatePulse, setLocatePulse] = useState(0);
  const [clearPulse, setClearPulse] = useState(0);

  const setIsOpen = (open: boolean) => {
    onOpenChange?.(open);
  };

  const handleInputChange = (nextValue: string) => {
    setGeoError(null);
    setIsOpen(true);
    onChange(nextValue, null);
  };

  const handleClear = () => {
    setClearPulse((count) => count + 1);
    setGeoError(null);
    setIsOpen(false);
    onResetSession();
    onChange('', null);
  };

  const handleUseCurrentLocation = () => {
    setLocatePulse((count) => count + 1);
    setGeoError(null);

    if (!('geolocation' in navigator)) {
      setGeoError('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setIsOpen(false);
        onResetSession();
        onChange('Ma position actuelle', {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {
        setLocating(false);
        setGeoError(
          'Accès à la position refusé. Saisissez votre ville de départ ci-dessus.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <label htmlFor="departure-input" className="sr-only">
          Ville ou adresse de départ
        </label>
        <div className="relative flex items-center">
          <Search
            className="w-5 h-5 text-zinc-400 dark:text-zinc-500 absolute left-4 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="departure-input"
            type="text"
            value={value}
            autoComplete="off"
            placeholder="Ex. Lyon, Paris, Grenoble, Marseille..."
            onFocus={() => setIsOpen(true)}
            onChange={(event) => handleInputChange(event.target.value)}
            className="w-full min-h-[56px] pl-12 pr-12 py-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 focus:outline-none text-base text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-all duration-200 ease-tactile"
          />
          {value && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Effacer le lieu de départ"
              className="group absolute right-1.5 min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
            >
              <span
                key={clearPulse}
                className={clearPulse > 0 ? 'animate-icon-pop' : ''}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>

        {isOpen && (isLoading || suggestions.length > 0 || error) && (
          <div className="mt-2 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
            {isLoading && (
              <p className="px-4 py-3.5 text-sm text-zinc-500 dark:text-zinc-400">
                Recherche d’adresses…
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="px-4 py-3.5 text-sm text-zinc-600 dark:text-zinc-300 flex items-center justify-between gap-3"
              >
                <span>Suggestions indisponibles. Vous pouvez continuer avec votre saisie.</span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-[40px] px-3 rounded-lg text-amber-700 dark:text-amber-400 font-medium hover:underline cursor-pointer shrink-0"
                >
                  Réessayer
                </button>
              </div>
            )}

            {suggestions.length > 0 && (
              <ul role="listbox" className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {suggestions.map((suggestion) => {
                  const pred = suggestion.placePrediction;
                  if (!pred) return null;
                  return (
                    <li key={pred.placeId || pred.text.text}>
                      <button
                        type="button"
                        onClick={() => {
                          void onSelectSuggestion(suggestion);
                        }}
                        className="w-full min-h-[52px] px-4 py-3 text-left flex items-center gap-3 text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-amber-500"
                      >
                        <MapPin
                          className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{pred.text.text}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleUseCurrentLocation}
        disabled={locating}
        className="group w-full sm:w-auto min-h-[48px] px-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/70 hover:scale-[1.015] hover:brightness-105 dark:hover:brightness-115 active:scale-[0.98] text-sm font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center gap-2.5 transition-all duration-200 ease-tactile cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
      >
        <span
          key={locatePulse}
          className={`inline-flex items-center justify-center ${
            locatePulse > 0 ? 'animate-icon-pop' : ''
          }`}
        >
          <LocateFixed
            className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0"
            aria-hidden="true"
          />
        </span>
        <span>
          {locating ? 'Localisation en cours…' : 'Utiliser ma position actuelle'}
        </span>
      </button>

      {geoError && (
        <p role="alert" className="text-sm text-amber-700 dark:text-amber-400">
          {geoError}
        </p>
      )}
    </div>
  );
}
