export type TripDuration = 1 | 2 | 3;

export type BudgetTierId = 'eco' | 'equilibre' | 'confort';

export type AmbianceId = 'bloc' | 'falaise' | 'grande-voie' | 'recup';

export type StepCategory = 'Grimpe' | 'Gîte' | 'Food' | 'Détente';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface DurationOption {
  value: TripDuration;
  label: string;
  subtitle: string;
  pace: string;
}

export interface BudgetOption {
  id: BudgetTierId;
  label: string;
  rangeLabel: string;
  defaultTotal: number;
  description: string;
}

export interface AmbianceOption {
  id: AmbianceId;
  label: string;
  description: string;
  iconName: 'mountain' | 'flame' | 'compass' | 'trees';
}

export interface ItineraryStep {
  id: string;
  day: TripDuration;
  time: string;
  title: string;
  location: string;
  mapQuery: string;
  cragProximity: string;
  description: string;
  category: StepCategory;
  estimatedCost: number;
  durationMinutes: number;
  ambiances: AmbianceId[];
  budgetTiers: BudgetTierId[];
}

export interface ClimbingDestination {
  id: string;
  name: string;
  region: string;
  mapQuery: string;
  rockStyle: string;
  gradeRange: string;
  featuredGite: string;
  giteDistance: string;
  tagline: string;
  imageUrl: string;
  fallbackGradient: string;
  recommendedAmbiance: AmbianceId;
  averageDailyBudget: number;
  steps: ItineraryStep[];
}

export interface TripPreferences {
  departureLabel: string;
  departureLocation: LatLngPoint | null;
  destinationId: string;
  days: TripDuration;
  budgetTier: BudgetTierId;
  totalBudget: number;
  ambiance: AmbianceId;
}
