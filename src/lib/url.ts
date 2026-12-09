import "server-only";
import { headers } from "next/headers";

/**
 * The public origin people reach the app at, e.g. https://santa.example.com.
 * APP_URL wins when set; otherwise it comes from the request (the reverse proxy's
 * X-Forwarded-* headers), so share links and og:image URLs never point at localhost.
 */
export async function getBaseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host")?.split(",")[0].trim() ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto")?.split(",")[0].trim() ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
