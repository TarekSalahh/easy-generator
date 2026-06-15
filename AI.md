# AI Assistance Log

This document records how AI assistance (Claude Code / Claude Sonnet) was used during this project, which prompts were effective, what needed correction, and where I made deliberate decisions that differed from initial AI output.

---

## What Was AI-Assisted

### Scaffolding & Boilerplate (~80% AI-generated, ~20% manually refined)

**Backend:**
- Initial NestJS module structure (`AppModule`, `AuthModule`, `UsersModule`)
- DTO definitions with `class-validator` decorators
- Mongoose schema (`@Schema`, `@Prop` decorators)
- Passport JWT strategy boilerplate
- Swagger `@Api*` decorators on the controller
- Winston logging configuration

**Frontend:**
- Vite + React + TypeScript project wiring (`main.tsx`, `vite.config.ts`, `tsconfig.json`)
- Tailwind CSS config and PostCSS setup
- React Hook Form + Zod schema definitions
- Axios client with request interceptor for token injection
- `AuthContext` shape and `useMemo`/`useCallback` wrapping

---

## Prompts That Worked Well

**"Design the solution as if building a small production-ready application for a real company, not just completing a coding exercise"** — forced the output to include security concerns (Helmet, throttling, bcrypt rounds justification), environment validation with Joi, and consistent error response format rather than just satisfying the minimum spec.

**"Review the code as if you were the interviewer, identify weaknesses, then fix them"** — triggered several useful self-corrections (see below).

---

## What I Had to Correct or Rework

### 1. Timing-attack vulnerability in `signIn`
**Initial output:** Early-returned `UnauthorizedException` when the user was not found, before calling `bcrypt.compare`. This leaks a timing difference between "user not found" and "wrong password" paths.

**Fix applied:** Always call `bcrypt.compare` regardless of whether the user exists, using a dummy hash for the not-found branch:
```typescript
const passwordMatches = user
  ? await bcrypt.compare(password, user.password)
  : await bcrypt.compare(password, '$2b$12$invalidhashfortimingprotection000000000000000000');
```

### 2. `AuthLayout` component duplication
**Initial output:** The shared layout JSX was copy-pasted into both `SignInPage` and `SignUpPage`.

**Fix applied:** Extracted to `src/components/AuthLayout.tsx` and imported by both pages. This is the kind of duplication that passes a quick glance but fails a real code review.

### 3. Password field `select: false` not propagated to `findByEmail`
**Initial output:** `UsersService.findByEmail` did not call `.select('+password')`, meaning password comparisons in `signIn` would silently compare against `undefined`.

**Fix applied:** Added `.select('+password')` explicitly to the `findByEmail` query. The `findById` used for JWT validation correctly omits the password field (default schema behaviour).

### 4. `JWT_SECRET` length not validated at startup
**Initial output:** The Joi schema accepted any non-empty string for `JWT_SECRET`.

**Fix applied:** Added `.min(32)` to the Joi schema so the application refuses to start with a weak secret, rather than failing silently at runtime.

### 5. Global API prefix missing from e2e test routes
**Initial output:** E2e tests hit `/auth/sign-up` directly.

**Fix applied:** Applied `app.setGlobalPrefix('api')` in the test setup module to match production configuration, and updated all test paths to `/api/auth/...`.

### 6. `TransformInterceptor` wrapping `401` responses from Passport
The global interceptor wraps all successful responses but Passport's `AuthGuard` throws before the interceptor runs, so error responses are correctly handled by `AllExceptionsFilter` without double-wrapping. I verified this path explicitly rather than assuming it was fine.

---

## Deliberate Decisions That Differed From AI Suggestions

| Decision | AI Suggestion | What I Did | Why |
|---|---|---|---|
| Token storage | Store JWT in httpOnly cookie | Store in `localStorage`, document the trade-off | httpOnly cookies require a refresh token endpoint and CSRF protection — justified overhead for a real product, but over-engineered for this scope |
| Refresh tokens | Add refresh token rotation | Single access token (1 h TTL) | Kept scope minimal; noted the upgrade path in README security section |
| ORM | Suggested TypeORM with MongoDB | Used Mongoose (`@nestjs/mongoose`) | Mongoose is the idiomatic MongoDB ODM; TypeORM's MongoDB support is secondary |
| Response envelope | No envelope | Added `{ data, timestamp }` wrapper globally | Consistent envelope lets clients distinguish between the auth payload and metadata without parsing headers |
| Swagger in production | Left enabled | Disabled in `NODE_ENV=production` | Exposing API schema in production is an unnecessary information disclosure |

---

## What I Verified Manually

- Password regex patterns match the spec exactly (letter, number, special character, min 8)
- The `select: false` on `password` field is bypassed correctly only in the login path
- The `ProtectedRoute` handles the initial loading state (avoids flash redirect before profile fetch resolves)
- The 401 interceptor in Axios redirects to `/sign-in` and clears the stored token to prevent a stuck auth state
- All TypeScript strict-mode flags pass (`noImplicitAny`, `strictNullChecks`) — no `any` shortcuts used

---

## Assessment of AI Output Quality

The AI excelled at: boilerplate generation, NestJS decorator patterns, Zod schema syntax, and Tailwind class composition.

The AI required human judgment for: security edge cases (timing attacks, secret validation), TypeScript strictness (subtle `null` vs `undefined` issues), and knowing when *not* to add complexity (refresh tokens, Redis sessions, RBAC).

The ratio was roughly: AI drafted 70% of keystrokes, human reviewed 100% of the logic.
