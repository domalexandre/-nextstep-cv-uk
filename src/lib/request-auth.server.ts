import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export async function authenticateRequest(request: Request): Promise<User> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Sign in to continue");
  const token = header.slice("Bearer ".length).trim();
  if (!token) throw new HttpError(401, "Sign in to continue");

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Your session has expired. Sign in again.");
  return data.user;
}

export function jsonError(error: unknown) {
  const status =
    error instanceof HttpError
      ? error.status
      : typeof error === "object" && error && "status" in error && typeof error.status === "number"
        ? error.status
        : 500;
  const message =
    error instanceof Error && status < 500
      ? error.message
      : status === 503
        ? error instanceof Error
          ? error.message
          : "Service temporarily unavailable"
        : "Something went wrong. Please try again.";
  if (status >= 500) console.error(error);
  return Response.json({ error: message }, { status });
}
