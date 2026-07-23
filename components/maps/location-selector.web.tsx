"use client";

import { useId } from "react";

import type { NativeRouteCoordinate } from "@/features/native-routes/schema";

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
  preserveCoordinatesOnLabelEdit?: boolean;
  onChange(value: SelectedLocation): void;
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
  preserveCoordinatesOnLabelEdit = false,
  onChange,
}: LocationSelectorProps) {
  const listId = useId();

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={name}
          className="text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase"
        >
          {label}
        </label>
        {value.label ? (
          <button
            type="button"
            onClick={() => onChange(emptyLocation)}
            className="rounded px-2 py-1 text-xs font-bold text-[var(--crimson-dark)] hover:bg-red-50"
          >
            Clear
          </button>
        ) : null}
      </div>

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
                  coordinates: preserveCoordinatesOnLabelEdit
                    ? value.coordinates
                    : null,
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
        Search remains available for known MGM locations. You can also edit the
        label after picking a point on the shared map.
      </p>

      {value.label && !value.coordinates ? (
        <p className="mt-2 text-xs font-bold text-[var(--amber)]">
          Pick this location on the map or choose a suggested place to add its
          coordinates.
        </p>
      ) : null}
    </div>
  );
}
