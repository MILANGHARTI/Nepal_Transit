"use client";

import { useState } from "react";

import {
  LocationSelectorWeb,
  type LocationOption,
  type SelectedLocation,
} from "@/components/maps/location-selector.web";

import { builderInputClass } from "./native-route-builder-state";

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
        Enter {label.toLocaleLowerCase("en")} coordinates manually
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
            onChange({ ...value, coordinates: [lng, lat] });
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
}: {
  origin: SelectedLocation;
  destination: SelectedLocation;
  options: LocationOption[];
  onOriginChange(value: SelectedLocation): void;
  onDestinationChange(value: SelectedLocation): void;
}) {
  return (
    <div className="mt-7 grid gap-6 md:grid-cols-2">
      <div>
        <LocationSelectorWeb
          label="Origin"
          name="native-origin"
          value={origin}
          options={options}
          placeholder="Choose or enter an origin"
          onChange={onOriginChange}
        />
        <ManualCoordinates
          label="Origin"
          value={origin}
          onChange={onOriginChange}
        />
      </div>
      <div>
        <LocationSelectorWeb
          label="Destination"
          name="native-destination"
          value={destination}
          options={options}
          placeholder="Choose or enter a destination"
          onChange={onDestinationChange}
        />
        <ManualCoordinates
          label="Destination"
          value={destination}
          onChange={onDestinationChange}
        />
      </div>
    </div>
  );
}
