import { Moon, Sun } from 'lucide-react';

export type ThemeMode = 'light' | 'dark';
export type WizardStep = 1 | 2 | 3 | 4 | 5 | 'result';

interface HeaderProps {
  currentStep: WizardStep;
  theme: ThemeMode;
  onSelectStep: (step: WizardStep) => void;
  onToggleTheme: () => void;
}

const DESKTOP_STEPS: { step: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { step: 1, label: 'Départ' },
  { step: 2, label: 'Spot' },
  { step: 3, label: 'Durée' },
  { step: 4, label: 'Budget' },
  { step: 5, label: 'Style' },
];

export function Header({
  currentStep,
  theme,
  onSelectStep,
  onToggleTheme,
}: HeaderProps) {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-40 h-14 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 transition-colors duration-200">
      <div className="max-w-5xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="min-h-[48px] font-display text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 hover:text-amber-700 dark:hover:text-amber-400 transition-all duration-200 ease-tactile whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500 rounded-sm"
        >
          Escapade
        </button>

        <nav
          aria-label="Étapes de configuration"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-500 dark:text-zinc-400"
        >
          {DESKTOP_STEPS.map(({ step, label }) => {
            const isActive = currentStep === step;
            return (
              <button
                key={step}
                type="button"
                onClick={() => onSelectStep(step)}
                className={`min-h-[48px] px-1 transition-all duration-200 ease-tactile hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500 rounded-sm ${
                  isActive
                    ? 'text-zinc-950 dark:text-zinc-50 underline underline-offset-8 decoration-2 decoration-amber-500'
                    : 'hover:text-zinc-950 dark:hover:text-zinc-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Activer le thème clair' : 'Activer le thème sombre'}
            className="group min-h-[48px] px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/70 dark:hover:border-amber-500/70 hover:scale-[1.03] hover:brightness-105 dark:hover:brightness-115 text-zinc-900 dark:text-zinc-100 text-sm font-medium inline-flex items-center gap-2 transition-all duration-200 ease-tactile whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            <span
              key={theme}
              className="inline-flex items-center justify-center animate-icon-twist group-active:scale-90 transition-transform duration-150"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              )}
            </span>
            <span>{isDark ? 'Clair' : 'Sombre'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
