import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PostEditor } from "@/components/dashboard/PostEditor";
import { writerPostQuery } from "@/lib/writer";

export const Route = createFileRoute("/_authenticated/dashboard/edit/$id")({
  staticData: { sitemap: false },
  loader: async ({ context, params }) => {
    const post = await context.queryClient.ensureQueryData(writerPostQuery(params.id));
    if (!post) throw notFound();
  },
  notFoundComponent: () => (
    <div className="rounded-2xl border border-border bg-card p-10 text-center">
      <p className="font-display text-2xl">This piece doesn't exist</p>
      <Link to="/dashboard" className="link-ink mt-3 inline-block text-lg text-brand">← Back to all pieces</Link>
    </div>
  ),
  component: EditPost,
});

function EditPost() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(writerPostQuery(id));
  // Remount when switching pieces so the form starts from the right values.
  return <PostEditor key={id} post={data} />;
}
