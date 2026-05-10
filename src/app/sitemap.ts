import type { MetadataRoute } from "next";

function baseUrl(): string {
  return process.env.NEXTAUTH_URL || "http://localhost:3020";
}

export default function sitemap(): MetadataRoute.Sitemap {
  const root = baseUrl();
  const now = new Date();

  return [
    {
      url: root,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1
    },
    {
      url: `${root}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4
    },
    {
      url: `${root}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4
    },
    {
      url: `${root}/ios-shortcut-guide`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7
    }
  ];
}
