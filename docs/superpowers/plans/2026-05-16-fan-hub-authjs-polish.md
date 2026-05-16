# Fan Hub Auth.js Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a premium fan-facing World Cup dashboard storefront with contextual commerce, replace demo auth with Auth.js, and prepare the app for fan profile recommendations.

**Architecture:** Keep `/` public and dashboard-first, move persistent fan identity through Auth.js-backed login/register pages, and preserve `/admin` as role-protected merchandiser tooling. Split large React files into reusable components and keep tournament, product, promotion, and preference logic in shared libraries.

**Tech Stack:** Next.js 16 App Router, React 19, Auth.js/NextAuth, local SQLite via `node:sqlite`, TypeScript, Vitest, Testing Library, local generated product assets.

---

## Source Documents And Required Reading

- `AGENTS.md`
- `.codex/skills/matchday-ui-ux/SKILL.md`
- `node_modules/next/dist/docs/01-app/02-guides/authentication.md`
- `node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-server.md`
- Auth.js Credentials docs: https://authjs.dev/getting-started/authentication/credentials
- Auth.js Next.js docs: https://authjs.dev/getting-started/installation
- Design spec: `docs/superpowers/specs/2026-05-16-fan-hub-authjs-polish-design.md`

## Branch And Worktree Setup

- Base branch: `main` if this branch is not already rebased after the previous PR merge.
- Feature branch: `codex/fan-hub-authjs-polish`.
- Use separate worktrees for parallel workers where practical.
- Do not edit generated `.superpowers/` brainstorm artifacts.

## Subagent Work Packets

Dispatch workers in waves to avoid conflicting writes.

### Wave 1: Parallel Discovery And Design Scaffolding

- **Auth.js Worker:** owns auth architecture research, dependency changes, auth route design, and auth tests.
- **Storefront Polish Worker:** owns visual/component plan for storefront shell, top nav, dashboard layout, and fan tabs.
- **Football JTBD Worker:** owns groups/fixtures/followed-match UX and helper tests.
- **Image Prompt Worker:** owns product image prompt matrix and asset naming plan. The main orchestrator should run image generation if subagents cannot call image tools.

### Wave 2: Parallel Implementation

- **Auth.js Worker:** writes Auth.js integration, login/register pages, profile persistence, and protected admin access.
- **Storefront Worker:** componentizes and polishes public storefront without touching auth internals beyond consuming session/profile props.
- **Tournament UX Worker:** adds groups, fixtures, followed matches, and match context components.
- **Marketplace Worker:** adds contextual product rails, six-team theme tokens, generated asset mappings, and tests.

### Wave 3: Integration

- **Orchestrator:** resolves integration boundaries, runs full quality gate, browser smoke tests, and creates PR.
- **Review Worker:** performs final code review against this plan and the design spec.

## File Structure

Create or modify these files:

- `package.json`: add Auth.js and password hashing dependencies.
- `src/auth.ts`: central Auth.js configuration and exported `auth`, `signIn`, `signOut`, handlers.
- `src/lib/passwords.ts`: password hashing/verification using a production-grade package.
- `src/lib/users.ts`: SQLite user/profile/preference functions.
- `src/lib/authz.ts`: `requireUser`, `requireAdmin`, public session projection helpers.
- `src/app/api/auth/[...nextauth]/route.ts`: Auth.js route handlers.
- `src/app/login/page.tsx`: login page.
- `src/app/register/page.tsx`: register page.
- `src/app/auth/auth-actions.ts`: Server Actions for register and preference migration if needed.
- `src/app/components/auth/login-form.tsx`: login form component.
- `src/app/components/auth/register-form.tsx`: register form component.
- `src/app/components/shell/top-navigation.tsx`: top app navigation.
- `src/app/components/shell/user-menu.tsx`: auth-aware user menu.
- `src/app/components/storefront/storefront-shell.tsx`: public storefront layout shell.
- `src/app/components/storefront/matchday-overview.tsx`: favorite team and selected match overview.
- `src/app/components/storefront/group-explorer.tsx`: group browser.
- `src/app/components/storefront/fixture-explorer.tsx`: upcoming fixtures and followed matches.
- `src/app/components/storefront/fixture-card.tsx`: reusable fixture display.
- `src/app/components/storefront/marketplace-rail.tsx`: contextual product rail.
- `src/app/components/storefront/promo-moment-card.tsx`: contextual promo display.
- `src/app/components/storefront/theme-provider.tsx`: six-team theme token provider.
- `src/app/page.tsx`: compose server data and public storefront.
- `src/app/storefront.tsx`: shrink or remove after components are extracted.
- `src/app/admin/page.tsx`: protect with Auth.js role checks.
- `src/app/matchday-dashboard.tsx`: consume standardized session/user props.
- `src/lib/fan-preferences.ts`: preference schema and recommendation helpers.
- `src/lib/team-themes.ts`: theme tokens for USA, England, Spain, France, Germany, Brazil.
- `src/lib/products.ts`: map generated image assets and contextual product priority.
- `public/products/generated/*`: generated product POC images.
- Tests beside the relevant modules: `*.test.ts` and `*.test.tsx`.
- `README.md`, `AGENTS.md`, `.codex/skills/matchday-ui-ux/SKILL.md`: update demo/auth/design guidance.

