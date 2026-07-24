export function LocationPrivacyPanel() {
  return (
    <aside className="rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] p-4 text-sm leading-6 text-[var(--ink-soft)]">
      <strong className="text-[var(--ink)]">Location privacy</strong>
      <p className="mt-1">
        Location is used only while this feature is active. MGM does not save
        your movement history. A configured routing provider may receive the
        current point when calculating temporary road guidance.
      </p>
    </aside>
  );
}
