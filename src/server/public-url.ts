export function getPublicBaseUrl(request: Request): string {
  const configured = process.env.APP_URL || process.env.NEXTAUTH_URL;
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const proto = forwardedProto || (host?.includes("localhost") ? "http" : "https");
  const requestBaseUrl = host ? `${proto}://${host}` : null;

  if (requestBaseUrl && (!configured || configured.includes("localhost"))) {
    return requestBaseUrl;
  }

  return configured || requestBaseUrl || "http://localhost:3020";
}
