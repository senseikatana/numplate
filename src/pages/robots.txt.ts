import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  const sitemap = site ? new URL("sitemap-index.xml", site).href : "";

  return new Response(
    `User-agent: *
Allow: /

Sitemap: ${sitemap}
`.trim(),
    {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    },
  );
};
