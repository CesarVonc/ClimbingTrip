import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Flame,
  Minus,
  Mountain,
  Plus,
  Trees,
} from 'lucide-react';
import {
  AMBIANCE_OPTIONS,
  BUDGET_OPTIONS,
  DURATION_OPTIONS,
} from '../data/mockTripData';
import type {
  AmbianceId,
  AmbianceOption,
  BudgetTierId,
  ClimbingDestination,
  TripDuration,
  TripPreferences,
} from '../types/trip';
import { CityCard } from './CityCard';
import { DepartureAutocomplete } from './DepartureAutocomplete';

interface TripSetupFormProps {
  step: 1 | 2 | 3 | 4 | 5;
  destinations: ClimbingDestination[];
  preferences: TripPreferences;
  selectedDestination: ClimbingDestination;
  hasMapsKey: boolean;
  canContinue: boolean;
  onChangePreferences: (next: Partial<TripPreferences>) => void;
  onNextStep: () => void;
  onPrevStep: () => void;
}

const STEP_META: Record<1 | 2 | 3 | 4 | 5, { title: string; hint: string }> = {
  1: {
    title: 'D’où partez-vous ?',
    hint: 'Indiquez votre ville ou adresse de départ pour calculer la route.',
  },
  2: {
    title: 'Quel spot de grimpe ?',
    hint: '5 sites majeurs avec gîtes de grimpeurs à proximité.',
  },
  3: {
    title: 'Combien de jours ?',
    hint: 'De la session express au week-end complet en gîte.',
  },
  4: {
    title: 'Quel est votre budget total ?',
    hint: 'Gîtes, repas locaux et petits extras inclus.',
  },
  5: {
    title: 'Quel style de trip ?',
    hint: 'Nous adaptons les secteurs et le rythme de grimpe.',
  },
};

function renderAmbianceIcon(iconName: AmbianceOption['iconName'], active: boolean) {
  const iconClass = `w-5 h-5 shrink-0 transition-colors duration-200 ${
    active
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-zinc-500 dark:text-zinc-400'
  }`;
  switch (iconName) {
    case 'trees':
      return <Trees className={iconClass} aria-hidden="true" />;
    case 'flame':
      return <Flame className={iconClass} aria-hidden="true" />;
    case 'mountain':
      return <Mountain className={iconClass} aria-hidden="true" />;
    case 'compass':
      return <Compass className={iconClass} aria-hidden="true" />;
  }
}

