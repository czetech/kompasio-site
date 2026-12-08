/**
 * URL of one step of a guide journey.
 *
 * Step 0 lives at `/zivotne-situacie/<slug>`, every other step at
 * `/zivotne-situacie/<slug>/<index>`. Shared by the page that generates the
 * routes and by the client components that link between steps.
 */
export const journeyStepPath = (journeySlug: string, stepIndex: number) =>
  stepIndex
    ? `/zivotne-situacie/${journeySlug}/${stepIndex}`
    : `/zivotne-situacie/${journeySlug}`;
