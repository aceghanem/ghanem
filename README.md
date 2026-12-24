# Abdullah Ghanem — Academic & Mixed-Signal IC Portfolio

Pure static academic website built with **Astro**, self-hosted **IBM Plex Sans / IBM Plex Mono**, build-time **KaTeX** math, dual-theme **Shiki** syntax highlighting (Python, Verilog-A, SystemVerilog, SKILL/OCEAN, SPICE), responsive **Tufte sidenotes**, static **Pagefind** (`Cmd/Ctrl+K`) search, and **GitHub Actions** deployment for a root **GitHub Pages** user site (`https://ghanem-ic.github.io/`).

## Authoring Updates

All structured content lives in clean YAML files under `src/data/` and Markdown/MDX notes under `src/content/notes/`:

| What to update | File |
| :--- | :--- |
| Profile, bio, availability toggle, links, nav promotion (`promotePublicationsNav`) | `src/data/site.yaml` |
| News & Milestones log on Home | `src/data/news.yaml` |
| Industry R&D experience & Parametric IC Summary Table | `src/data/designs.yaml` |
| IEEE Publications, Preprints & Theses (auto-generates Copy BibTeX) | `src/data/publications.yaml` |
| OSU EECS TA courses & handout links (auto-hidden when empty) | `src/data/courses.yaml` |
| Technical Circuit Design Notes (`.mdx` / `.md` with KaTeX, `<Sidenote>`, `<Figure>`, Mermaid) | `src/content/notes/` |
| Downloadable PDF CV | `public/cv/Abdullah_Ghanem_CV.pdf` |
| TA lecture slides & lab PDFs | `public/materials/` |

## Local Development & Static Build

```bash
npm install
npm run dev      # Start local Astro dev server
npm run build    # Build pure static site into dist/ + generate Pagefind search index
npm run preview  # Preview the production static build (including Pagefind search)
```

## Deploying as a Root GitHub Pages Site

1. Ensure the repository is named **`ghanem-ic.github.io`** (or set your target root GitHub Pages repository) and enable **Settings -> Pages -> Source: GitHub Actions**.
2. Push to `main` — `.github/workflows/deploy.yml` builds the static Astro site, indexes it with Pagefind, and publishes `dist/` automatically with zero server cost.
