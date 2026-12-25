import { createFileRoute } from "@tanstack/react-router";
import { ArticleTemplate } from "@/components/site/ArticleTemplate";
import { loadPost, postHead } from "@/lib/post-route";

export const Route = createFileRoute("/articles/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => loadPost(context.queryClient, "articles", params.slug),
  head: ({ matches, loaderData }) => postHead(matches, loaderData?.post),
  component: PostPage,
});

function PostPage() {
  const { post } = Route.useLoaderData();
  return <ArticleTemplate post={post} />;
}