export function TripSetupForm({
  step,
  destinations,
  preferences,
  selectedDestination,
  hasMapsKey,
  canContinue,
  onChangePreferences,
  onNextStep,
  onPrevStep,
}: TripSetupFormProps) {
  const [minusPulse, setMinusPulse] = useState(0);
  const [plusPulse, setPlusPulse] = useState(0);
  const [backPulse, setBackPulse] = useState(0);
  const [nextPulse, setNextPulse] = useState(0);
  const [ambiancePulse, setAmbiancePulse] = useState<Record<string, number>>({});

  const handleSelectBudgetTier = (tierId: BudgetTierId) => {
    const tier = BUDGET_OPTIONS.find((item) => item.id === tierId);
    onChangePreferences({
      budgetTier: tierId,
      totalBudget: tier ? tier.defaultTotal : preferences.totalBudget,
    });
  };

  const handleAdjustBudget = (delta: number) => {
    if (delta < 0) {
      setMinusPulse((count) => count + 1);
    } else {
      setPlusPulse((count) => count + 1);
    }
    const nextBudget = Math.min(600, Math.max(40, preferences.totalBudget + delta));
    let nextTier: BudgetTierId = 'equilibre';
    if (nextBudget <= 110) {
      nextTier = 'eco';
    } else if (nextBudget >= 220) {
      nextTier = 'confort';
    }
    onChangePreferences({
      totalBudget: nextBudget,
      budgetTier: nextTier,
    });
  };

  const handleSelectDuration = (days: TripDuration) => {
    onChangePreferences({ days });
  };

  const handleSelectAmbiance = (ambiance: AmbianceId) => {
    setAmbiancePulse((current) => ({
      ...current,
      [ambiance]: (current[ambiance] ?? 0) + 1,
    }));
    onChangePreferences({ ambiance });
  };

  const handleBack = () => {
    setBackPulse((count) => count + 1);
    onPrevStep();
  };

  const handleContinue = () => {
    if (!canContinue) return;
    setNextPulse((count) => count + 1);
    onNextStep();
  };

  const meta = STEP_META[step];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleContinue();
      }}
      className="space-y-10 sm:space-y-12"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <span className="font-mono text-xs font-medium text-amber-700 dark:text-amber-400 tabular-nums">
            Étape {step} sur 5
          </span>
          {step > 1 && (
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {preferences.departureLabel || 'Départ'}
              {step > 2 ? ` → ${selectedDestination.name}` : ''}
              {step > 3
                ? ` · ${preferences.days} ${preferences.days > 1 ? 'jours' : 'jour'}`
                : ''}
              {step > 4 ? ` · ${preferences.totalBudget} €` : ''}
            </span>
          )}
        </div>

        <div aria-hidden="true" className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className={`h-1 rounded-full transition-colors duration-300 ${
                index <= step
                  ? 'bg-amber-500'
                  : 'bg-zinc-200 dark:bg-zinc-800'
              }`}
            />
          ))}
        </div>
      </div>

      <div key={step} className="animate-step-enter space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.12]">
            {meta.title}
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400">
            {meta.hint}
          </p>
        </div>

        {step === 1 && (
          <DepartureAutocomplete
            value={preferences.departureLabel}
            hasMapsKey={hasMapsKey}
            onChange={(departureLabel, departureLocation) =>
              onChangePreferences({ departureLabel, departureLocation })
            }
          />
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {destinations.map((destination) => (
              <CityCard
                key={destination.id}
                destination={destination}
                isSelected={preferences.destinationId === destination.id}
                onSelect={(destinationId) => onChangePreferences({ destinationId })}
              />
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 gap-4">
            {DURATION_OPTIONS.map((option) => {
              const isSelected = preferences.days === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSelectDuration(option.value)}
                  aria-pressed={isSelected}
                  className={`min-h-[76px] p-5 sm:p-6 rounded-2xl text-left flex items-center justify-between gap-4 transition-all duration-200 ease-tactile hover:scale-[1.015] hover:brightness-[1.03] dark:hover:brightness-115 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                    isSelected
                      ? 'bg-amber-50/70 dark:bg-amber-500/10 ring-2 ring-amber-500 text-zinc-950 dark:text-zinc-50'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-zinc-50 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="space-y-1">
                    <span className="block font-display text-xl font-semibold leading-tight">
                      {option.label}
                    </span>
                    <span className="block text-sm text-zinc-600 dark:text-zinc-400">
                      {option.subtitle}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                    {option.pace}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4">
              {BUDGET_OPTIONS.map((option) => {
                const isSelected = preferences.budgetTier === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelectBudgetTier(option.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[76px] p-5 sm:p-6 rounded-2xl text-left flex items-center justify-between gap-4 transition-all duration-200 ease-tactile hover:scale-[1.015] hover:brightness-[1.03] dark:hover:brightness-115 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                      isSelected
                        ? 'bg-amber-50/70 dark:bg-amber-500/10 ring-2 ring-amber-500 text-zinc-950 dark:text-zinc-50'
                        : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-zinc-50 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="block font-display text-xl font-semibold leading-tight">
                        {option.label}
                      </span>
                      <span className="block text-sm text-zinc-600 dark:text-zinc-400">
                        {option.description}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-medium text-amber-700 dark:text-amber-400 tabular-nums whitespace-nowrap shrink-0">
                      {option.rangeLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-4 p-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl">
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Montant précis
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleAdjustBudget(-20)}
                  aria-label="Réduire le budget de 20 euros"
                  className="group min-h-[48px] min-w-[48px] h-12 w-12 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:border-amber-500 hover:scale-[1.06] hover:brightness-105 dark:hover:brightness-115 active:scale-95 flex items-center justify-center transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
                >
                  <span
                    key={minusPulse}
                    className={`inline-flex items-center justify-center ${
                      minusPulse > 0 ? 'animate-icon-pop' : ''
                    } group-active:scale-75 transition-transform duration-150`}
                  >
                    <Minus className="w-5 h-5" aria-hidden="true" />
                  </span>
                </button>
                <span className="min-w-[72px] text-center font-mono text-lg font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {preferences.totalBudget} €
                </span>
                <button
                  type="button"
                  onClick={() => handleAdjustBudget(20)}
                  aria-label="Augmenter le budget de 20 euros"
                  className="group min-h-[48px] min-w-[48px] h-12 w-12 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:border-amber-500 hover:scale-[1.06] hover:brightness-105 dark:hover:brightness-115 active:scale-95 flex items-center justify-center transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
                >
                  <span
                    key={plusPulse}
                    className={`inline-flex items-center justify-center ${
                      plusPulse > 0 ? 'animate-icon-pop' : ''
                    } group-active:scale-75 transition-transform duration-150`}
                  >
                    <Plus className="w-5 h-5" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AMBIANCE_OPTIONS.map((option) => {
              const isSelected = preferences.ambiance === option.id;
              const pulseCount = ambiancePulse[option.id] ?? 0;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectAmbiance(option.id)}
                  aria-pressed={isSelected}
                  className={`group min-h-[88px] p-5 rounded-2xl text-left flex items-start gap-4 transition-all duration-200 ease-tactile hover:scale-[1.02] hover:brightness-[1.03] dark:hover:brightness-115 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                    isSelected
                      ? 'bg-amber-50/70 dark:bg-amber-500/10 ring-2 ring-amber-500 text-zinc-950 dark:text-zinc-50'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-950 dark:text-zinc-50 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${
                      isSelected
                        ? 'bg-amber-100/80 dark:bg-amber-500/20'
                        : 'bg-zinc-100 dark:bg-zinc-800'
                    }`}
                  >
                    <span
                      key={pulseCount}
                      className={`inline-flex items-center justify-center ${
                        pulseCount > 0 ? 'animate-icon-pop' : ''
                      } group-active:scale-85 transition-transform duration-150`}
                    >
                      {renderAmbianceIcon(option.iconName, isSelected)}
                    </span>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="block font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      {option.label}
                    </span>
                    <span className="block text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {option.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="hidden sm:flex items-center justify-between gap-4 pt-4">
        {step > 1 ? (
          <button
            type="button"
            onClick={handleBack}
            className="group min-h-[52px] px-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 hover:scale-[1.02] hover:brightness-105 dark:hover:brightness-115 active:scale-[0.98] text-zinc-800 dark:text-zinc-200 font-medium text-sm inline-flex items-center gap-2 transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            <span
              key={backPulse}
              className={`inline-flex items-center justify-center transition-transform duration-200 ease-tactile group-hover:-translate-x-1 ${
                backPulse > 0 ? 'animate-icon-nudge-left' : ''
              }`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </span>
            <span>Retour</span>
          </button>
        ) : (
          <div />
        )}

        <button
          type="submit"
          disabled={!canContinue}
          className="group min-h-[56px] px-8 rounded-2xl bg-amber-500 hover:bg-amber-400 hover:scale-[1.02] hover:brightness-105 active:scale-[0.98] disabled:opacity-45 disabled:hover:scale-100 disabled:hover:brightness-100 disabled:cursor-not-allowed text-zinc-950 font-semibold text-base inline-flex items-center justify-center gap-3 transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          <span>{step === 5 ? 'Voir la carte et le trip' : 'Continuer'}</span>
          <span
            key={nextPulse}
            className={`inline-flex items-center justify-center transition-transform duration-200 ease-tactile group-hover:translate-x-1 ${
              nextPulse > 0 ? 'animate-icon-nudge-right' : ''
            }`}
          >
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
          </span>
        </button>
      </div>
    </form>
  );
}
