import { useState } from 'react';
import { Check, Mountain } from 'lucide-react';
import type { ClimbingDestination } from '../types/trip';

interface CityCardProps {
  destination: ClimbingDestination;
  isSelected: boolean;
  onSelect: (destinationId: string) => void;
}

export function CityCard({
  destination,
  isSelected,
  onSelect,
}: CityCardProps) {
  const [imageError, setImageError] = useState(false);
  const [clickPulse, setClickPulse] = useState(0);

  const handleClick = () => {
    setClickPulse((count) => count + 1);
    onSelect(destination.id);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isSelected}
      className={`group relative text-left w-full rounded-2xl overflow-hidden bg-zinc-900 transition-all duration-200 ease-tactile hover:scale-[1.015] hover:brightness-[1.04] active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        isSelected
          ? 'ring-2 ring-amber-500 shadow-sm'
          : 'border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full overflow-hidden">
        {!imageError ? (
          <img
            src={destination.imageUrl}
            alt={`Site d’escalade de ${destination.name}, ${destination.region}`}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-tactile group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-zinc-950 flex flex-col items-center justify-center p-5 text-zinc-200">
            <Mountain
              key={clickPulse}
              className="w-7 h-7 mb-2 text-amber-400 animate-icon-pop"
              aria-hidden="true"
            />
            <span className="font-display text-base font-semibold">
              {destination.name}
            </span>
          </div>
        )}

        <div
          className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/25 to-transparent"
          aria-hidden="true"
        />

        {isSelected && (
          <span
            key={clickPulse}
            aria-label="Spot sélectionné"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-amber-500 text-zinc-950 flex items-center justify-center shadow-sm animate-icon-pop"
          >
            <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
          <p className="font-display text-xl font-semibold leading-tight">
            {destination.name}
          </p>
          <p className="text-xs text-zinc-200 mt-1 flex flex-wrap items-center gap-x-1.5">
            <span>{destination.rockStyle}</span>
            <span aria-hidden="true">·</span>
            <span>Gîte à {destination.giteDistance}</span>
          </p>
        </div>
      </div>
    </button>
  );
}
