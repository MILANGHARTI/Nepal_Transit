import { ButtonLink } from "@/components/ui/button-link";

export default function NotFoundPage() {
  return (
    <main
      id="main-content"
      className="page-shell grid min-h-[65vh] place-items-center py-20 text-center"
    >
      <div>
        <p className="eyebrow">404 · Stop not found</p>
        <h1 className="display-type mt-6 text-5xl font-bold sm:text-6xl">
          This route is not on the map.
        </h1>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-[var(--ink-soft)]">
          The page may have moved, or the requested demonstration route does not
          exist.
        </p>
        <div className="mt-8">
          <ButtonLink href="/">Return home</ButtonLink>
        </div>
      </div>
    </main>
  );
}
