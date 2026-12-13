# Jether Studio — 17 Website Template Collection

A curated collection of 17 responsive HTML website templates, customized with a shared **Mint Green + Matte Charcoal** visual accent system.

> These are customized starting points based on the original ZumaTools / Novpix free HTML templates. Individual layouts and industry identities remain distinct; the Jether Studio palette, document titles, and focus states have been applied consistently.

## Templates

| # | Folder | Website type |
|---:|---|---|
| 1 | [`agency/`](templates/agency/) | Creative Agency |
| 2 | [`app-landing/`](templates/app-landing/) | Mobile App Landing |
| 3 | [`business/`](templates/business/) | Corporate Business |
| 4 | [`coming-soon/`](templates/coming-soon/) | Coming Soon |
| 5 | [`designer-portfolio/`](templates/designer-portfolio/) | Designer Portfolio |
| 6 | [`developer-portfolio/`](templates/developer-portfolio/) | Developer Portfolio |
| 7 | [`email-templates/`](templates/email-templates/) | Email Template Gallery |
| 8 | [`error-pages/`](templates/error-pages/) | Error Pages |
| 9 | [`event-conference/`](templates/event-conference/) | Event Conference |
| 10 | [`fitness/`](templates/fitness/) | Fitness & Gym |
| 11 | [`link-in-bio/`](templates/link-in-bio/) | Link in Bio |
| 12 | [`personal-blog/`](templates/personal-blog/) | Personal Blog |
| 13 | [`photography/`](templates/photography/) | Photography Portfolio |
| 14 | [`real-estate/`](templates/real-estate/) | Real Estate |
| 15 | [`restaurant/`](templates/restaurant/) | Restaurant |
| 16 | [`saas-landing/`](templates/saas-landing/) | SaaS Landing |
| 17 | [`wedding/`](templates/wedding/) | Wedding |\n
## Run locally

The templates are also served by the included Node app. From the project root, run `npm install`, copy `.env.example` to `.env`, set a unique `SESSION_SECRET`, and run `npm start`. Open `http://localhost:3000/` for the gallery, then select **Preview website** on any card. Direct previews use `/templates/<folder>/`.

You can also preview without the Node authentication app by running a static server from the project root:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/templates/agency/` (replace `agency` with a template folder). Some templates contain multiple pages; use each template's own README for page-specific notes.

## Customization

- Shared accent palette: mint green `#9BEBD0`, deeper mint `#65CBA8`, matte charcoal `#101715`.
- Each template keeps its own light or dark background treatment and original layout.
- Update copy, images, contact details, links, and sample business data before using a template for a real client.
- Check external image/font/service licenses separately before production use.

## Attribution and license

The original project and template-level license notices are retained. Review the included `LICENSE` files and preserve the required copyright and permission notices when redistributing. This collection does not claim original authorship of the underlying template designs.

Original source: https://github.com/Novpix/free-html-templates
Customized collection: Jether Studio

## Optional authentication starter

This collection includes an optional Node.js authentication starter in `auth/`. The app serves the gallery at `/`, public template previews at `/templates/<folder>/`, and the sample protected account page at `/account`. See [AUTHENTICATION.md](AUTHENTICATION.md) for setup, API routes, security behavior, and production requirements. The templates remain public static websites by default; only pages explicitly routed through server-side authorization are private. Registration is disabled by default.

## Push to GitHub

After extracting this ZIP, open PowerShell in the extracted project folder. If this is a new empty GitHub repository, run:

```powershell
git init
git branch -M main
git remote add origin https://github.com/Jethro0202/Jether-Free-Website-Template.git
git add .
git commit -m "Add Jether Studio website templates and authentication starter"
git push -u origin main
```

If you already cloned the repository, copy the extracted project files into that cloned folder (do not create a nested project folder), then run `git add .`, `git commit -m "Update Jether Studio templates and auth starter"`, and `git push`.
