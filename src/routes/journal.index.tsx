import { createFileRoute } from "@tanstack/react-router";
import { SectionIndex } from "@/components/site/SectionIndex";
import { loadSection, sectionHead, validateSectionSearch } from "@/lib/section-route";

export const Route = createFileRoute("/journal/")({
  staticData: { sitemap: true },
  validateSearch: validateSectionSearch,
  loader: ({ context }) => loadSection(context.queryClient, "journal"),
  head: ({ matches, loaderData }) =>
    sectionHead("journal", matches, loaderData?.items, "Journal — Notes from the Writing Desk",
      "Journal entries from Osmanjaus: late-night notes, reflections on beginning again and the unfinished sentences of a writer's life."),
  component: Page,
});

function Page() {
  const { category } = Route.useSearch();
  return <SectionIndex section="journal" category={category} />;
}