## Task 1: Dependency And Auth.js Architecture

**Files:**
- Modify: `package.json`
- Create: `src/auth.ts`
- Create: `src/lib/passwords.ts`
- Test: `src/lib/passwords.test.ts`

- [ ] **Step 1: Add dependencies**

Run:

```bash
npm install next-auth bcryptjs
npm install -D @types/bcryptjs
```

Expected: `package.json` and `package-lock.json` include the new packages. If `bcryptjs` types are bundled, remove `@types/bcryptjs`.

- [ ] **Step 2: Write password tests**

Create `src/lib/passwords.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./passwords";

describe("password helpers", () => {
  it("stores a hash instead of plaintext and verifies the correct password", async () => {
    const hash = await hashPassword("matchday-demo");

    expect(hash).not.toBe("matchday-demo");
    expect(hash.length).toBeGreaterThan(20);
    await expect(verifyPassword("matchday-demo", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });
});
```

- [ ] **Step 3: Run the failing test**

Run:

```bash
npm test -- src/lib/passwords.test.ts
```

Expected: FAIL because `src/lib/passwords.ts` does not exist.

- [ ] **Step 4: Implement password helpers**

Create `src/lib/passwords.ts`:

```ts
import bcrypt from "bcryptjs";

const saltRounds = 12;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}
```

- [ ] **Step 5: Create Auth.js config skeleton**

Create `src/auth.ts`:

```ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

export type AppRole = "fan" | "merchandiser" | "viewer";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize() {
        return null;
      },
    }),
  ],
});
```

This is intentionally incomplete. Task 2 connects it to SQLite users.

- [ ] **Step 6: Verify**

Run:

```bash
npm test -- src/lib/passwords.test.ts
npm run typecheck
```

Expected: password tests pass. Typecheck may fail only if Auth.js type augmentation is needed; fix with local module augmentation in Task 2.

Commit:

```bash
git add package.json package-lock.json src/auth.ts src/lib/passwords.ts src/lib/passwords.test.ts
git commit -m "chore: add authjs password foundation"
```

## Task 2: SQLite User, Role, And Profile Store

**Files:**
- Modify: `src/lib/db.ts`
- Create: `src/lib/users.ts`
- Create: `src/lib/users.test.ts`

- [ ] **Step 1: Write user store tests**

Create `src/lib/users.test.ts`:

```ts
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { initializeSchema } from "./db";
import {
  createFanUser,
  findUserByEmail,
  setFanPreferences,
  getFanPreferences,
} from "./users";

describe("user and fan preference store", () => {
  it("creates fan users by default and stores profile preferences", async () => {
    const db = new DatabaseSync(":memory:");
    initializeSchema(db);

    const user = await createFanUser(db, {
      name: "Fan One",
      email: "fan@example.com",
      password: "matchday-demo",
    });

    expect(user.role).toBe("fan");
    expect(user.passwordHash).not.toBe("matchday-demo");
    expect(findUserByEmail(db, "FAN@example.com")).toMatchObject({
      email: "fan@example.com",
      role: "fan",
    });

    setFanPreferences(db, user.id, {
      favoriteTeamCode: "ENG",
      followedMatchIds: ["23", "24"],
    });

    expect(getFanPreferences(db, user.id)).toEqual({
      favoriteTeamCode: "ENG",
      followedMatchIds: ["23", "24"],
    });
  });
});
```

- [ ] **Step 2: Update schema**

Modify `initializeSchema` in `src/lib/db.ts`:

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('fan', 'merchandiser', 'viewer')),
  tenant_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fan_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  favorite_team_code TEXT,
  followed_match_ids_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);
