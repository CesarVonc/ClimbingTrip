import { useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Header, type ThemeMode, type WizardStep } from './components/Header';
import { ItineraryPreviewShell } from './components/ItineraryPreviewShell';
import { TripSetupForm } from './components/TripSetupForm';
import { DEFAULT_PREFERENCES, MOCK_DESTINATIONS } from './data/mockTripData';
import type { TripPreferences } from './types/trip';

const THEME_STORAGE_KEY = 'escapade-theme';
const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light';
  }
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') {
    return stored;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [preferences, setPreferences] = useState<TripPreferences>(DEFAULT_PREFERENCES);
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const hasMapsKey = GOOGLE_MAPS_API_KEY.trim().length > 0;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const selectedDestination = useMemo(
    () =>
      MOCK_DESTINATIONS.find(
        (destination) => destination.id === preferences.destinationId
      ) ?? MOCK_DESTINATIONS[0],
    [preferences.destinationId]
  );

  const canContinue =
    currentStep !== 1 || preferences.departureLabel.trim().length > 0;

  const handleToggleTheme = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  const handleChangePreferences = (next: Partial<TripPreferences>) => {
    setPreferences((current) => ({ ...current, ...next }));
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectStep = (step: WizardStep) => {
    if (step !== 1 && preferences.departureLabel.trim().length === 0) {
      setCurrentStep(1);
      scrollToTop();
      return;
    }
    setCurrentStep(step);
    scrollToTop();
  };

  const handleNextStep = () => {
    if (!canContinue) return;
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      setCurrentStep(4);
    } else if (currentStep === 4) {
      setCurrentStep(5);
    } else if (currentStep === 5) {
      setCurrentStep('result');
    }
    scrollToTop();
  };

  const handlePrevStep = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
    } else if (currentStep === 3) {
      setCurrentStep(2);
    } else if (currentStep === 4) {
      setCurrentStep(3);
    } else if (currentStep === 5) {
      setCurrentStep(4);
    } else if (currentStep === 'result') {
      setCurrentStep(5);
    }
    scrollToTop();
  };

  const handleRestart = () => {
    setPreferences(DEFAULT_PREFERENCES);
    setCurrentStep(1);
    scrollToTop();
  };

  const appContent = (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 transition-colors duration-200">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        currentStep={currentStep}
        theme={theme}
        onSelectStep={handleSelectStep}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-5 sm:px-8 pt-10 sm:pt-16 pb-28 sm:pb-20">
        {currentStep === 'result' ? (
          <ItineraryPreviewShell
            destination={selectedDestination}
            preferences={preferences}
            hasMapsKey={hasMapsKey}
            isDarkTheme={theme === 'dark'}
            onEdit={() => handleSelectStep(1)}
            onRestart={handleRestart}
          />
        ) : (
          <TripSetupForm
            step={currentStep}
            destinations={MOCK_DESTINATIONS}
            preferences={preferences}
            selectedDestination={selectedDestination}
            hasMapsKey={hasMapsKey}
            canContinue={canContinue}
            onChangePreferences={handleChangePreferences}
            onNextStep={handleNextStep}
            onPrevStep={handlePrevStep}
          />
        )}
      </main>

      {currentStep !== 'result' && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 px-5 py-2.5 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 transition-colors duration-200">
          <div className="flex items-center gap-3">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handlePrevStep}
                aria-label="Étape précédente"
                className="group min-h-[48px] min-w-[48px] h-12 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:brightness-105 active:scale-95 flex items-center justify-center transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
              >
                <ArrowLeft
                  className="w-5 h-5 shrink-0 transition-transform duration-200 ease-tactile group-active:-translate-x-1"
                  aria-hidden="true"
                />
              </button>
            )}
            <button
              type="button"
              onClick={handleNextStep}
              disabled={!canContinue}
              className="group flex-1 min-h-[48px] h-12 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 hover:scale-[1.015] hover:brightness-105 active:scale-[0.98] disabled:opacity-45 disabled:hover:scale-100 disabled:hover:brightness-100 disabled:cursor-not-allowed text-zinc-950 font-semibold text-sm flex items-center justify-between gap-3 transition-all duration-200 ease-tactile cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <span>
                {currentStep === 5 ? 'Voir la carte et le trip' : 'Continuer'}
              </span>
              <ArrowRight
                className="w-5 h-5 shrink-0 transition-transform duration-200 ease-tactile group-hover:translate-x-1 group-active:translate-x-1.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (!hasMapsKey) {
    return appContent;
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      language="fr"
      region="FR"
    >
      {appContent}
    </APIProvider>
  );
}
