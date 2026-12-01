# Md Umair — Interactive Portfolio

A responsive portfolio for DevOps, Cloud, SRE and Platform Engineering roles. Built with static HTML, CSS and JavaScript; no build step or runtime dependencies are required.

## Run locally

```sh
python3 -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080).

## Run with Docker

```sh
docker build -t umair-portfolio .
docker run --rm -p 8080:80 umair-portfolio
```

Or start the included Compose service with `docker compose up --build`; it is available at [http://localhost:1980](http://localhost:1980).

## Interactive features

- A light/dark theme button that follows the system preference until changed; the choice is saved in local storage when available.
- Project filters for open-source tools and cloud platform work, each project with a small animated scene.
- A copy-email button in the contact section.
- An animated, illustrative Kubernetes platform with traffic spike, node failure and release events.
- Conceptual, step-by-step architecture flow simulations.
- A fixed-command portfolio terminal. It does not provide shell access.

## Deployment

The live site is `https://mdumair.corecloudops.com/`, hosted on Vercel from the `main` branch of `umairmd385/mdumair`. Pushing to `main` is expected to redeploy it.

- Web Analytics must stay enabled in the Vercel project. `analytics.js` loads `/_vercel/insights/script.js`.
- To use another address, replace `https://mdumair.corecloudops.com/` in `index.html`, `robots.txt` and `sitemap.xml`.

## Content security policy

`vercel.json` and `nginx.conf` send the same Content-Security-Policy header. Keep the two in step.

- Put scripts and styles in files. Inline `<script>`, `<style>` and `style="..."` are blocked.
- `404.html` is the exception: its inline script and style are allowed by SHA-256 hash. After editing either block, update the hash in both configuration files.
- A new external service (font, image, script or API) must be added to the policy.

Hosts that ignore these files, such as GitHub Pages, serve the site without the policy.

## Other static hosts

Publish `index.html`, `404.html`, `style.css`, `app.js`, `infra.js`, `theme.js`, `analytics.js`, `portrait.webp`, `resume.pdf`, `favicon.svg`, `apple-touch-icon.png`, `og-image.png`, `robots.txt` and `sitemap.xml`. Google Fonts load when online, with local system-font fallbacks.

Before publishing, review the résumé's personal contact details (the PDF is published as it is) and project confidentiality. Certification wording on the site says RHCE and RHCSA were previously certified; keep it consistent with the résumé.