```

Keep the existing campaign tables. Because this is local development, no historical migration is required beyond schema creation and any `addColumnIfMissing` helpers still needed by campaigns.

- [ ] **Step 3: Implement user store**

Create `src/lib/users.ts` with:

```ts
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./passwords";

export type UserRole = "fan" | "merchandiser" | "viewer";

export type StoredUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  tenantId: string | null;
  createdAt: string;
};

export type FanPreferences = {
  favoriteTeamCode: string | null;
  followedMatchIds: string[];
};

export async function createFanUser(
  db: DatabaseSync,
  input: { name: string; email: string; password: string },
): Promise<StoredUser> {
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    passwordHash: await hashPassword(input.password),
    role: "fan",
    tenantId: null,
    createdAt: new Date().toISOString(),
  };

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, tenant_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    user.id,
    user.name,
    user.email,
    user.passwordHash,
    user.role,
    user.tenantId,
    user.createdAt,
  );

  setFanPreferences(db, user.id, {
    favoriteTeamCode: null,
    followedMatchIds: [],
  });

  return user;
}

export function findUserByEmail(db: DatabaseSync, email: string) {
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(normalizeEmail(email));

  return row ? toStoredUser(row as Record<string, unknown>) : null;
}

export function findUserById(db: DatabaseSync, id: string) {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  return row ? toStoredUser(row as Record<string, unknown>) : null;
}

export function setFanPreferences(
  db: DatabaseSync,
  userId: string,
  preferences: FanPreferences,
) {
  db.prepare(`
    INSERT INTO fan_preferences (
      user_id,
      favorite_team_code,
      followed_match_ids_json,
      updated_at
    )
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      favorite_team_code = excluded.favorite_team_code,
      followed_match_ids_json = excluded.followed_match_ids_json,
      updated_at = excluded.updated_at
  `).run(
    userId,
    preferences.favoriteTeamCode,
    JSON.stringify(preferences.followedMatchIds),
    new Date().toISOString(),
  );
}

export function getFanPreferences(db: DatabaseSync, userId: string): FanPreferences {
  const row = db
    .prepare("SELECT favorite_team_code, followed_match_ids_json FROM fan_preferences WHERE user_id = ?")
    .get(userId) as
    | { favorite_team_code: string | null; followed_match_ids_json: string }
    | undefined;

  if (!row) {
    return { favoriteTeamCode: null, followedMatchIds: [] };
  }

  return {
    favoriteTeamCode: row.favorite_team_code,
    followedMatchIds: JSON.parse(row.followed_match_ids_json) as string[],
  };
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toStoredUser(row: Record<string, unknown>): StoredUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: row.role as UserRole,
    tenantId: row.tenant_id === null ? null : String(row.tenant_id),
    createdAt: String(row.created_at),
  };
}
```

- [ ] **Step 4: Verify**

Run:

```bash
npm test -- src/lib/users.test.ts
npm run typecheck
```

Expected: tests and typecheck pass.

Commit:

```bash
git add src/lib/db.ts src/lib/users.ts src/lib/users.test.ts
git commit -m "feat: add fan user profile store"
```

## Task 3: Auth.js Routes, Login, Register, And Authorization

**Files:**
- Modify: `src/auth.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/app/login/page.tsx`
- Create: `src/app/register/page.tsx`
- Create: `src/app/components/auth/login-form.tsx`
- Create: `src/app/components/auth/register-form.tsx`
- Create: `src/app/auth/auth-actions.ts`
- Create: `src/lib/authz.ts`
- Modify: `src/app/admin/page.tsx`
- Test: `src/lib/authz.test.ts`

- [ ] **Step 1: Write authorization tests**

Create `src/lib/authz.test.ts` with tests for public user projection and role checks:

```ts
import { describe, expect, it } from "vitest";
import { canAccessAdmin, toPublicSessionUser } from "./authz";

describe("authz helpers", () => {
  it("allows merchandisers to access admin and denies fans", () => {
    expect(canAccessAdmin({ role: "merchandiser" })).toBe(true);
    expect(canAccessAdmin({ role: "viewer" })).toBe(false);
    expect(canAccessAdmin({ role: "fan" })).toBe(false);
    expect(canAccessAdmin(null)).toBe(false);
  });

  it("projects only safe public user fields", () => {
    expect(
      toPublicSessionUser({
        id: "user_1",
        name: "Fan",
        email: "fan@example.com",
        role: "fan",
        tenantId: null,
      }),
    ).toEqual({
      id: "user_1",
      name: "Fan",
      email: "fan@example.com",
      role: "fan",
      tenantId: null,
    });
  });
});
```

- [ ] **Step 2: Implement authorization helpers**

Create `src/lib/authz.ts`:

```ts
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { UserRole } from "./users";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string | null;
};

