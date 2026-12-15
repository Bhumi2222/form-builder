# Project status

## Completed in the current phase

- Spring Boot 3.4 / Java 17 project, PostgreSQL configuration, Flyway initial schema, OpenAPI and Actuator health endpoint.
- Organization registration, BCrypt login, short-lived JWT access tokens, rotated hashed refresh tokens in HTTP-only SameSite=Strict cookies, and logout revocation.
- Organization-scoped form create/list/read/update, draft-only editing, publish snapshot/version creation, archive and public-token lookup.
- Paginated form and submission endpoints; public answer validation for required fields, email syntax and configured choice options.
- Angular standalone sign-in/registration, dashboard, responsive drag/drop form editor, field property changes, draft autosave, preview and dynamic public renderer.
- Frontend refresh-on-start/401 flow, user-facing HTTP notifications, Dockerfiles and Compose configuration.

## Pending

- Administrative user/role/permission and organization management; SUPER_ADMIN/FORM_BUILDER/VIEWER authorization granularity.
- Password reset/account activation, duplicate/archive/restore form workflows, section/multi-step editing and conditional logic.
- Full schema-driven backend validation (field bounds, patterns, type validation and conditional visibility), submission windows/caps/duplicate rules and rate limiting.
- File uploads, submission detail/deletion/export, audit log screens and audit-event persistence.
- Search/filter/sort UX, complete dashboard analytics, response summaries, Excel export and accessibility review.
- PostgreSQL integration tests, API security/tenant-isolation integration coverage, broader Angular component/service/interceptor tests and production deployment hardening.

## Known issues and verification

- Registration assigns the initial user `ADMIN`; self-service role assignment is not available.
- The access token is kept in memory and restored with a refresh cookie. A hard refresh requires a reachable API; if the refresh cookie is unavailable, the user must sign in again.
- Public endpoints currently have no rate limiting or CAPTCHA. Apply an edge/API rate limit before exposing them to the internet.
- File upload, submission export/deletion and detailed audit logging are not implemented.
- `mvn -q -f form-builder-backend\pom.xml test`: passed.
- `npm test` in `form-builder-frontend`: passed (2 focused dynamic-renderer tests).
- `npm run build` in `form-builder-frontend`: passed.
- `npm audit --omit=dev`: 0 production dependency vulnerabilities.
- `npm audit`: reports outstanding development-tool advisories in the Angular 20.3 / Vitest 3 toolchain; npm's suggested fix requires a breaking upgrade to Angular 22 / Vitest 5, so it was not applied without compatibility verification.
- Docker Compose could not be run in this environment because Docker is not installed.
