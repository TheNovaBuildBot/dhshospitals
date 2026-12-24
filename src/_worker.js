// NOTE: having _worker.js at the site root puts Cloudflare Pages in
// "Advanced Mode" — the platform's automatic src/_redirects handling is
// bypassed for every request, so any 301s needed by the site must be
// applied explicitly here before falling through to static asset serving.
const PAGE_REDIRECTS = {
  "/departments/icu": "/departments/icu-critical-care/",
  "/departments/icu/": "/departments/icu-critical-care/",
  "/orthopedic-hospital-ahmedabad": "/orthopedic-care-ahmedabad/",
  "/orthopedic-hospital-ahmedabad/": "/orthopedic-care-ahmedabad/",
  "/blog/knee-replacement-cost-ahmedabad": "/cost-insurance-guide-knee-replacement-ahmedabad/",
  "/blog/knee-replacement-cost-ahmedabad/": "/cost-insurance-guide-knee-replacement-ahmedabad/"
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Redirect the apex domain to the canonical www host, preserving path and query.
    if (url.hostname === "dhshospitals.com") {
      url.hostname = "www.dhshospitals.com";
      return Response.redirect(url.toString(), 301);
    }

    const target = PAGE_REDIRECTS[url.pathname];
    if (target) {
      url.pathname = target;
      return Response.redirect(url.toString(), 301);
    }

    // Keep the staging *.pages.dev deployment out of search/AI indexes so
    // citations and ranking signals resolve to the production www domain
    // instead of leaking to the preview URL.
    if (url.hostname.endsWith(".pages.dev")) {
      if (url.pathname === "/robots.txt") {
        return new Response("User-agent: *\nDisallow: /\n", {
          headers: { "content-type": "text/plain; charset=utf-8" }
        });
      }

      const assetResponse = await env.ASSETS.fetch(request);
      const headers = new Headers(assetResponse.headers);
      headers.set("X-Robots-Tag", "noindex, nofollow");

      const contentType = headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        return new HTMLRewriter()
          .on("head", {
            element(el) {
              el.append('<meta name="robots" content="noindex, nofollow">', { html: true });
            }
          })
          .transform(new Response(assetResponse.body, { status: assetResponse.status, headers }));
      }

      return new Response(assetResponse.body, { status: assetResponse.status, headers });
    }

    return env.ASSETS.fetch(request);
  }
};
