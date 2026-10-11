import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { authenticateRequest, HttpError, jsonError } from "@/lib/request-auth.server";

const DELETE_LIMIT = 3;
const DELETE_WINDOW_MS = 60_000;
const attempts = new Map<string, { count: number; resetsAt: number }>();

function enforceDeleteRateLimit(userId: string) {
  const now = Date.now();
  const current = attempts.get(userId);

  if (!current || current.resetsAt <= now) {
    attempts.set(userId, { count: 1, resetsAt: now + DELETE_WINDOW_MS });
    return;
  }

  if (current.count >= DELETE_LIMIT) {
    throw new HttpError(429, "Too many attempts. Please wait a minute and try again.");
  }

  current.count += 1;
}

export const Route = createFileRoute("/api/account/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await authenticateRequest(request);
          enforceDeleteRateLimit(user.id);

          // The target is always derived from the verified access token. Any body,
          // query-string or URL value supplied by the caller is deliberately ignored.
          const { error } = await supabaseAdmin.auth.admin.deleteUser(user.id);
          if (error) throw error;

          attempts.delete(user.id);
          return new Response(null, {
            status: 204,
            headers: { "Cache-Control": "no-store" },
          });
        } catch (error) {
          return jsonError(error);
        }
      },
    },
  },
});
