"use client";

import { useMemo, useState } from "react";

import {
  LocationSelectorWeb,
  type LocationOption,
  type SelectedLocation,
} from "@/components/maps/location-selector.web";
import { RouteMap } from "@/components/maps/route-map";
import { useCurrentLocation } from "@/features/location/use-current-location.web";
import { useLocationPreference } from "@/features/location/use-location-preference.web";

import { builderInputClass } from "./native-route-builder-state";

type SelectionMode = "origin" | "destination" | null;

function ManualCoordinates({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SelectedLocation;
  onChange(value: SelectedLocation): void;
}) {
  const [longitude, setLongitude] = useState(
    value.coordinates?.[0].toString() ?? "",
  );
  const [latitude, setLatitude] = useState(
    value.coordinates?.[1].toString() ?? "",
  );

  return (
    <details className="mt-3 rounded-lg border border-[var(--line)] bg-white p-3">
      <summary className="cursor-pointer text-xs font-black text-[var(--navy)]">
        Advanced: enter coordinates manually for {label.toLocaleLowerCase("en")}
      </summary>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-xs font-bold">
          Longitude
          <input
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            inputMode="decimal"
            className={builderInputClass}
          />
        </label>
        <label className="text-xs font-bold">
          Latitude
          <input
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            inputMode="decimal"
            className={builderInputClass}
          />
        </label>
      </div>
      <button
        type="button"
        onClick={() => {
          const lng = Number(longitude);
          const lat = Number(latitude);
          if (
            Number.isFinite(lng) &&
            Number.isFinite(lat) &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          ) {
            onChange({ ...value, coordinates: [lng, lat], placeId: null });
          }
        }}
        className="mt-3 min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black hover:border-[var(--navy)]"
      >
        Use coordinates
      </button>
    </details>
  );
}

