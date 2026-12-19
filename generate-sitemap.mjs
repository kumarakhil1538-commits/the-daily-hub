
import { writeFile } from "node:fs/promises";

const PROJECT_ID = "the-daily-hub-6391f";

const BASE_URL =
  "https://kumarakhil1538-commits.github.io/the-daily-hub";

const staticPages = [
  "",
  "about.html",
  "contact.html",
  "disclaimer.html",
  "privacy-policy.html",
  "terms.html"
];

async function generateSitemap() {
  const endpoint =
    `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "articles" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "status" },
            op: "EQUAL",
            value: { stringValue: "published" }
          }
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error(
      `Firestore request failed: ${response.status}`
    );
  }

  const results = await response.json();

  const articleIds = results
    .filter(item => item.document)
    .map(item => item.document.name.split("/").pop());

  const urls = [
    ...staticPages.map(page => `${BASE_URL}/${page}`),
    ...articleIds.map(
      id => `${BASE_URL}/article.html?id=${encodeURIComponent(id)}`
    )
  ];

  const xmlUrls = urls.map(url => `
  <url>
    <loc>${url.replaceAll("&", "&amp;")}</loc>
  </url>`).join("");

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlUrls}
</urlset>`;

  await writeFile("sitemap.xml", sitemap, "utf8");

  console.log(`Sitemap generated: ${urls.length} URLs`);
}

generateSitemap().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