export function canAccessAdmin(user: { role: UserRole } | null) {
  return user?.role === "merchandiser";
}

export function toPublicSessionUser(user: SessionUser): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  };
}

export async function requireUser() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return session.user as SessionUser;
}

export async function requireAdmin() {
  const user = await requireUser();

  if (!canAccessAdmin(user)) {
    redirect("/");
  }

  return user;
}
```

- [ ] **Step 3: Connect Auth.js to users**

Update `src/auth.ts` so Credentials uses `findUserByEmail` and `verifyPassword`. Add callbacks that place `id`, `role`, and `tenantId` on JWT/session. Use module augmentation if TypeScript requires it.

- [ ] **Step 4: Add Auth.js route**

Create `src/app/api/auth/[...nextauth]/route.ts`:

```ts
export { GET, POST } from "@/auth";
```

- [ ] **Step 5: Add register Server Action**

Create `src/app/auth/auth-actions.ts` with a server action that validates name/email/password, creates a fan user, signs the user in, and returns field-level errors for duplicate email or invalid input.

- [ ] **Step 6: Add login/register pages**

Create polished pages and forms. Forms must have visible labels, accessible errors, pending state, and links between login/register.

- [ ] **Step 7: Protect admin page**

Modify `src/app/admin/page.tsx` so it calls `requireAdmin()` server-side before rendering `MatchdayDashboard`.

- [ ] **Step 8: Remove old auth APIs**

Delete or stop using:

- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/signup/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/session/route.ts`
- `src/lib/http-auth.ts`
- custom session table usage if no longer needed

- [ ] **Step 9: Verify**

Run:

```bash
npm test -- src/lib/authz.test.ts src/lib/users.test.ts
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/auth.ts src/app/api/auth src/app/login src/app/register src/app/components/auth src/app/auth src/lib/authz.ts src/lib/authz.test.ts src/app/admin/page.tsx src/app/api src/lib
git commit -m "feat: replace demo auth with authjs"
```

## Task 4: Storefront Top Navigation And Component Shell

**Files:**
- Create: `src/app/components/shell/top-navigation.tsx`
- Create: `src/app/components/shell/user-menu.tsx`
- Create: `src/app/components/storefront/storefront-shell.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/storefront.tsx`
- Test: `src/app/storefront.test.tsx`

- [ ] **Step 1: Add tests for top nav**

Update storefront tests to assert:

- `/` renders without auth.
- Top nav contains `My Matchday`, `Groups`, `Fixtures`, `Shop`.
- Admin link is absent for anonymous/fan users and present for merchandiser session props.

- [ ] **Step 2: Create shell components**

Create top navigation and user menu components. The nav must sit at the top of the page and not inside the hero/dashboard body.

- [ ] **Step 3: Compose storefront shell**

Move top-level structure from `src/app/storefront.tsx` into focused shell components. Keep behavior unchanged during this task.

- [ ] **Step 4: Verify**

Run:

```bash
npm test -- src/app/storefront.test.tsx
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/app/components/shell src/app/components/storefront src/app/page.tsx src/app/storefront.tsx src/app/storefront.test.tsx
git commit -m "refactor: add storefront navigation shell"
```

