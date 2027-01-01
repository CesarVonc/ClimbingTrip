import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { AlertCircle, Compass, Navigation, Route as RouteIcon } from 'lucide-react';
import type { ItineraryStep, LatLngPoint } from '../types/trip';

interface RouteSummary {
  totalDistanceMeters: number;
  totalDurationMillis: number;
  approachDistanceMeters: number;
  approachDurationMillis: number;
}

interface ResolvedPin {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  costLabel?: string;
  isDeparture: boolean;
  position: LatLngPoint;
}

interface ItineraryRouteMapProps {
  departureLabel: string;
  departureLocation: LatLngPoint | null;
  destinationName: string;
  daySteps: ItineraryStep[];
  selectedStepId: string | null;
  onSelectStep: (stepId: string | null) => void;
  hasMapsKey: boolean;
  isDarkTheme: boolean;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

function isQuotaError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('OVER_QUERY_LIMIT') ||
    message.includes('QuotaExceeded')
  );
}

function toLatLngPoint(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): LatLngPoint | null {
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { lat, lng };
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${Math.round(meters / 1000)} km`;
}

function formatDuration(millis: number): string {
  const totalMinutes = Math.max(1, Math.round(millis / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${String(minutes).padStart(2, '0')}`;
}

interface RouteOverlayProps {
  origin: string | google.maps.LatLngLiteral;
  destination: string;
  intermediates: string[];
  departureLabel: string;
  daySteps: ItineraryStep[];
  selectedStepId: string | null;
  zoomTarget: 'full' | 'spot';
  zoomTrigger: number;
  onSelectStep: (stepId: string | null) => void;
  onSummaryChange: (summary: RouteSummary | null) => void;
  onStatusChange: (status: { loading: boolean; error: string | null }) => void;
}

