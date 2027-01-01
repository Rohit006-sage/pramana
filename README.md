# Pramana

![CI](https://github.com/Rohit006-sage/pramana/actions/workflows/ci.yml/badge.svg)

### Skills. Proof. Opportunities.

## 2. Project overview

Pramana is a skill-first CareerTech prototype connecting students, startups, and placement teams. It explores how verified project evidence, explainable opportunity matching, and consent-based networking can complement traditional academic signals.

> **Project status:** portfolio prototype, not a production hiring or credentialing service. Several screens use sample data or browser-local demo state. Read [Known limitations](#16-known-limitations) before treating any workflow as persistent or verified.

## 3. Key features

- **Landing experience:** a scroll-led campus scene built with Three.js, with reduced-motion, touch-device, and unsupported-WebGL fallbacks.
- **Student workspace:** sample Skill Passport, project evidence, opportunity recommendations, application views, and internship tracking.
- **Explainable matching:** sample opportunities show a match score, contributing factors, missing skills, and suggested ways to improve fit.
- **Startup workspace:** sample talent discovery and internship/applicant views.
- **Placement workspace:** sample placement dashboard and review tools; access to protected admin workflows requires a real Supabase-authenticated administrator.
- **Skill Network:** browse and create structured Needs for internships, projects, teammates, mentors, and short tasks; inspect match details and discover public profiles.
- **Consent-based connections:** review connection requests and manage visibility controls. Demo interactions are browser-local; persistence requires Supabase Auth and configured database migrations.
- **Constrained AI helpers:** Need Builder, Search Translator, Match Explainer, Intro Drafter, Skill Gap Coach, and GitHub project-evidence helpers can produce editable drafts or summaries. Human users retain publishing, matching, outreach, and hiring decisions.
- **Supabase foundation:** SQL migrations cover application data and Row Level Security policies; the included seed file provides sample startup and internship listings.

These are prototype features. A screen or seeded record does not imply a production integration, real verification, or durable storage.

## 4. Application screenshots

Screenshots below were captured from the running local application and contain demo/sample content. Admin-only startup outreach was not captured because the available session did not have an authenticated Supabase administrator.

| Screen | Screenshot |
| --- | --- |
| Landing page | ![Pramana landing page](docs/screenshots/landing-page.png) |
| Student dashboard | ![Student dashboard with demo data](docs/screenshots/student-dashboard.png) |
| Skill Passport | ![Student Skill Passport](docs/screenshots/skill-passport.png) |
| Internship discovery | ![Internship discovery](docs/screenshots/internship-discovery.png) |
| Match explanation | ![Explainable internship match](docs/screenshots/match-explanation.png) |
| Application tracking | ![Application tracking](docs/screenshots/application-tracker.png) |
| Internship tracker | ![Internship progress tracker](docs/screenshots/internship-tracker.png) |
| Startup dashboard | ![Startup dashboard in demo role preview](docs/screenshots/startup-dashboard.png) |
| Placement dashboard | ![Placement dashboard sample preview](docs/screenshots/placement-dashboard.png) |
| Skill Network | ![Skill Network needs discovery](docs/screenshots/skill-network.png) |
| People discovery | ![Verified people discovery sample](docs/screenshots/people-discovery.png) |
| Need Builder draft | ![Need Builder with an editable deterministic demo draft](docs/screenshots/ai-assistants.png) |
| Landing page on mobile | ![Mobile landing page](docs/screenshots/landing-mobile.png) |
| Student dashboard on mobile | ![Mobile student dashboard](docs/screenshots/student-dashboard-mobile.png) |

**Capture note:** the integrated browser rendered desktop pages into a smaller effective viewport than requested. The desktop image files were cropped to the application viewport and normalized to 1440 × 900; mobile files were normalized to 390 × 844. They show real UI, but should not be interpreted as native-resolution desktop captures.

The names, metrics, and records shown are demo/sample values and may differ between screens; they are not real student records. The Need Builder image shows the editable draft produced by the deterministic demo fallback. Model-backed generation was not verified because AI credentials/services were unavailable. The placement screenshot is a sample role preview, not an authenticated placement session.

## 5. Technology stack

| Area | Technology | Use in this project |
| --- | --- | --- |
| Web framework | Next.js 15 App Router | Pages, middleware, and server route handlers |
| UI | React 19, TypeScript | Interactive application and shared components |
| Styling | Tailwind CSS 3, CSS | Responsive styling and visual system |
| Landing scene | Three.js | Client-side campus scene with accessibility fallbacks |
| Data and identity | Supabase, PostgreSQL, `@supabase/ssr` | Authenticated data workflows and database policies when configured |
| Validation | Zod | Agent and request payload validation |
| AI integration | Optional OpenAI API | Server-side model-backed drafts when explicitly enabled |
| Tests | Node.js built-in test runner | Existing agent/privacy and input-safety tests |

## 6. Architecture overview

The application uses Next.js App Router pages and API handlers. Demo sessions are separate from Supabase Auth: demo dashboards may use sample data and browser-local state, while persistent protected workflows depend on real Supabase users and database policies.

```mermaid
flowchart TD
    Browser[Browser]
    Middleware[Next.js middleware and route gates]
    UI[App Router pages and React components]
    API[Server route handlers]
    Demo[Signed-cookie demo sessions and sample or local state]
    Supabase[Supabase Auth and PostgreSQL with RLS]
    Agents[Constrained agent runtime]
    Validate[Zod validation and privacy controls]
    Fallback[Deterministic fallback drafts]
    OpenAI[Optional OpenAI API]
    GitHub[Public GitHub API]

    Browser --> Middleware --> UI
    UI --> Demo
    UI --> API
    API --> Supabase
    API --> Agents --> Validate
    Validate --> Fallback
    Validate --> OpenAI
    API --> GitHub
```

Supabase-backed workflows and model-backed OpenAI calls require their respective configuration. Public GitHub repository reads do not require a token; `GITHUB_TOKEN` only raises API rate limits. A demo cookie is not a Supabase JWT and does not grant access to RLS-protected data.

## 7. Project structure

The tree below lists the current source, configuration, migration, test, and screenshot files. Some nested paths are grouped on one line for readability; the directory guide explains their roles.

```text
pramana/
├── app/
│   ├── admin/
│   │   ├── outreach/
│   │   │   ├── outreach.css
│   │   │   └── page.tsx
│   │   ├── admin.css
│   │   └── page.tsx
│   ├── api/
│   │   ├── admin/
│   │   │   ├── agents/route.ts
│   │   │   ├── outreach/route.ts
│   │   │   └── reports/route.ts
│   │   ├── agents/[agent]/route.ts
│   │   ├── connections/route.ts
│   │   ├── needs/
│   │   │   ├── [needId]/review/route.ts
│   │   │   └── route.ts
│   │   ├── people/route.ts
│   │   ├── public/stats/route.ts
│   │   ├── referrals/startups/route.ts
│   │   ├── session/route.ts
│   │   └── student/
│   │       ├── invitations/[id]/respond/route.ts
│   │       └── startups/
│   │           ├── [id]/
│   │           │   ├── report/route.ts
│   │           │   ├── save/route.ts
│   │           │   └── route.ts
│   │           └── route.ts
│   ├── auth/callback/route.ts
│   ├── connections/page.tsx
│   ├── dashboard/
│   │   ├── dashboard.css
│   │   └── page.tsx
│   ├── dev/ui/page.tsx
│   ├── for-startups/
│   │   ├── for-startups.css
│   │   └── page.tsx
│   ├── forgot-password/page.tsx
│   ├── invite-startup/
│   │   ├── invite-startup.css
│   │   └── page.tsx
│   ├── login/
│   │   ├── reset/page.tsx
│   │   └── page.tsx
│   ├── needs/
│   │   ├── [needId]/page.tsx
│   │   ├── new/page.tsx
│   │   └── page.tsx
│   ├── p/[handle]/page.tsx
│   ├── people/page.tsx
│   ├── signup/page.tsx
│   ├── student/startups/
│   │   ├── [id]/page.tsx
│   │   └── page.tsx
│   ├── verify/[certificateId]/page.tsx
│   ├── auth-actions.ts
│   ├── cinematic.css
│   ├── globals.css
│   ├── layout.tsx
│   ├── network.css
│   ├── page.tsx
│   └── tokens.css
├── components/
│   ├── AdminPortal.tsx
│   ├── CinematicLanding.tsx
│   ├── Network.tsx
│   ├── NewPasswordForm.tsx
│   ├── OutreachPortal.tsx
│   ├── PrintButton.tsx
│   ├── RoleAuthForm.tsx
│   ├── StudentStartups.tsx
│   ├── ThemeProvider.tsx
│   ├── ThemeToggle.tsx
│   ├── Tracker.tsx
│   └── WalkScene.tsx
├── docs/
│   └── screenshots/           # Real local-app captures; demo/sample data
│       ├── ai-assistants.png
│       ├── application-tracker.png
│       ├── internship-discovery.png
│       ├── internship-tracker.png
│       ├── landing-mobile.png
│       ├── landing-page.png
│       ├── match-explanation.png
│       ├── people-discovery.png
│       ├── placement-dashboard.png
│       ├── skill-network.png
│       ├── skill-passport.png
│       ├── startup-dashboard.png
│       ├── student-dashboard-mobile.png
│       └── student-dashboard.png
├── lib/
│   ├── agents/
│   │   ├── auth.ts
│   │   ├── catalogue.ts
│   │   ├── github-security.ts
│   │   ├── github.ts
│   │   ├── privacy.ts
│   │   └── runtime.ts
│   ├── api/
│   │   ├── same-origin.ts
│   │   └── student-auth.ts
│   ├── auth/demo-session.ts
│   ├── needs/model.ts
│   ├── supabase/server.ts
│   ├── demo.ts
│   ├── outreach.ts
│   └── student-startups.ts
├── patches/
│   └── next+15.5.31.patch
├── supabase/
│   ├── migrations/
│   │   ├── 202610100001_skillpass_core.sql
│   │   ├── 202610100002_student_startups.sql
│   │   ├── 202610100003_security_hardening.sql
│   │   ├── 202610100004_internship_approval_guard.sql
│   │   ├── 202610100005_skill_network.sql
│   │   └── 202610110001_startup_outreach.sql
│   ├── config.toml
│   └── seed.sql
├── tests/
│   ├── agent-safety.test.mjs
│   └── outreach-safety.test.mjs
├── .env.example
├── .eslintrc.json
├── .gitignore
├── middleware.ts
├── next.config.ts
├── next-env.d.ts
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

There is currently no `public/` folder. This tree intentionally omits installed dependencies, build output, local MCP/tool results, the ignored `.env.local` file, and generated TypeScript build metadata. The architecture overview is in this README; a separate `docs/architecture.md`, `LICENSE`, `CONTRIBUTING.md`, and `.github/workflows/` directory are not present.

### Directory guide

| Path | What it contains |
| --- | --- |
| `app/` | Next.js routes and layouts, page-level styling, authentication actions, API handlers, and the Supabase auth callback. |
| `components/` | Shared landing, dashboard, network, authentication, startup, theme, and tracker UI. |
| `docs/screenshots/` | 14 real application screenshots captured from local demo/sample views. |
| `lib/` | Agent runtime and privacy helpers, API/auth utilities, Need types, demo data, startup/outreach logic, and the Supabase server client. |
| `patches/` | Persistent Windows build-tracing compatibility patch for the locked Next.js 15.5.27 dependency. |
| `supabase/` | Supabase local configuration, six database migrations, and sample startup/internship seed data. |
| `tests/` | Node.js tests covering agent safety and outreach input handling. |
| Root configuration | Environment template, lint/framework/CSS/TypeScript configuration, middleware, npm scripts, and the lockfile. |

## 8. Run locally

Prerequisites: Node.js 20 or newer and npm. The audit environment used Node.js 26.15.1 and npm 12.2.0. `npm ci` runs the `postinstall` hook to apply the checked-in Next.js tracing compatibility patch in `patches/next+15.5.31.patch`; it treats Windows `readlink` returning `EISDIR` for a regular file as a non-symlink result.

```powershell
npm ci
Copy-Item .env.example .env.local
```

If `.env.local` already exists, preserve it and edit it locally rather than overwriting it. Set `SESSION_SECRET` to a random value of at least 32 bytes before using demo sign-in. For PowerShell:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Then start the development server:

```powershell
npm run dev
```

Open the URL printed by Next.js (normally `http://localhost:3000`). If port 3000 is occupied, use:

```powershell
npm run dev -- --port 3012
```

Available package scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run typecheck` | Run TypeScript checks |
| `npm run lint` | Run ESLint |
| `npm test` | Run the existing Node.js tests |
| `npm run build` | Create a production build |
| `npm run check` | Run typecheck, lint, then production build |
| `npm start` | Serve a successfully created production build |

## 9. Environment configuration

Copy `.env.example` to `.env.local` and configure only the integrations you intend to use. Never commit `.env.local`, print secret values, or expose server-only credentials to browser code.

| Variable(s) | Purpose |
| --- | --- |
| `DEMO_MODE`, `NEXT_PUBLIC_DEMO_MODE` | Both must be exactly `true` to enable the demo experience; keep their values aligned. |
| `SESSION_SECRET` | Random server-side HMAC key for signed demo cookies; at least 32 bytes. |
| `DEMO_STUDENT_EMAIL`, `DEMO_STUDENT_PASSWORD` | Server-side student demo credentials. |
| `DEMO_COMPANY_EMAIL`, `DEMO_COMPANY_PASSWORD` | Server-side startup/company demo credentials. |
| `ALLOWED_EMAIL_DOMAIN` | Allowed student email domain for signup (without `@`). |
| `ADMIN_EMAILS` | Comma-separated placement/admin email allowlist. |
| `NEXT_PUBLIC_SITE_URL` | Canonical site origin, including certificate verification links. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project URL and public anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Reserved for future privileged server operations; currently not read by application code. If later used, keep it server-only. |
| `OPENAI_API_KEY`, `OPENAI_MODEL`, `AGENTS_ENABLED` | Optional server-side model configuration and model-call switch. |
| `GITHUB_TOKEN` | Optional server-only token for public GitHub API rate limits. |

The demo credentials in `.env.example` are sample credentials, not private account credentials. Change them and generate a strong session secret before exposing a demo deployment.

## 10. Demo accounts and limitations

With demo mode configured, the login page offers demo sign-in. The sample credentials are:

| Role | Sample email |
| --- | --- |
| Student | `student@pramana.demo` |
| Startup / company | `company@pramana.demo` |

Use the one-click demo options on the login page; credentials are configured locally and are intentionally not repeated here. These are signed-cookie demo identities, **not Supabase Auth users**. They cannot access authenticated Supabase APIs or exercise RLS policies. Some Skill Network operations use browser-local sample state and do not synchronize across browsers or devices. The placement dashboard screenshot is available from the dashboard's sample role selector; there is no placement demo login. Admin and startup-outreach workflows require an authorized Supabase administrator.

Do not use real personal data with demo accounts.

## 11. Supabase setup

1. Install and authenticate the [Supabase CLI](https://supabase.com/docs/guides/cli), configure the Supabase variables in `.env.local`, and start Docker Desktop / Docker Engine for a local Supabase stack.
2. From the project root, start the local services and apply migrations plus seed data:

   ```powershell
   supabase start
   supabase db reset
   ```

`supabase/seed.sql` supplies sample startup and internship listings; it does not create Auth users, applications, or certificates. Migrations define the database schema and RLS policies, but policies have not been verified against a configured hosted project as part of this audit.

For a hosted project, link the project and apply reviewed migrations:

```powershell
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Do not use `supabase db reset` against a hosted project. The signup trigger enforces the database email-domain setting (`app.allowed_email_domain`, default `amrita.edu`); align it with `ALLOWED_EMAIL_DOMAIN` before accepting signups on another domain. Review every migration and test RLS with real Supabase users before using real data.

## 12. Main application routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page and campus experience |
| `/login`, `/signup`, `/forgot-password` | Sign-in, registration, and password recovery |
| `/dashboard` | Role-based workspace with sample student, startup, and placement views |
| `/student/startups` | Student startup discovery and connections |
| `/needs`, `/needs/new`, `/needs/[needId]` | Skill Network browsing, Need composition, details, and matching |
| `/people` | Public profile discovery |
| `/connections` | Connection request management |
| `/p/[handle]` | Public Skill Passport profile |
| `/verify/[certificateId]` | Certificate verification view |
| `/admin`, `/admin/outreach` | Protected admin and startup outreach workspaces |
| `/for-startups`, `/invite-startup` | Startup information and referral flows |

Some routes require authentication or configured Supabase services. The presence of a route does not mean that all of its workflows were verified.

## 13. AI agent architecture and safety

Agent helpers are implemented as server-side draft and summary workflows. Zod schemas validate supported inputs and responses; model calls are optional and require server configuration and the applicable admin control. When a model is unavailable or disabled, selected helpers can return deterministic fallback content. The captured Need Builder screen shows this fallback, not a model-generated response.

Agents are intended to assist, not make consequential decisions. They do not publish Needs, approve users, choose who to contact, or make hiring decisions. GitHub evidence lookup is read-only and limited to public GitHub repository URLs. Review all generated text before use. Do not send CGPA, private contact details, secrets, or other sensitive personal data to an AI provider.

## 14. Security considerations

- Demo cookies are separate from Supabase Auth and do not authenticate database requests.
- Keep `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `SESSION_SECRET`, and `GITHUB_TOKEN` server-side.
- Migrations include RLS policies, but production security is **not established** until they are applied and tested against the target Supabase project with realistic roles.
- Admin functions require trusted role provisioning; never trust a client-supplied role as authorization.
- Agent model calls are opt-in and should be tested for data minimization, access control, and abuse limits before deployment.
- GitHub evidence checks are read-only and accept public repository URLs only.
- Configure edge/hosting rate limits for authentication and public verification endpoints; in-memory limits are not reliable across serverless instances.
- The production dependency audit currently reports no vulnerabilities; repeat it before deployment.

This section documents implementation intent and known controls; it is not a security certification or guarantee that the application is production-safe.

## 15. Testing and audit results

Checks run after applying the Next.js tracing compatibility patch:

| Check | Result |
| --- | --- |
| TypeScript | `npm run typecheck` passed |
| ESLint | `npm run lint` passed with 3 warnings |
| Automated tests | `npm test`: 9 tests passed |
| Local application | Homepage and accessible demo workspaces loaded; screenshots were captured from the running app |
| Production build | `npm run build` passed; the persistent patch normalizes Windows `EISDIR` from Next.js route tracing |
| Supabase migrations and RLS | Not verified against a live/local Supabase project; the Supabase CLI and project credentials were unavailable |
| Browser end-to-end suite | Not included; Playwright is not a project dependency |
| Accessibility and performance audit | No complete automated WCAG/Lighthouse audit was run |

The latest `npm audit --omit=dev` run found no production dependency vulnerabilities after updating Next.js, Zod, PostCSS, and semver to compatible patched versions. The screenshot automation used the integrated browser; no browser-test dependency was added to the project. A minimal next step for repeatable browser coverage is adding `@playwright/test` as a development dependency, configuring one smoke-test project, and covering demo navigation and protected-route behavior.

## 16. Known limitations

- Most dashboard metrics, identities, listings, and activity are sample data.
- Demo sign-in does not create Supabase Auth users; many demo interactions are local to the current browser.
- Supabase-backed persistence, consent enforcement, and RLS have not been verified against a configured project.
- Placement and admin screens shown through demo role preview are not authenticated administrator sessions.
- The startup outreach route is protected and was not captured or tested without an authorized Supabase admin.
- Model-backed AI behavior was not verified; the Need Builder screenshot shows a deterministic fallback.
- Email/push delivery, file uploads, production certificate issuance, and end-to-end persistent application/milestone workflows need further integration.
- No complete accessibility, responsive-device matrix, or performance audit has been run.
- The build relies on a checked-in compatibility patch for Next.js 15.5.31's Windows route tracing; revalidate or update the patch when changing the Next.js version.

## 17. Deployment

**Do not deploy this version as a production service yet.** The local production build now passes with the checked-in tracing patch and the production dependency audit is clean, but live Supabase migrations/RLS have not been validated.

After addressing those blockers:

1. Apply reviewed migrations to a dedicated Supabase project and test Auth, role authorization, and RLS using separate student, startup, and admin accounts.
2. Deploy the Next.js application to a supported host such as Vercel.
3. Configure the required environment variables in the hosting provider. Keep all service-role and AI/GitHub credentials server-only.
4. Set `NEXT_PUBLIC_SITE_URL` to the production origin and configure the allowed student domain and admin allowlist.
5. For a throwaway judging/demo deployment only, enable both demo flags, use a unique strong `SESSION_SECRET`, and avoid real user data. Redeploy after changing public build-time settings.
6. Require successful typecheck, lint, tests, production build, and security/RLS checks before treating a deployment as release-ready.

`npm start` only serves a build that has completed successfully.

## 18. Future roadmap

Prioritize improvements that make claims and workflows verifiable:

1. **Release blockers:** fix the production build failure, review/update vulnerable dependencies, and add CI for typecheck, lint, tests, and build.
2. **Trust and persistence:** configure Supabase Auth, test RLS by role, establish verified evidence and certificate issuance, and replace browser-local demo flows with durable authenticated workflows.
3. **Product quality:** add focused end-to-end coverage, accessible keyboard/screen-reader states, responsive-device checks, clear empty/error/loading states, and privacy-conscious notifications.
4. **CareerTech differentiation:** improve evidence-backed skill profiles, transparent opportunity matching and skill-gap explanations, milestone verification, mentor discovery, and employer/placement analytics.
5. **AI expansion:** only after privacy and evaluation controls are in place, assess portfolio evidence summarization and internship preparation assistance with human review and clear provenance.

## 19. License and contribution

There is currently no `LICENSE` file in the repository, so no license is declared. Do not assume the project is licensed for redistribution; choose and add an appropriate license before inviting reuse.

There is no `CONTRIBUTING.md` yet. Before accepting external contributions, document issue reporting, code style, test expectations, and the review process. Proposed changes should include a clear rationale and focused validation; never submit secrets or real student data.

