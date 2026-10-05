import { createFileRoute } from "@tanstack/react-router";
import { processStripeEvent, type StripeEvent } from "@/lib/billing.server";
import { jsonError } from "@/lib/request-auth.server";
import { verifyStripeSignature } from "@/lib/stripe.server";

export const Route = createFileRoute("/api/public/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const contentLength = Number(request.headers.get("content-length") || 0);
          if (contentLength > 1_048_576) {
            return Response.json({ error: "Webhook payload is too large" }, { status: 413 });
          }
          const rawBody = await request.text();
          if (rawBody.length > 1_048_576) {
            return Response.json({ error: "Webhook payload is too large" }, { status: 413 });
          }
          await verifyStripeSignature(rawBody, request.headers.get("stripe-signature"));
          const event = JSON.parse(rawBody) as StripeEvent;
          if (
            !event.id ||
            !event.type ||
            typeof event.livemode !== "boolean" ||
            !event.data?.object
          ) {
            return Response.json({ error: "Invalid Stripe event" }, { status: 400 });
          }
          const result = await processStripeEvent(event);
          return Response.json({ received: true, duplicate: result.duplicate });
        } catch (error) {
          return jsonError(error);
        }
      },
    },
  },
});
