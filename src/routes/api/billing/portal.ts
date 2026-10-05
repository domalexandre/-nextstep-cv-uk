import { createFileRoute } from "@tanstack/react-router";
import { createPortalSession } from "@/lib/billing.server";
import { authenticateRequest, jsonError } from "@/lib/request-auth.server";

export const Route = createFileRoute("/api/billing/portal")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await authenticateRequest(request);
          const result = await createPortalSession(request, user.id);
          return Response.json(result, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          return jsonError(error);
        }
      },
    },
  },
});
