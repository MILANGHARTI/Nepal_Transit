"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import type { NativeRouteCoordinate } from "@/features/native-routes/schema";

import { browserGoogleMapsConfiguration } from "./map-config";
import { loadGooglePlacesLibrary } from "./google-maps-loader.web";

export interface SelectedLocation {
  label: string;
  placeId: string | null;
  coordinates: NativeRouteCoordinate | null;
}

export interface LocationOption extends SelectedLocation {
  id: string;
}

type LocationSelectorProps = {
  label: string;
  name: string;
  value: SelectedLocation;
  options: LocationOption[];
  placeholder: string;
  onChange(value: SelectedLocation): void;
};

type PlaceSelectEvent = Event & {
  placePrediction: google.maps.places.PlacePrediction;
};

const emptyLocation: SelectedLocation = {
  label: "",
  placeId: null,
  coordinates: null,
};

export function LocationSelectorWeb({
  label,
  name,
  value,
  options,
  placeholder,
  onChange,
}: LocationSelectorProps) {
  const listId = useId();
  const googleHostRef = useRef<HTMLDivElement>(null);
  const autocompleteRef =
    useRef<google.maps.places.PlaceAutocompleteElement | null>(null);
  const configuration = useMemo(() => browserGoogleMapsConfiguration(), []);
  const [googleState, setGoogleState] = useState<
    "idle" | "loading" | "ready" | "failed"
  >("idle");

  useEffect(() => {
    if (configuration.state !== "ready") return;
    const host = googleHostRef.current;
    if (!host) return;
    let active = true;
    setGoogleState("loading");

    void loadGooglePlacesLibrary(configuration.apiKey, configuration.mapId)
      .then(({ PlaceAutocompleteElement }) => {
        if (!active) return;
        const autocomplete = new PlaceAutocompleteElement({});
        autocomplete.name = name;
        autocomplete.placeholder = placeholder;
        autocomplete.requestedRegion = "NP";
        autocomplete.locationBias = {
          center: { lat: 27.695, lng: 85.324 },
          radius: 35_000,
        };
        autocomplete.value = value.label;
        autocomplete.setAttribute("aria-label", label);
        autocomplete.className = "mgm-place-autocomplete";
        const select = async (event: Event) => {
          const prediction = (event as PlaceSelectEvent).placePrediction;
          const place = prediction.toPlace();
          await place.fetchFields({
            fields: ["id", "displayName", "formattedAddress", "location"],
          });
          if (!active) return;
          const location = place.location;
          onChange({
            label:
              place.displayName ??
              place.formattedAddress ??
              prediction.text.toString(),
            placeId: place.id ?? null,
            coordinates: location ? [location.lng(), location.lat()] : null,
          });
        };
        autocomplete.addEventListener("gmp-select", select);
        host.replaceChildren(autocomplete);
        autocompleteRef.current = autocomplete;
        setGoogleState("ready");
      })
      .catch(() => {
        if (active) setGoogleState("failed");
      });

    return () => {
      active = false;
      autocompleteRef.current = null;
      host.replaceChildren();
    };
  }, [configuration, label, name, onChange, placeholder, value.label]);

  const googleReady =
    configuration.state === "ready" && googleState !== "failed";

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={googleReady ? undefined : name}
          className="text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase"
        >
          {label}
        </label>
        {value.label ? (
          <button
            type="button"
            onClick={() => {
              if (autocompleteRef.current) autocompleteRef.current.value = "";
              onChange(emptyLocation);
            }}
            className="rounded px-2 py-1 text-xs font-bold text-[var(--crimson-dark)] hover:bg-red-50"
          >
            Clear
          </button>
        ) : null}
      </div>

      {googleReady ? (
        <div className="relative mt-2">
          <div ref={googleHostRef} />
          {googleState === "loading" ? (
            <p role="status" className="mt-2 text-xs text-[var(--ink-soft)]">
              Loading Google place search…
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <input
            id={name}
            name={name}
            list={listId}
            value={value.label}
            placeholder={placeholder}
            maxLength={140}
            onChange={(event) => {
              const labelValue = event.target.value;
              const match = options.find(
                (option) =>
                  option.label.toLocaleLowerCase("en") ===
                  labelValue.trim().toLocaleLowerCase("en"),
              );
              onChange(
                match
                  ? {
                      label: match.label,
                      placeId: match.placeId,
                      coordinates: match.coordinates,
                    }
                  : {
                      label: labelValue,
                      placeId: null,
                      coordinates: null,
                    },
              );
            }}
            className="mt-2 min-h-12 w-full rounded-lg border border-[var(--line)] bg-white px-4 text-base font-medium text-[var(--ink)] placeholder:font-normal focus:border-[var(--navy)] focus:outline-none"
          />
          <datalist id={listId}>
            {options.map((option) => (
              <option key={option.id} value={option.label} />
            ))}
          </datalist>
          <p className="mt-2 text-xs leading-5 text-[var(--ink-soft)]">
            MGM route-name search is active. Choose a listed location for map
            coordinates, or add precise points in the Native Route builder.
          </p>
        </>
      )}

      {value.label && !value.coordinates ? (
        <p className="mt-2 text-xs font-bold text-[var(--amber)]">
          Select a suggested place or add its exact point on the map before
          publication.
        </p>
      ) : null}
    </div>
  );
}
