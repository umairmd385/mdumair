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

## Deploy to GitHub Pages

The site is configured for `https://umairmd385.github.io/`.

1. Create a public GitHub repository named `umairmd385.github.io`.
2. Push this folder to its `main` branch.
3. In the repository, open Settings → Pages and deploy from the `main` branch, root folder.

Everything committed to that repository is public, including this README.

To use another address, replace `https://umairmd385.github.io/` in `index.html`, `robots.txt` and `sitemap.xml`. `404.html` assumes the site is served from the domain root.

## Other static hosts

Publish `index.html`, `404.html`, `style.css`, `app.js`, `infra.js`, `portrait.webp`, `resume.pdf`, `favicon.svg`, `apple-touch-icon.png`, `og-image.png`, `robots.txt` and `sitemap.xml`. Google Fonts load when online, with local system-font fallbacks.

Before publishing, review the résumé's personal contact details (the PDF is published as it is) and project confidentiality. Certification wording on the site says RHCE and RHCSA were previously certified; keep it consistent with the résumé.
