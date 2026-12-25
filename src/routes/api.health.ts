import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/health")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { status: "ok", service: "osmanjaus" },
          { headers: { "Cache-Control": "no-store" } },
        ),
    },
  },
});
