import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://personalrecordstracker.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/privacy", "/terms", "/llms.txt"],
        disallow: [
          "/api/",
          "/today",
          "/week",
          "/month",
          "/records",
          "/settings",
          "/forgot-password",
          "/auth/",
        ],
      },
      {
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Claude-Web",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
          "Amazonbot",
        ],
        allow: ["/", "/pricing", "/privacy", "/terms", "/llms.txt", "/.well-known/llms.txt"],
        disallow: ["/api/", "/today", "/week", "/month", "/records", "/settings"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