function RouteOverlay({
  origin,
  destination,
  intermediates,
  departureLabel,
  daySteps,
  selectedStepId,
  zoomTarget,
  zoomTrigger,
  onSelectStep,
  onSummaryChange,
  onStatusChange,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const coreLib = useMapsLibrary('core');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);
  const fullViewportRef = useRef<google.maps.LatLngBounds | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const intermediatesRef = useRef(intermediates);
  const dayStepsRef = useRef(daySteps);
  const departureLabelRef = useRef(departureLabel);
  const onSummaryRef = useRef(onSummaryChange);
  const onStatusRef = useRef(onStatusChange);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    intermediatesRef.current = intermediates;
    dayStepsRef.current = daySteps;
    departureLabelRef.current = departureLabel;
    onSummaryRef.current = onSummaryChange;
    onStatusRef.current = onStatusChange;
  });

  const [pins, setPins] = useState<ResolvedPin[]>([]);

  const originKey =
    typeof origin === 'string' ? origin.trim() : `${origin.lat},${origin.lng}`;
  const destinationKey = destination.trim();
  const intermediatesKey = intermediates.map((item) => item.trim()).join('|');

  useEffect(() => {
    if (!originKey || !destinationKey || !routesLib || !map) {
      return;
    }

    const requestKey = `${originKey}->${intermediatesKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((polyline) => {
        if (polyline.getMap() !== map) polyline.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((polyline) => polyline.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const waypointList = intermediatesRef.current.filter(Boolean);
      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current,
        destination: destinationRef.current,
        ...(waypointList.length > 0
          ? { intermediates: waypointList.map((location) => ({ location })) }
          : {}),
        travelMode: 'DRIVING',
        fields: [
          'path',
          'distanceMeters',
          'durationMillis',
          'viewport',
          'legs',
        ],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onStatusRef.current({ loading: true, error: null });

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          setPins([]);
          onSummaryRef.current(null);
          onStatusRef.current({
            loading: false,
            error: 'Aucun itinéraire routier trouvé pour ce point de départ.',
          });
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#D97706',
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        fullViewportRef.current = primaryRoute.viewport ?? null;
        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const legs = primaryRoute.legs ?? [];
        const resolvedPins: ResolvedPin[] = [];

        const startPoint = toLatLngPoint(legs[0]?.startLocation);
        if (startPoint) {
          resolvedPins.push({
            id: 'departure',
            label: 'D',
            title: `Départ · ${departureLabelRef.current || 'Point de départ'}`,
            subtitle: 'Point de départ du trajet',
            isDeparture: true,
            position: startPoint,
          });
        }

        const steps = dayStepsRef.current;
        legs.forEach((leg, index) => {
          const endPoint = toLatLngPoint(leg.endLocation);
          const step = steps[index];
          if (endPoint && step) {
            resolvedPins.push({
              id: step.id,
              label: String(index + 1),
              title: step.title,
              subtitle: `${step.time} · ${step.category} · ${step.cragProximity}`,
              costLabel:
                step.estimatedCost === 0
                  ? 'Accès libre'
                  : `${step.estimatedCost} €`,
              isDeparture: false,
              position: endPoint,
            });
          }
        });

        setPins(resolvedPins);
        onSummaryRef.current({
          totalDistanceMeters: primaryRoute.distanceMeters ?? 0,
          totalDurationMillis: primaryRoute.durationMillis ?? 0,
          approachDistanceMeters:
            legs[0]?.distanceMeters ?? primaryRoute.distanceMeters ?? 0,
          approachDurationMillis:
            legs[0]?.durationMillis ?? primaryRoute.durationMillis ?? 0,
        });
        onStatusRef.current({ loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Error computing climbing trip route:', err);
        setPins([]);
        onSummaryRef.current(null);
        onStatusRef.current({
          loading: false,
          error:
            'Impossible de calculer l’itinéraire depuis ce lieu de départ. Vérifiez le nom de la ville.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey, intermediatesKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((polyline) => polyline.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  // Re-fit bounds when user toggles between full route and crag-only zoom
  useEffect(() => {
    if (!map || !coreLib || zoomTrigger === 0) return;

    if (zoomTarget === 'full' && fullViewportRef.current) {
      map.fitBounds(fullViewportRef.current, 48);
      return;
    }

    if (zoomTarget === 'spot') {
      const spotPins = pins.filter((pin) => !pin.isDeparture);
      if (spotPins.length === 0) return;
      const bounds = new coreLib.LatLngBounds();
      spotPins.forEach((pin) => bounds.extend(pin.position));
      map.fitBounds(bounds, 64);
    }
  }, [map, coreLib, zoomTarget, zoomTrigger, pins]);

  // Pan to selected step marker when user clicks a step in the timeline
  useEffect(() => {
    if (!map || !selectedStepId) return;
    const match = pins.find((pin) => pin.id === selectedStepId);
    if (match) {
      map.panTo(match.position);
      const currentZoom = map.getZoom() ?? 10;
      if (currentZoom < 12) {
        map.setZoom(12);
      }
    }
  }, [map, selectedStepId, pins]);

  const activePin = useMemo(
    () => pins.find((pin) => pin.id === selectedStepId) ?? null,
    [pins, selectedStepId]
  );

  return (
    <>
      {pins.map((pin) => {
        const isSelected = pin.id === selectedStepId;
        return (
          <AdvancedMarker
            key={pin.id}
            position={pin.position}
            title={pin.title}
            zIndex={isSelected ? 30 : pin.isDeparture ? 20 : 10}
            onClick={() => onSelectStep(isSelected ? null : pin.id)}
          >
            <div
              className={`flex items-center justify-center rounded-full font-mono text-xs font-bold shadow-md transition-transform duration-150 ${
                pin.isDeparture
                  ? 'w-9 h-9 bg-zinc-950 text-amber-400 border-2 border-white'
                  : isSelected
                    ? 'w-10 h-10 bg-amber-500 text-zinc-950 border-2 border-white scale-110'
                    : 'w-8 h-8 bg-amber-500 text-zinc-950 border-2 border-white'
              }`}
            >
              {pin.label}
            </div>
          </AdvancedMarker>
        );
      })}

      {activePin && (
        <InfoWindow
          position={activePin.position}
          onCloseClick={() => onSelectStep(null)}
        >
          <div className="max-w-[220px] p-1 text-zinc-950">
            <p className="text-xs font-medium text-amber-700">
              {activePin.subtitle}
            </p>
            <p className="text-sm font-semibold mt-0.5 leading-snug">
              {activePin.title}
            </p>
            {activePin.costLabel && (
              <p className="font-mono text-xs text-zinc-600 mt-1 tabular-nums">
                {activePin.costLabel}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function ItineraryRouteMap({
  departureLabel,
  departureLocation,
  destinationName,
  daySteps,
  selectedStepId,
  onSelectStep,
  hasMapsKey,
  isDarkTheme,
}: ItineraryRouteMapProps) {
  const [summary, setSummary] = useState<RouteSummary | null>(null);
  const [status, setStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });
  const [zoomTarget, setZoomTarget] = useState<'full' | 'spot'>('full');
  const [zoomTrigger, setZoomTrigger] = useState(0);
  const [fullPulse, setFullPulse] = useState(0);
  const [spotPulse, setSpotPulse] = useState(0);

  const originEndpoint: string | google.maps.LatLngLiteral =
    departureLocation ?? departureLabel.trim();

  const stepQueries = useMemo(
    () => daySteps.map((step) => step.mapQuery).filter(Boolean),
    [daySteps]
  );

  const routeDestination =
    stepQueries[stepQueries.length - 1] ?? destinationName;
  const routeIntermediates =
    stepQueries.length > 1 ? stepQueries.slice(0, -1) : [];

  if (!hasMapsKey) {
    return (
      <div className="p-6 rounded-2xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-600 dark:text-zinc-400">
        Carte Google Maps non configurée. Ajoutez une clé API valide pour afficher l’itinéraire.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
            Trajet depuis {departureLabel || 'votre départ'} vers {destinationName}
          </p>
          {status.loading ? (
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Calcul de l’itinéraire…
            </p>
          ) : summary ? (
            <p className="font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums flex flex-wrap items-center gap-x-2">
              <span>{formatDistance(summary.approachDistanceMeters)}</span>
              <span aria-hidden="true" className="text-zinc-400">
                ·
              </span>
              <span className="text-amber-700 dark:text-amber-400">
                {formatDuration(summary.approachDurationMillis)} de route
              </span>
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFullPulse((count) => count + 1);
              setZoomTarget('full');
              setZoomTrigger((count) => count + 1);
            }}
            className={`group min-h-[48px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all duration-200 ease-tactile hover:scale-[1.02] hover:brightness-105 active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
              zoomTarget === 'full'
                ? 'bg-amber-500 text-zinc-950 font-semibold'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            <span
              key={fullPulse}
              className={fullPulse > 0 ? 'animate-icon-pop' : ''}
            >
              <RouteIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
            <span>Trajet complet</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSpotPulse((count) => count + 1);
              setZoomTarget('spot');
              setZoomTrigger((count) => count + 1);
            }}
            className={`group min-h-[48px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all duration-200 ease-tactile hover:scale-[1.02] hover:brightness-105 active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
              zoomTarget === 'spot'
                ? 'bg-amber-500 text-zinc-950 font-semibold'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            <span
              key={spotPulse}
              className={spotPulse > 0 ? 'animate-icon-pop' : ''}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
            <span>Zoom spot</span>
          </button>
        </div>
      </div>

      {status.error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{status.error}</span>
        </div>
      )}

      <div className="relative h-[320px] sm:h-[400px] w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
        <GoogleMap
          defaultCenter={{ lat: 46.2276, lng: 2.2137 }}
          defaultZoom={5}
          mapId="DEMO_MAP_ID"
          colorScheme={isDarkTheme ? 'DARK' : 'LIGHT'}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="w-full h-full"
        >
          <RouteOverlay
            origin={originEndpoint}
            destination={routeDestination}
            intermediates={routeIntermediates}
            departureLabel={departureLabel}
            daySteps={daySteps}
            selectedStepId={selectedStepId}
            zoomTarget={zoomTarget}
            zoomTrigger={zoomTrigger}
            onSelectStep={onSelectStep}
            onSummaryChange={setSummary}
            onStatusChange={setStatus}
          />
        </GoogleMap>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
        <Navigation className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
        <span>
          Touchez un repère sur la carte ou une étape ci-dessous pour la localiser.
        </span>
      </p>
    </div>
  );
}