## Task 5: Premium Dashboard Polish

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/components/storefront/*`
- Test: `src/app/storefront.test.tsx`

- [ ] **Step 1: Read UI skill**

Read `.codex/skills/matchday-ui-ux/SKILL.md` immediately before editing UI.

- [ ] **Step 2: Apply dashboard-first layout**

Implement:

- top nav at page top
- main dashboard area for football content
- right or inline commercial modules depending on viewport
- compact cards with stable dimensions
- no official FIFA marks
- accessible focus and error states

- [ ] **Step 3: Verify visually**

Use the browser to inspect desktop and mobile widths. Capture screenshots for final reporting.

- [ ] **Step 4: Verify commands**

Run:

```bash
npm test -- src/app/storefront.test.tsx
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/app/globals.css src/app/components/storefront src/app/storefront.test.tsx
git commit -m "style: polish fan dashboard storefront"
```

## Task 6: Groups, Fixtures, And Followed Matches

**Files:**
- Create: `src/lib/fan-preferences.ts`
- Create: `src/lib/fan-preferences.test.ts`
- Create: `src/app/components/storefront/group-explorer.tsx`
- Create: `src/app/components/storefront/fixture-explorer.tsx`
- Create: `src/app/components/storefront/fixture-card.tsx`
- Modify: `src/app/components/storefront/storefront-shell.tsx`
- Test: `src/app/storefront.test.tsx`

- [ ] **Step 1: Write preference helper tests**

Test that followed match IDs are deduped, invalid IDs are ignored, favorite-team matches are ordered chronologically, and selected match context is derived from real local fixtures.

- [ ] **Step 2: Implement helpers**

Implement helper functions against `src/lib/tournament.ts`. Runtime must read local static data only.

- [ ] **Step 3: Build UI components**

Add:

- group browser
- upcoming fixture browser
- followed match toggles
- selected match/check-in state

- [ ] **Step 4: Verify**

Run:

```bash
npm test -- src/lib/fan-preferences.test.ts src/app/storefront.test.tsx
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/lib/fan-preferences.ts src/lib/fan-preferences.test.ts src/app/components/storefront src/app/storefront.test.tsx
git commit -m "feat: add fan fixture dashboard"
```

## Task 7: Preference Migration After Login/Register

**Files:**
- Modify: `src/app/components/shell/user-menu.tsx`
- Modify: `src/app/auth/auth-actions.ts`
- Create: `src/app/components/storefront/preference-sync.tsx`
- Modify: `src/lib/users.ts`
- Test: `src/app/storefront.test.tsx`
- Test: `src/lib/users.test.ts`

- [ ] **Step 1: Add tests**

Test:

- anonymous favorite team persists in localStorage
- after signed-in session appears, local preferences are submitted to server
- SQLite profile preferences update
- local migration does not duplicate followed matches

- [ ] **Step 2: Implement sync component**

Create a small client component that detects signed-in user state, reads anonymous localStorage preferences once, posts them through a server action/API, then marks migration complete.

- [ ] **Step 3: Implement server persistence**

Add a server action that requires a signed-in fan/admin user and stores favorite team plus followed matches.

- [ ] **Step 4: Verify**

Run:

```bash
npm test -- src/app/storefront.test.tsx src/lib/users.test.ts
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/app/components/storefront/preference-sync.tsx src/app/components/shell/user-menu.tsx src/app/auth/auth-actions.ts src/lib/users.ts src/app/storefront.test.tsx src/lib/users.test.ts
git commit -m "feat: migrate anonymous fan preferences"
```

## Task 8: Contextual Marketplace And Six-Team Theme

**Files:**
- Create: `src/lib/team-themes.ts`
- Create: `src/lib/team-themes.test.ts`
- Modify: `src/lib/products.ts`
- Modify: `src/lib/products.test.ts`
- Create: `src/app/components/storefront/theme-provider.tsx`
- Create: `src/app/components/storefront/marketplace-rail.tsx`
- Create: `src/app/components/storefront/promo-moment-card.tsx`
- Test: `src/app/storefront.test.tsx`

- [ ] **Step 1: Write theme tests**

Assert theme tokens exist for `USA`, `ENG`, `ESP`, `FRA`, `GER`, `BRA`, and unknown teams fall back to the base theme.

- [ ] **Step 2: Implement theme tokens**

Create restrained tokens:

- `accent`
- `accentText`
- `surface`
- `border`
- `motif`

- [ ] **Step 3: Implement marketplace priority**

Products should sort:

1. favorite team
2. selected match opponent
3. followed match teams
4. general tournament products

- [ ] **Step 4: Wire UI**

Apply team theme after base layout polish. Keep color contrast accessible.

- [ ] **Step 5: Verify**

Run:

```bash
npm test -- src/lib/team-themes.test.ts src/lib/products.test.ts src/app/storefront.test.tsx
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/lib/team-themes.ts src/lib/team-themes.test.ts src/lib/products.ts src/lib/products.test.ts src/app/components/storefront src/app/storefront.test.tsx
git commit -m "feat: add contextual marketplace theming"
```

## Task 9: Product Image POC

**Files:**
- Create: `public/products/generated/*`
- Modify: `src/lib/products.ts`
- Modify: `src/lib/products.test.ts`
- Modify: `README.md`

- [ ] **Step 1: Create prompt matrix**

Use this prompt pattern for USA, England, Spain, France, Germany, and Brazil:

```text
Premium event retail product photograph for a demo football fan marketplace. Subject: [PRODUCT TYPE] inspired by [TEAM COUNTRY] fan colors, abstract and unlicensed. Studio-lit fabric detail with subtle stadium concourse atmosphere, no official crest, no official kit, no FIFA marks, no sponsor logos, no player likeness. Clean ecommerce composition, realistic product texture, premium sports retail styling.
```

- [ ] **Step 2: Generate images**

Generate one representative image per team/product line. Save files with deterministic names:

- `public/products/generated/usa-watch-party-cap.png`
- `public/products/generated/england-terrace-scarf.png`
- `public/products/generated/spain-matchday-snood.png`
- `public/products/generated/france-layer-tee.png`
- `public/products/generated/germany-weekender.png`
- `public/products/generated/brazil-warmup-jacket.png`

- [ ] **Step 3: Map images**

Update product catalog entries to use generated image paths and specific alt text.

- [ ] **Step 4: Verify**

Run:

```bash
npm test -- src/lib/products.test.ts
npm run typecheck
npm run lint
```

Use browser smoke to verify images render and do not distort product cards.

Commit:

```bash
git add public/products/generated src/lib/products.ts src/lib/products.test.ts README.md
git commit -m "feat: add demo-safe product imagery"
```

## Task 10: Admin Integration With Auth.js And Fan Context

**Files:**
- Modify: `src/app/admin/page.tsx`
- Modify: `src/app/matchday-dashboard.tsx`
- Modify: `src/app/api/campaigns/route.ts`
- Modify: `src/lib/campaigns.ts`
- Test: `src/app/matchday-dashboard.test.tsx`
- Test: API/auth tests if present or create route-level tests if the project supports them.

- [ ] **Step 1: Update tests**

Assert:

- fan user cannot access admin UI
- merchandiser can access admin UI
- campaign API rejects anonymous users
- campaign API rejects fans
- campaign API accepts merchandisers

- [ ] **Step 2: Update admin page**

Use `requireAdmin()` from `src/lib/authz.ts`.

- [ ] **Step 3: Update campaign route**

Read Auth.js session server-side instead of `http-auth.ts`.

- [ ] **Step 4: Verify**

Run:

```bash
npm test -- src/app/matchday-dashboard.test.tsx
npm run typecheck
npm run lint
```

Commit:

```bash
git add src/app/admin/page.tsx src/app/matchday-dashboard.tsx src/app/api/campaigns/route.ts src/lib/campaigns.ts src/app/matchday-dashboard.test.tsx
git commit -m "feat: secure admin with authjs roles"
```

## Task 11: Docs, Demo, And Quality Gate

**Files:**
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `.codex/skills/matchday-ui-ux/SKILL.md`

- [ ] **Step 1: Update docs**

Document:

- Auth.js is the single auth system.
- Credentials login is local demo auth with hashed passwords.
- New users default to `fan`.
- Admin users expose admin navigation through user menu.
- Anonymous preferences migrate after signup/login.
- Storefront dashboard flow: favorite team, followed matches, groups, fixtures, shop, contextual promos.
- No live sports API.
- Real tournament data is static/local.

- [ ] **Step 2: Browser smoke test**

Use browser interaction to verify:

- anonymous storefront loads
- favorite team can be selected
- followed match can be saved locally
- register creates fan account
- local preferences migrate
- user menu shows fan state without admin link
- admin user sees admin link
- fan cannot access `/admin`
- merchandiser can access `/admin`
- generated product images render
- console has no runtime errors

- [ ] **Step 3: Full quality gate**

Run:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Expected: all pass. Node `node:sqlite` experimental warnings are acceptable if commands exit successfully.

Commit:

```bash
git add README.md AGENTS.md .codex/skills/matchday-ui-ux/SKILL.md
git commit -m "docs: update fan hub authjs demo flow"
```

## Final PR Flow

- [ ] Rebase on latest `main`.
- [ ] Run the full quality gate.
- [ ] Push `codex/fan-hub-authjs-polish`.
- [ ] Open a draft PR.
- [ ] Confirm GitHub Actions quality gate passes.
- [ ] Request `@codex review`.
- [ ] Use `github:gh-address-comments` only after review comments exist.

## Self-Review Notes

- This plan covers storefront polish, component boundaries, Auth.js, fan profiles, anonymous migration, followed matches, six-team theming, product images, admin access, docs, tests, and browser smoke.
- The plan intentionally avoids live APIs, checkout, official FIFA marks, OAuth, full adapter work, and all-48-team theming.
- The biggest integration risk is Auth.js type/session augmentation. Keep it isolated in Task 3 before UI workers consume session data.
