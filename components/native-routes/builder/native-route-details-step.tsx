import { builderInputClass } from "./native-route-builder-state";

export interface NativeRouteDetailsValue {
  estimatedDurationMinutes: string;
  estimatedCostNpr: string;
  longJourney: boolean;
  bestTravelTime: string;
  accessibilityInfo: string;
  trafficWarning: string;
  roadConditionWarning: string;
  localTip: string;
  description: string;
}

type TextDetailKey = Exclude<
  keyof NativeRouteDetailsValue,
  "estimatedDurationMinutes" | "estimatedCostNpr" | "longJourney"
>;

const optionalFields: Array<{
  key: TextDetailKey;
  label: string;
  maximum: number;
}> = [
  { key: "bestTravelTime", label: "Best travel time", maximum: 120 },
  {
    key: "accessibilityInfo",
    label: "Accessibility information",
    maximum: 300,
  },
  { key: "trafficWarning", label: "Traffic warning", maximum: 300 },
  {
    key: "roadConditionWarning",
    label: "Road-condition warning",
    maximum: 300,
  },
  { key: "localTip", label: "Local tip", maximum: 300 },
  { key: "description", label: "Short description", maximum: 500 },
];

export function NativeRouteDetailsStep({
  value,
  onChange,
}: {
  value: NativeRouteDetailsValue;
  onChange(next: NativeRouteDetailsValue): void;
}) {
  return (
    <div className="mt-7 grid gap-5 sm:grid-cols-2">
      <label className="text-sm font-black">
        Estimated duration (minutes)
        <input
          value={value.estimatedDurationMinutes}
          onChange={(event) =>
            onChange({
              ...value,
              estimatedDurationMinutes: event.target.value,
            })
          }
          type="number"
          min="1"
          max="1440"
          className={builderInputClass}
        />
      </label>
      <label className="text-sm font-black">
        Estimated cost or fare (NPR)
        <input
          value={value.estimatedCostNpr}
          onChange={(event) =>
            onChange({ ...value, estimatedCostNpr: event.target.value })
          }
          type="number"
          min="0"
          className={builderInputClass}
        />
      </label>
      <label className="flex items-center gap-3 rounded-lg bg-[var(--canvas)] p-4 text-sm font-bold sm:col-span-2">
        <input
          type="checkbox"
          checked={value.longJourney}
          onChange={(event) =>
            onChange({ ...value, longJourney: event.target.checked })
          }
        />
        This is intentionally a long journey over 180 minutes.
      </label>
      {optionalFields.map(({ key, label, maximum }) => (
        <label key={key} className="text-sm font-black">
          {label} <span className="font-normal">(optional)</span>
          <textarea
            value={value[key]}
            onChange={(event) =>
              onChange({ ...value, [key]: event.target.value })
            }
            maxLength={maximum}
            rows={3}
            className={builderInputClass}
          />
        </label>
      ))}
    </div>
  );
}
