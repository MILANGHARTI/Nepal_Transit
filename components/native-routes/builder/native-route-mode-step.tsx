import {
  travelModeIcons,
  travelModeLabels,
} from "@/features/native-routes/model";
import {
  travelModeSchema,
  type TravelMode,
} from "@/features/native-routes/schema";

export function NativeRouteModeStep({
  value,
  onChange,
}: {
  value: TravelMode | null;
  onChange(value: TravelMode): void;
}) {
  return (
    <fieldset className="mt-7">
      <legend className="text-lg font-black">
        How is this route travelled?
      </legend>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {travelModeSchema.options.map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={value === mode}
            onClick={() => onChange(mode)}
            className={`min-h-20 rounded-xl border p-4 text-left ${
              value === mode
                ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                : "border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--navy)]"
            }`}
          >
            <span className="text-xl font-black">{travelModeIcons[mode]}</span>
            <span className="mt-2 block text-sm font-black">
              {travelModeLabels[mode]}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
