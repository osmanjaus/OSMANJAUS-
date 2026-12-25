import { createFileRoute } from "@tanstack/react-router";
import { PostEditor } from "@/components/dashboard/PostEditor";

export const Route = createFileRoute("/_authenticated/dashboard/new")({
  staticData: { sitemap: false },
  component: () => <PostEditor />,
});
