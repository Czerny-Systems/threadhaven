<p align="center"><img src="docs/hero.svg" alt="Threadhaven by Czerny Systems" width="100%"></p>

# Threadhaven

**The sewing studio that fits before it cuts.** A complete sewing-studio system
with a virtual mannequin, by **Czerny Systems** — Enterprise Systems, Derry,
New Hampshire. https://www.czernysystems.com

> We build it, you own it; you think it up, we code it up

<p align="center"><img src="docs/demo.svg" alt="Threadhaven demo tour of every screen" width="340"></p>

*Animated demo touring all ten screens. GitHub READMEs cannot reliably embed
MP4, so the tour plays as an animated SVG here, on mobile too.*

## Table of contents

1. [What Threadhaven is](#1-what-threadhaven-is)
2. [The virtual mannequin](#2-the-virtual-mannequin)
3. [Fit analysis and ease](#3-fit-analysis-and-ease)
4. [Size recommendation](#4-size-recommendation)
5. [Pattern grading](#5-pattern-grading)
6. [Fabric yardage](#6-fabric-yardage)
7. [Project costing](#7-project-costing)
8. [Clients and measurement profiles](#8-clients-and-measurement-profiles)
9. [Inventory](#9-inventory)
10. [Orders](#10-orders)
11. [Appointments and fittings](#11-appointments-and-fittings)
12. [Pricing model](#12-pricing-model)
13. [Funny notifications](#13-funny-notifications)
14. [Icon mood spectrum](#14-icon-mood-spectrum)
15. [Design system](#15-design-system)
16. [Architecture](#16-architecture)
17. [Data structures and algorithms](#17-data-structures-and-algorithms)
18. [Testing](#18-testing)
19. [Running it](#19-running-it)
20. [Deployment](#20-deployment)
21. [License](#21-license)
22. [Releases and packages](#22-releases-and-packages)
23. [Honest limits](#23-honest-limits)
24. [Roadmap](#24-roadmap)
25. [Screenshot gallery](#25-screenshot-gallery)
26. [Project structure](#26-project-structure)

## 1. What Threadhaven is

Threadhaven is a complete sewing-studio system by Czerny Systems: a virtual mannequin that morphs to a client's real measurements, pattern grading mathematics, ease and fit analysis, fabric yardage estimation, project costing and pricing, client measurement profiles, fabric and notions inventory, client orders, fitting appointments, a pricing model with regional tiers, funny notifications, and an icon that goes through the whole spectrum of emotions when you slack, and a pair of scissors that cuts every page open on every navigation.

## 2. The virtual mannequin

The centerpiece. Ten measurements — bust, waist, hip, height, shoulder, neck, arm length, inseam, back length, thigh — morph an SVG body in real time. Circumferences become silhouette half-widths through an ellipse approximation; vertical landmarks scale with height and back length. Six garments (gown, dress, jacket, suit, skirt, blouse) overlay the body with wearing ease applied, in the selected fabric color, with dashed bust, waist, and hip guides labelled in inches.

## 3. Fit analysis and ease

Ease tables per garment and fit preference (close, tailored, relaxed, oversized) produce garment measures; effective ease adds fabric stretch. Zones report tight, snug, ok, or loose with plain-language guidance. Dart intake is computed from bust-to-waist and hip-to-waist differences, split across front dart, back dart, and side seam.

## 4. Size recommendation

A 16-size chart from 00 to 28. Recommendation is weighted distance: bust leads for bodice garments, waist and hip lead for skirts, bust and shoulder for jackets and suits. Between-sizes is flagged honestly instead of pretending a perfect match.

## 5. Pattern grading

Grade rules per pattern point: bust, waist, and hip move one inch per size step, shoulder and arm and back length a quarter inch, neck an eighth, thigh a half, height and inseam fixed. The full graded run across all 16 sizes renders from any fitted base.

## 6. Fabric yardage

Base yardage per garment at 45-inch width, scaled by client size, fabric width, nap direction, pattern repeat, and shrinkage, then rounded up to the nearest eighth yard — the way fabric is actually bought. Lining yardage is estimated alongside. Stock shortfalls warn before cutting.

<p align="center"><a href="#threadhaven"><img src="docs/back-to-top.svg" alt="Back to top" width="180"></a></p>

## 7. Project costing

Materials, labor minutes at your rate, overhead percentage, rush fee, and margin produce a price with a 50 percent deposit and balance on delivery. One click turns a mannequin fitting into a client order at the computed price.

## 8. Clients and measurement profiles

Every client carries a full measurement profile and notes. Search, load a profile onto the mannequin, add new clients from current measurements. Demo records are labelled sample data.

## 9. Inventory

Fabric and notions with width, stretch, unit cost, and reorder points. Low stock is flagged, inventory value is computed, and economic order quantity balances ordering cost against holding cost.

## 10. Orders

An eight-stage order flow — consult, measured, cutting, sewing, fitting, finishing, ready, delivered — with progress bars, deposits, and due dates. Advance is a state machine, not a free-text field.

## 11. Appointments and fittings

Book fittings with conflict detection: overlapping appointments are refused with the conflicting client named. No double-booked fitting room.

## 12. Pricing model

Atelier Free, Atelier Pro at $14.99 monthly or $119.99 yearly, Studio at $29.99 or $239.99 with five seats, Lifetime at $249.99. Regional pricing tiers at 100, 70, 45, and 30 percent across roughly thirty countries, quotas per plan, proration math in the engine. Checkout activates only through Stripe's signed webhook at deployment; the API returns an honest not-configured response until then. Nothing fakes success.

<p align="center"><a href="#threadhaven"><img src="docs/back-to-top.svg" alt="Back to top" width="180"></a></p>

## 13. Funny notifications

Fitting reminders, deadline nudges, milestones, inactivity lines — 'It would be a bummer to lose all that hard work, sew something today!' — and the welcome back: 'Jerathel, is that really you? Welcome back my friend!' Playful, never abusive guilt; quiet hours, frequency caps, opt-in.

## 14. Icon mood spectrum

Happy, content, proud, worried, sad, angry after a week of slacking, sleeping after thirty days, celebrating on delivery. The mood algorithm is tested; the face lives in the brand mark and notifications, with an honest note where platforms will not let home-screen icons change themselves.

## 15. Design system

Plum and rose gold, one color family throughout. Neumorphism: inputs pressed in, buttons pressed out, globally, no white native controls. Liquid glass top bar and a beautifully on-theme floating mobile navbar with a raised center action, safe-area aware, reduced-motion respected.

**The scissors cut every page open.** On load and on every navigation, consistently, a pair of rose-gold scissors travels a dashed stitch line across the screen, snipping as it goes, and the new page is revealed behind the cut as the plum fabric veil parts. About 850 milliseconds, eased, pointer-transparent, and disabled entirely under `prefers-reduced-motion`. A faint stitched thread trail follows a fine pointer. The cut mathematics is pure and unit-tested in `lib/scissors.ts`.

## 16. Architecture

React, Vite, and TypeScript frontend; C# ASP.NET Core backend where the backend defines truth for sizing, grading, yardage, costing, and pricing; a shared TypeScript contracts package. Versioned API under /api/v1, problem details, rate limiting, security headers, configuration-driven CORS.

## 17. Data structures and algorithms

Weighted nearest-size search, grade-rule transforms, ellipse-approximation mannequin geometry with cubic Bezier silhouettes, ease and dart mathematics, yardage scaling laws, margin-based pricing, EOQ and reorder points, interval-overlap conflict detection, an order state machine, deterministic nudge selection, and a mood state algorithm. Real structures, tested.

## 18. Testing

Frontend engine tests cover sizing, grading, ease, mannequin morphing, yardage, costing, pricing, inventory, orders, appointments, nudges, and mood. Backend xUnit tests mirror the core algorithms. Build is clean; the API was smoke-tested live.

<p align="center"><a href="#threadhaven"><img src="docs/back-to-top.svg" alt="Back to top" width="180"></a></p>

## 19. Running it

Frontend: cd apps/web, npm install, npm run dev. Backend: cd apps/api, dotnet run --project src/Threadhaven.Api. Tests: npm test in apps/web; dotnet test in apps/api. Docker compose brings up web and API together.

## 20. Deployment

Dockerfiles for web and API, compose with healthchecks, environment template in docs. Remaining deployment-only items: hosting, domain, TLS, secrets, managed PostgreSQL, Stripe keys, push provider, store accounts, trademark clearance, and counsel review.

## 21. License

Proprietary, All Rights Reserved, annoyingly long on purpose — 4,949 words across 21 sections. Lawyers and judges may read it; everyone else can feel the weight scrolling past. Commercial licensing through https://www.czernysystems.com.

## 22. Releases and packages

Version 1.0.0. npm package @czerny-systems/threadhaven-shared and NuGet package CzernySystems.Threadhaven.Api publish to GitHub Packages through the publish-packages workflow.

## 23. Honest limits

Demo data is labelled sample data. Local persistence until the API is configured at deployment, and the app says so. The mannequin is a fit-planning silhouette, not a medical or 3D body scan. Name is search-clear, not trademark clearance.

## 24. Roadmap

PostgreSQL persistence, real accounts, Stripe checkout, Web Push delivery, pattern PDF export, 3D mannequin, team collaboration, store packaging.

<p align="center"><a href="#threadhaven"><img src="docs/back-to-top.svg" alt="Back to top" width="180"></a></p>

## 25. Screenshot gallery

Every screen, desktop and phone, captured from the running app.

#### The scissors page-cut, mid-cut

<p align="center"><img src="docs/screenshots/scissors-cut-phone.svg" alt="Threadhaven scissors cutting the page open on phone" width="320"></p>

<details><summary>Scissors page-cut on desktop</summary>

<img src="docs/screenshots/scissors-cut-desktop.svg" alt="Threadhaven scissors cutting the page open on desktop" width="100%">

<img src="docs/screenshots/scissors-cut-mannequin-desktop.svg" alt="Threadhaven scissors cutting into the virtual mannequin page" width="100%">

</details>

#### Studio dashboard

<p align="center"><img src="docs/screenshots/home-phone.svg" alt="Threadhaven Studio dashboard on phone" width="320"></p>

<details><summary>Studio dashboard on desktop</summary>

<img src="docs/screenshots/home-desktop.svg" alt="Threadhaven Studio dashboard on desktop" width="100%">

</details>

#### Virtual mannequin

<p align="center"><img src="docs/screenshots/mannequin-phone.svg" alt="Threadhaven Virtual mannequin on phone" width="320"></p>

<details><summary>Virtual mannequin on desktop</summary>

<img src="docs/screenshots/mannequin-desktop.svg" alt="Threadhaven Virtual mannequin on desktop" width="100%">

</details>

#### Clients & profiles

<p align="center"><img src="docs/screenshots/clients-phone.svg" alt="Threadhaven Clients & profiles on phone" width="320"></p>

<details><summary>Clients & profiles on desktop</summary>

<img src="docs/screenshots/clients-desktop.svg" alt="Threadhaven Clients & profiles on desktop" width="100%">

</details>

#### Patterns & graded run

<p align="center"><img src="docs/screenshots/patterns-phone.svg" alt="Threadhaven Patterns & graded run on phone" width="320"></p>

<details><summary>Patterns & graded run on desktop</summary>

<img src="docs/screenshots/patterns-desktop.svg" alt="Threadhaven Patterns & graded run on desktop" width="100%">

</details>

#### Inventory

<p align="center"><img src="docs/screenshots/inventory-phone.svg" alt="Threadhaven Inventory on phone" width="320"></p>

<details><summary>Inventory on desktop</summary>

<img src="docs/screenshots/inventory-desktop.svg" alt="Threadhaven Inventory on desktop" width="100%">

</details>

#### Client orders

<p align="center"><img src="docs/screenshots/orders-phone.svg" alt="Threadhaven Client orders on phone" width="320"></p>

<details><summary>Client orders on desktop</summary>

<img src="docs/screenshots/orders-desktop.svg" alt="Threadhaven Client orders on desktop" width="100%">

</details>

#### Fittings

<p align="center"><img src="docs/screenshots/appointments-phone.svg" alt="Threadhaven Fittings on phone" width="320"></p>

<details><summary>Fittings on desktop</summary>

<img src="docs/screenshots/appointments-desktop.svg" alt="Threadhaven Fittings on desktop" width="100%">

</details>

#### Pricing

<p align="center"><img src="docs/screenshots/pricing-phone.svg" alt="Threadhaven Pricing on phone" width="320"></p>

<details><summary>Pricing on desktop</summary>

<img src="docs/screenshots/pricing-desktop.svg" alt="Threadhaven Pricing on desktop" width="100%">

</details>

#### Nudges & icon mood

<p align="center"><img src="docs/screenshots/notifications-phone.svg" alt="Threadhaven Nudges & icon mood on phone" width="320"></p>

<details><summary>Nudges & icon mood on desktop</summary>

<img src="docs/screenshots/notifications-desktop.svg" alt="Threadhaven Nudges & icon mood on desktop" width="100%">

</details>

#### Settings

<p align="center"><img src="docs/screenshots/settings-phone.svg" alt="Threadhaven Settings on phone" width="320"></p>

<details><summary>Settings on desktop</summary>

<img src="docs/screenshots/settings-desktop.svg" alt="Threadhaven Settings on desktop" width="100%">

</details>
<p align="center"><a href="#threadhaven"><img src="docs/back-to-top.svg" alt="Back to top" width="180"></a></p>
## 26. Project structure

```text
LICENSE
    Dockerfile
    index.html
    package.json
    tsconfig.app.json
    tsconfig.app.tsbuildinfo
    tsconfig.json
    vite.config.ts
      App.tsx
      main.tsx
      styles.css
        data.ts
        engine.test.ts
        engine.ts
        Mannequin.tsx
    Dockerfile
    LICENSE
    README.md
        Domain.cs
        Program.cs
        Threadhaven.Api.csproj
        SewingMathTests.cs
        Threadhaven.Api.Tests.csproj
    LICENSE
    README.md
    package.json
    tsconfig.json
      index.ts
      smoke.mjs
  back-to-top.svg
  demo.svg
  hero.svg
    appointments-desktop.svg
    appointments-phone.svg
    clients-desktop.svg
    clients-phone.svg
    home-desktop.svg
    home-phone.svg
    inventory-desktop.svg
    inventory-phone.svg
    mannequin-desktop.svg
    mannequin-phone.svg
    notifications-desktop.svg
    notifications-phone.svg
    orders-desktop.svg
    orders-phone.svg
    patterns-desktop.svg
    patterns-phone.svg
    pricing-desktop.svg
    pricing-phone.svg
    settings-desktop.svg
    settings-phone.svg
  build-demo.py
  capture-screenshots.mjs
```

<p align="center"><a href="#threadhaven"><img src="docs/back-to-top.svg" alt="Back to top" width="180"></a></p>

---

Threadhaven by Czerny Systems · Enterprise Systems · https://www.czernysystems.com
