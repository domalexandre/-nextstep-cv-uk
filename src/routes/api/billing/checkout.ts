import { createFileRoute } from "@tanstack/react-router";
import type { PaidProductId } from "@/config/stripe-prices.server";
import { createCheckoutSession } from "@/lib/billing.server";
import { authenticateRequest, HttpError, jsonError } from "@/lib/request-auth.server";
import { assertCheckoutPaymentsEnabled } from "@/lib/stripe.server";

const paidProducts = new Set<PaidProductId>(["single_cv", "pro", "lifetime"]);

export const Route = createFileRoute("/api/billing/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          // In production this guard runs before authentication, database access,
          // or any Stripe request. Preview and local environments remain usable
          // for test-mode validation while live payments are deliberately paused.
          assertCheckoutPaymentsEnabled();
          const user = await authenticateRequest(request);
          const contentLength = Number(request.headers.get("content-length") || 0);
          if (contentLength > 4_096) throw new HttpError(413, "Request is too large");
          const body = (await request.json()) as { product?: unknown; resumeId?: unknown };
          if (
            typeof body.product !== "string" ||
            !paidProducts.has(body.product as PaidProductId)
          ) {
            throw new HttpError(400, "Choose a valid plan");
          }
          if (body.resumeId !== undefined && typeof body.resumeId !== "string") {
            throw new HttpError(400, "Invalid CV");
          }
          const result = await createCheckoutSession(request, user, {
            product: body.product as PaidProductId,
            ...(typeof body.resumeId === "string" ? { resumeId: body.resumeId } : {}),
          });
          return Response.json(result, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          return jsonError(error);
        }
      },
    },
  },
});
