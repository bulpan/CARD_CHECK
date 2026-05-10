import type { MetadataRoute } from "next";

function baseUrl(): string {
  return process.env.NEXTAUTH_URL || "http://localhost:3020";
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/terms", "/privacy"],
        disallow: ["/app", "/api"]
      }
    ],
    sitemap: `${baseUrl()}/sitemap.xml`
  };
}

