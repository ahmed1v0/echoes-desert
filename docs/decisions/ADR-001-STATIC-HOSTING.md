# ADR-001: Static Hosting for the First Public Demo

- Status: Accepted as the recommended initial approach; implementation/deployment still requires verification.
- Date: 2026-11-29

## Context
Echoes of the Desert is a single-player browser game built with Three.js and Vite. The first public chapter does not require server-authoritative gameplay, accounts, multiplayer or cloud persistence.

## Decision
Deploy the Vite production build to static hosting over HTTPS, preferably Cloudflare Pages if the current repository workflow supports it.

## Alternatives considered
- Traditional application server: unnecessary operational complexity for static client assets.
- Backend plus database: not justified for first-chapter requirements.
- Download-only distribution: useful as an additional option but creates more friction than a browser demo.

## Consequences
Positive:
- Low operational complexity and cost.
- CDN delivery for static assets.
- No server maintenance or database migrations.
- Fast iteration and preview deployments.

Trade-offs:
- Save data is local to the browser/device.
- No server-side analytics or account sync by default.
- Large asset downloads still require optimization.
- Client-side code and assets are publicly accessible when deployed.

## Revisit when
Cloud saves, accounts, multiplayer, server-side leaderboards or other backend-dependent features become approved product requirements.
