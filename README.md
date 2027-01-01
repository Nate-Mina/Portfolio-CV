# Nathaniel (Nate) K. Mina

**CEO & Founder, Pure Computers** · Systems Architect · Mechanical & Marine IT Engineer

Pittsford & Rochester, NY · [purecomp.net](https://www.purecomp.net/) · [GitHub](https://github.com/Nate-Mina) · [LinkedIn](https://linkedin.com/in/dom-i-nate) · [Email](mailto:Furtheraptitudes@gmail.com)

## About me

I run Pure Computers, and most of my work is the unglamorous infrastructure that makes everything else function: network and fiber deployments, Linux servers, custom workstation builds, power and thermal planning, and the automation that ties it together. My background sits somewhere between mechanical engineering and marine IT systems, which is why the same person can sketch a rack layout, troubleshoot a fiber cut, and then build a working demo of the idea.

I also make music. There's a small gallery of it in the app — a CV shouldn't be the only thing this site does.

## What this is

One responsive app that works as a link-in-bio page, an interactive CV, and an engineering portfolio hub:

- **Link in bio** — curated links to projects, social accounts, and writing, with a QR generator for any link and copy-to-clipboard feedback.
- **Interactive CV** — experience, certifications, education, and categorized skills, with one-click print and PDF export.
- **Pure Computers** — services, enterprise IT solutions, custom builds, and a quote/inquiry form.
- **Portfolio works** — interactive simulations including ThermalCore (heat recovery with live COP and telemetry) and the VitalStats supplement portal, plus an embedded preview for hosted HTML tools.
- **Industrial wattage & thermal cost calculator** — component wattage, PSU efficiency, PUE, runtime, and annual cost at your electricity rate.
- **Terminal** — a Unix-style emulator (`help`, `bio`, `skills`, `projects`, `theme`, and more), openable with `Ctrl + ~`.
- **Photo gallery** — high-resolution portraits and hardware shots with a lightbox, thumbnails, keyboard navigation, and optional autoplay.
- **Themes** — five dark palettes (Midnight, Dracula, Chirpy, Cayman, Hacker) plus light variants.

The look is Jekyll-inspired, but it's a React single-page app, not a Jekyll site.

## Built with

React 19 · TypeScript · Vite 6 · Tailwind CSS v4 · Motion · Lucide · jsPDF · Express (dev server)

## Run it

Requires Node.js 18+ and npm.

```bash
git clone https://github.com/Nate-Mina/Portfolio-CV.git
cd Portfolio-CV
npm install
npm run dev
```

Open `http://localhost:3000`. To produce a production build:

```bash
npm run build
npm run preview
```

## Customize

Everything personal lives in `src/data/profileData.ts` — bio, title, links, experience, education, certifications, skills, projects, and gallery photos.

- Change bio/profile fields directly in `profileData.ts`.
- Add links by appending to the `links` array.
- Add projects in `portfolioWorks`, or drop standalone HTML tools into `public/`.
- Add photos to `src/assets/images/` and register them in `galleryPhotos`.

The PDF export is generated from the same data, so updating `profileData.ts` updates both the screen and the exported CV.

## License

MIT. See [LICENSE](https://github.com/Nate-Mina/Portfolio-CV/blob/main/LICENSE).
