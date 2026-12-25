import { createFileRoute } from "@tanstack/react-router";
import { SectionIndex } from "@/components/site/SectionIndex";
import { loadSection, sectionHead, validateSectionSearch } from "@/lib/section-route";

export const Route = createFileRoute("/poetry/")({
  staticData: { sitemap: true },
  validateSearch: validateSectionSearch,
  loader: ({ context }) => loadSection(context.queryClient, "poetry"),
  head: ({ matches, loaderData }) =>
    sectionHead("poetry", matches, loaderData?.items, "Poetry — Love Poems and Verses for Dreamers",
      "Original poetry from Osmanjaus: love poems, verses for dreamers and quiet, honest lines for the still hours."),
  component: Page,
});

function Page() {
  const { category } = Route.useSearch();
  return <SectionIndex section="poetry" category={category} />;
}
