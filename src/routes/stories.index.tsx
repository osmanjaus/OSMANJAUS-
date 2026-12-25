import { createFileRoute } from "@tanstack/react-router";
import { SectionIndex } from "@/components/site/SectionIndex";
import { loadSection, sectionHead, validateSectionSearch } from "@/lib/section-route";

export const Route = createFileRoute("/stories/")({
  staticData: { sitemap: true },
  validateSearch: validateSectionSearch,
  loader: ({ context }) => loadSection(context.queryClient, "stories"),
  head: ({ matches, loaderData }) =>
    sectionHead("stories", matches, loaderData?.items, "Stories — Love, Life and Hope",
      "Short stories from Osmanjaus about love and longing, solitude and life lessons, and the hope that carries us into tomorrow."),
  component: Page,
});

function Page() {
  const { category } = Route.useSearch();
  return <SectionIndex section="stories" category={category} />;
}