export function NativeRouteLocationStepWeb({
  origin,
  destination,
  options,
  onOriginChange,
  onDestinationChange,
  originFromGeolocation,
  onOriginSourceChange,
}: {
  origin: SelectedLocation;
  destination: SelectedLocation;
  options: LocationOption[];
  onOriginChange(value: SelectedLocation): void;
  onDestinationChange(value: SelectedLocation): void;
  originFromGeolocation: boolean;
  onOriginSourceChange(source: "geolocation" | "other"): void;
}) {
  const [selectionMode, setSelectionMode] = useState<SelectionMode>(null);
  const [selectionSnapshot, setSelectionSnapshot] =
    useState<SelectedLocation | null>(null);
  const currentLocation = useCurrentLocation();
  const locationPreference = useLocationPreference();

  const updateOrigin = (
    value: SelectedLocation,
    source: "geolocation" | "other" = "other",
  ) => {
    onOriginSourceChange(source);
    onOriginChange(value);
  };

  const mapPoints = useMemo(
    () =>
      [
        origin.coordinates
          ? {
              id: "native-origin",
              label: origin.label || "Origin label required",
              coordinates: origin.coordinates,
              kind: "origin" as const,
              behavior: "stop" as const,
            }
          : null,
        destination.coordinates
          ? {
              id: "native-destination",
              label: destination.label || "Destination label required",
              coordinates: destination.coordinates,
              kind: "destination" as const,
              behavior: "stop" as const,
            }
          : null,
      ].filter((point) => point !== null),
    [
      destination.coordinates,
      destination.label,
      origin.coordinates,
      origin.label,
    ],
  );

  const beginSelection = (mode: Exclude<SelectionMode, null>) => {
    setSelectionMode(mode);
    setSelectionSnapshot(mode === "origin" ? origin : destination);
  };

  const setSelectedCoordinate = (coordinates: [number, number]) => {
    if (selectionMode === "origin") {
      updateOrigin({ ...origin, coordinates, placeId: null });
    }
    if (selectionMode === "destination") {
      onDestinationChange({ ...destination, coordinates, placeId: null });
    }
  };

  const cancelSelection = () => {
    if (selectionSnapshot && selectionMode === "origin") {
      onOriginChange(selectionSnapshot);
    }
    if (selectionSnapshot && selectionMode === "destination") {
      onDestinationChange(selectionSnapshot);
    }
    setSelectionMode(null);
    setSelectionSnapshot(null);
  };

  const activeLocation =
    selectionMode === "origin"
      ? origin
      : selectionMode === "destination"
        ? destination
        : null;

  return (
    <div className="mt-7">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <LocationSelectorWeb
            label="Origin"
            name="native-origin"
            value={origin}
            options={options}
            placeholder="Search or enter an origin label"
            preserveCoordinatesOnLabelEdit
            onChange={updateOrigin}
          />
          <button
            type="button"
            disabled={currentLocation.status === "loading"}
            onClick={async () => {
              const location = await currentLocation.request();
              if (!location) return;
              locationPreference.enable();
              updateOrigin(
                {
                  label: "Current location",
                  placeId: null,
                  coordinates: location.coordinates,
                },
                "geolocation",
              );
            }}
            className="mt-3 min-h-11 w-full rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white disabled:opacity-50"
          >
            {currentLocation.status === "loading"
              ? "Finding current location…"
              : "Use my current location as origin"}
          </button>
          {currentLocation.location || currentLocation.error ? (
            <div role="status" aria-live="polite">
              {currentLocation.location ? (
                <p className="mt-2 text-xs font-bold text-[var(--ink-soft)]">
                  Accuracy: approximately{" "}
                  {Math.round(currentLocation.location.accuracyMeters)} m. You
                  can rename or move this origin.
                </p>
              ) : null}
              {currentLocation.error ? (
                <p className="mt-2 text-xs font-bold text-[var(--crimson-dark)]">
                  {currentLocation.error}
                </p>
              ) : null}
            </div>
          ) : null}
          {originFromGeolocation ? (
            <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
              <strong>Privacy review:</strong> Publishing this route may reveal
              this exact origin point. Move it to a public stop, road, or
              landmark before publishing.
            </div>
          ) : null}
          <button
            type="button"
            aria-pressed={selectionMode === "origin"}
            onClick={() => beginSelection("origin")}
            className="mt-3 min-h-11 w-full rounded-lg border border-[var(--green)] bg-[var(--green-soft)] px-4 text-sm font-black text-[var(--green)]"
          >
            Pick origin on map
          </button>
          <ManualCoordinates
            label="Origin"
            value={origin}
            onChange={updateOrigin}
          />
        </div>
        <div>
          <LocationSelectorWeb
            label="Destination"
            name="native-destination"
            value={destination}
            options={options}
            placeholder="Search or enter a destination label"
            preserveCoordinatesOnLabelEdit
            onChange={onDestinationChange}
          />
          <button
            type="button"
            aria-pressed={selectionMode === "destination"}
            onClick={() => beginSelection("destination")}
            className="mt-3 min-h-11 w-full rounded-lg border border-[var(--crimson)] bg-red-50 px-4 text-sm font-black text-[var(--crimson-dark)]"
          >
            Pick destination on map
          </button>
          <ManualCoordinates
            label="Destination"
            value={destination}
            onChange={onDestinationChange}
          />
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3 sm:p-4">
        <p className="text-sm font-black" role="status" aria-live="polite">
          {selectionMode
            ? `Setting ${selectionMode}. Click or tap the map, then refine the marker or label.`
            : "Choose Pick origin on map or Pick destination on map to begin."}
        </p>
        <div className="mt-3">
          <RouteMap
            routes={[
              {
                id: "native-location-selection",
                name: "Native Route endpoints",
                color: "#34506F",
                points: mapPoints,
                path: null,
                pathSource: null,
                isCommunityRoute: true,
              },
            ]}
            label="Select Native Route origin and destination"
            className="min-h-[20rem]"
            showRoadGuidanceStatus={false}
            selectedRouteId="native-location-selection"
            editable={selectionMode !== null}
            {...(selectionMode
              ? {
                  onAddPoint: (coordinate: [number, number]) =>
                    setSelectedCoordinate(coordinate),
                }
              : {})}
            onMovePoint={(pointId, coordinate) => {
              if (pointId === "native-origin") {
                updateOrigin({
                  ...origin,
                  coordinates: coordinate,
                  placeId: null,
                });
              }
              if (pointId === "native-destination") {
                onDestinationChange({
                  ...destination,
                  coordinates: coordinate,
                  placeId: null,
                });
              }
            }}
          />
        </div>

        {selectionMode ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={
                !activeLocation?.coordinates || !activeLocation.label.trim()
              }
              onClick={() => {
                setSelectionMode(null);
                setSelectionSnapshot(null);
              }}
              className="min-h-11 rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white disabled:opacity-45"
            >
              Confirm {selectionMode}
            </button>
            <button
              type="button"
              onClick={cancelSelection}
              className="min-h-11 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-black"
            >
              Cancel map selection
            </button>
          </div>
        ) : null}

        <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
          <div className="rounded-lg bg-white p-3">
            <dt className="font-black text-[var(--green)]">Origin</dt>
            <dd className="mt-1 text-[var(--ink-soft)]">
              {origin.coordinates
                ? `${origin.label || "Label required"} · ${origin.coordinates[1].toFixed(6)}, ${origin.coordinates[0].toFixed(6)}`
                : "Not selected"}
            </dd>
          </div>
          <div className="rounded-lg bg-white p-3">
            <dt className="font-black text-[var(--crimson-dark)]">
              Destination
            </dt>
            <dd className="mt-1 text-[var(--ink-soft)]">
              {destination.coordinates
                ? `${destination.label || "Label required"} · ${destination.coordinates[1].toFixed(6)}, ${destination.coordinates[0].toFixed(6)}`
                : "Not selected"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
