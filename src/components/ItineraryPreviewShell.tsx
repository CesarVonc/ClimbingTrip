import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Mountain,
  RotateCcw,
} from 'lucide-react';
import { AMBIANCE_OPTIONS } from '../data/mockTripData';
import type {
  ClimbingDestination,
  TripDuration,
  TripPreferences,
} from '../types/trip';
import { ItineraryRouteMap } from './ItineraryRouteMap';

interface ItineraryPreviewShellProps {
  destination: ClimbingDestination;
  preferences: TripPreferences;
  hasMapsKey: boolean;
  isDarkTheme: boolean;
  onEdit: () => void;
  onRestart: () => void;
}

export function ItineraryPreviewShell({
  destination,
  preferences,
  hasMapsKey,
  isDarkTheme,
  onEdit,
  onRestart,
}: ItineraryPreviewShellProps) {
  const [selectedDay, setSelectedDay] = useState<TripDuration>(1);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [editPulse, setEditPulse] = useState(0);
  const [resetPulse, setResetPulse] = useState(0);
  const heroError = failedImageUrl === destination.imageUrl;

  const effectiveDay: TripDuration =
    selectedDay > preferences.days ? 1 : selectedDay;

  const tripSteps = useMemo(
    () => destination.steps.filter((step) => step.day <= preferences.days),
    [destination.steps, preferences.days]
  );

  const daySteps = useMemo(
    () => tripSteps.filter((step) => step.day === effectiveDay),
    [tripSteps, effectiveDay]
  );

  const estimatedTotal = useMemo(
    () => tripSteps.reduce((sum, step) => sum + step.estimatedCost, 0),
    [tripSteps]
  );

  const activeAmbiance = AMBIANCE_OPTIONS.find(
    (item) => item.id === preferences.ambiance
  );

  const dayNumbers: TripDuration[] = Array.from(
    { length: preferences.days },
    (_, index) => (index + 1) as TripDuration
  );

  const isWithinBudget = estimatedTotal <= preferences.totalBudget;

  const handleSelectDay = (day: TripDuration) => {
    setSelectedDay(day);
    setSelectedStepId(null);
  };

  return (
    <section
      aria-label="Carte et itinéraire escalade proposé"
      className="animate-step-enter space-y-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setEditPulse((count) => count + 1);
            onEdit();
          }}
          className="group min-h-[48px] px-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/70 hover:scale-[1.02] hover:brightness-105 dark:hover:brightness-115 active:scale-[0.98] inline-flex items-center gap-2 text-sm font-medium text-zinc-800 dark:text-zinc-200 transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          <span
            key={editPulse}
            className={`inline-flex items-center justify-center transition-transform duration-200 ease-tactile group-hover:-translate-x-1 ${
              editPulse > 0 ? 'animate-icon-nudge-left' : ''
            }`}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </span>
          <span>Modifier</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setResetPulse((count) => count + 1);
            onRestart();
          }}
          className="group min-h-[48px] px-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/70 hover:scale-[1.02] hover:brightness-105 dark:hover:brightness-115 active:scale-[0.98] inline-flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          <span
            key={resetPulse}
            className={`inline-flex items-center justify-center ${
              resetPulse > 0 ? 'animate-icon-twist' : ''
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          </span>
          <span>Nouveau trip</span>
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden transition-colors duration-200">
        <div className="relative h-48 sm:h-56 w-full bg-zinc-900 overflow-hidden">
          {!heroError ? (
            <img
              src={destination.imageUrl}
              alt={destination.name}
              referrerPolicy="no-referrer"
              onError={() => setFailedImageUrl(destination.imageUrl)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-zinc-950 flex items-center justify-center text-amber-400">
              <Mountain className="w-8 h-8" aria-hidden="true" />
            </div>
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/30 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
            <p className="text-xs sm:text-sm text-zinc-200 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{destination.rockStyle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{destination.gradeRange}</span>
              <span aria-hidden="true">·</span>
              <span>
                {preferences.days} {preferences.days > 1 ? 'jours' : 'jour'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeAmbiance?.label}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">
              {destination.name}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <div className="space-y-1">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Budget estimé
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {estimatedTotal} €
              </p>
              <p
                className={`text-xs inline-flex items-center gap-1.5 ${
                  isWithinBudget
                    ? 'text-zinc-700 dark:text-zinc-300'
                    : 'text-amber-700 dark:text-amber-400 font-medium'
                }`}
              >
                {isWithinBudget ? (
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isWithinBudget
                    ? `Dans la cible (${preferences.totalBudget} €)`
                    : `+${estimatedTotal - preferences.totalBudget} € vs cible`}
                </span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Gîte de proximité conseillé
              </p>
              <p className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                {destination.featuredGite}
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                {destination.giteDistance} · Sans hôtel
              </p>
            </div>
          </div>

          <ItineraryRouteMap
            departureLabel={preferences.departureLabel}
            departureLocation={preferences.departureLocation}
            destinationName={destination.name}
            daySteps={daySteps}
            selectedStepId={selectedStepId}
            onSelectStep={setSelectedStepId}
            hasMapsKey={hasMapsKey}
            isDarkTheme={isDarkTheme}
          />

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-6">
            {dayNumbers.length > 1 && (
              <div
                role="tablist"
                aria-label="Jours du trip"
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-zinc-100 dark:bg-zinc-950 rounded-2xl border border-zinc-200/70 dark:border-zinc-800"
              >
                {dayNumbers.map((day) => {
                  const active = effectiveDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectDay(day)}
                      className={`min-h-[48px] px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ease-tactile hover:scale-[1.02] hover:brightness-105 active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                        active
                          ? 'bg-amber-500 text-zinc-950 font-semibold shadow-xs'
                          : 'text-zinc-700 dark:text-zinc-300 hover:bg-white/70 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      Jour {day}
                    </button>
                  );
                })}
              </div>
            )}

            <ol className="space-y-3">
              {daySteps.map((step, index) => {
                const isSelected = selectedStepId === step.id;
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedStepId(isSelected ? null : step.id)
                      }
                      aria-pressed={isSelected}
                      className={`w-full text-left p-4 sm:p-5 rounded-2xl transition-all duration-200 ease-tactile hover:scale-[1.01] hover:brightness-[1.02] dark:hover:brightness-110 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                        isSelected
                          ? 'bg-amber-50/70 dark:bg-amber-500/10 ring-2 ring-amber-500'
                          : 'bg-zinc-50/70 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          aria-hidden="true"
                          className={`w-7 h-7 mt-0.5 rounded-full font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-amber-500 text-zinc-950'
                              : 'bg-zinc-900 dark:bg-zinc-800 text-amber-400'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div className="flex-1 min-w-0 flex items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                              <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200 tabular-nums">
                                {step.time}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  step.category === 'Grimpe' ||
                                  step.category === 'Gîte'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : ''
                                }
                              >
                                {step.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{step.cragProximity}</span>
                            </div>
                            <h2 className="font-sans text-base font-semibold text-zinc-950 dark:text-zinc-50 leading-snug">
                              {step.title}
                            </h2>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed dark:tracking-[0.01em]">
                              {step.description}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                            {step.estimatedCost === 0
                              ? 'Accès libre'
                              : `${step.estimatedCost} €`}
                          </span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
