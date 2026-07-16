export function DemoDataWarning() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-[var(--amber-soft)] p-4 text-sm leading-6 text-amber-950">
      <span aria-hidden="true" className="mt-0.5 font-black">
        !
      </span>
      <p>
        <strong>Demonstration data only.</strong> MGM is not an official
        transportation authority.
      </p>
    </div>
  );
}
