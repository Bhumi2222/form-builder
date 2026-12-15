# Form Studio

A dynamic form-builder starter built as a modular Spring Boot API and Angular single-page application. Form definitions are JSONB schemas stored in PostgreSQL; respondent values are validated and persisted against the immutable published version.

## Current delivery

The current implementation is a working first vertical slice, not the full enterprise scope in the supplied specification. It includes account registration/login, organization creation, tenant-scoped draft forms, a drag-and-drop editor, dynamic preview/public form rendering, immutable publish snapshots, public submission, paginated form/submission APIs, PostgreSQL/Flyway configuration and Dockerfiles.

See [PROJECT_STATUS.md](./PROJECT_STATUS.md) for completed work, explicit gaps, and verification.

## Architecture

- `form-builder-backend/`: Java 17, Spring Boot 3.4, Spring Security, JPA, PostgreSQL, Flyway and OpenAPI. Controllers use DTO envelopes; services apply business rules and query by organization ID.
- `form-builder-frontend/`: strict TypeScript Angular standalone application, lazy feature routes, Angular Material and CDK drag-and-drop, Reactive Forms, in-memory access-token handling and an HTTP-only refresh cookie.
- PostgreSQL JSONB stores the evolving field schema and answer map. Organization, account, form, published version, refresh-token and submission ownership remain relational.
- Publishing snapshots the schema into a version row and assigns a cryptographically random public token. Published schema edits are rejected; archive revokes public availability.

## Prerequisites

- Java 17 and Maven 3.9+
- Node.js 20.19+ (Node 24 recommended) and npm
- PostgreSQL 15+ for local development, or Docker Compose

## Run with Docker Compose

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD` to a local database password and set `JWT_SECRET` to a random string of at least 32 bytes. For example, generate the secret with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
3. Run `docker compose up --build`.
4. Open the app at `http://localhost:4200`. The API is at `http://localhost:8080`; Swagger UI is at `http://localhost:8080/swagger-ui/index.html`.

The development compose setup uses HTTP and `AUTH_COOKIE_SECURE=false`. Use HTTPS and set `AUTH_COOKIE_SECURE=true` behind a production TLS proxy. Do not copy development credentials into production.

## Free-tier deployment with GitHub Actions

The production setup in this repository targets an Oracle Cloud Always Free ARM VM. Oracle currently lists a monthly free allocation equivalent to 2 OCPUs and 12 GB RAM in the home region. Capacity can vary by region. GitHub Actions runs CI for pull requests and deploys on pushes to `main` after the backend and frontend checks pass.

1. Create an Oracle Cloud Always Free Ubuntu ARM VM. Allow inbound TCP ports 22, 80, and 443 in the VM's network security rules and host firewall. Do not expose PostgreSQL port 5432 or backend port 8080.
2. Install Docker Engine with the Docker Compose plugin and `rsync` on the VM. Create `/opt/form-builder`, and copy `.env.production.example` there as `.env.production`. Set `DOMAIN` to a DNS name pointing at the VM, and replace both secrets with long random values. A free DuckDNS hostname is one option; Caddy will request and renew HTTPS certificates when DNS is correct and ports 80/443 are reachable.
3. Create a GitHub repository and push this project to its `main` branch. Add repository Actions secrets `DEPLOY_HOST` (VM public IP), `DEPLOY_USER` (SSH user), `DEPLOY_SSH_KEY` (private key authorized on the VM), and `DEPLOY_KNOWN_HOSTS` (the VM's verified SSH host-key line).
4. Add the repository Actions variable `DEPLOY_ENABLED` with value `true`. Pull requests and pushes run Maven and Angular checks; a successful push to `main` copies the source to the VM and runs the production Compose deployment.
5. Add an A record for the DNS name to the VM public IP, then open `https://<your-domain>`.

The production Compose file keeps PostgreSQL data in a named volume and does not publish database or backend ports. Set up off-VM backups before storing important customer submissions; a VM and its attached storage are not a managed database or backup service. Oracle may reclaim Always Free compute instances that meet its idle criteria, so keep independent backups. This setup suits a small project and has no production availability guarantee. Oracle Free Tier availability and GitHub Actions quotas can change. GitHub currently provides free standard runners for public repositories; private repositories use the account's included monthly minutes. See [Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage), and [DuckDNS](https://www.duckdns.org/faqs.jsp).

## Run services separately

### Backend

Create a PostgreSQL database and user, then set the environment variables:

```powershell
$env:DATABASE_URL = "jdbc:postgresql://localhost:5432/formbuilder"
$env:DATABASE_USERNAME = "formbuilder"
$env:DATABASE_PASSWORD = "your-local-db-password"
$env:JWT_SECRET = (node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))")
mvn -f form-builder-backend\pom.xml spring-boot:run
```

Flyway applies migrations on startup. Hibernate is configured with `ddl-auto: validate`.

### Frontend

```powershell
Set-Location form-builder-frontend
npm ci
npm start
```

The Angular development server proxies `/api` requests to `http://localhost:8080`.

## First use

Create an account from the sign-in page. Registration creates an organization and its first `ADMIN` user. Create a form, drag fields into the canvas, edit field properties, wait for the autosave status, then publish. Publishing opens the public response URL in a new tab; respondents do not need an account.

## API overview

- `POST /api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `GET /api/auth/me`
- `GET|POST /api/forms`, `GET|PUT /api/forms/{id}`, `POST /api/forms/{id}/publish`, `/archive`
- `GET /api/forms/{id}/submissions?page=0&size=20`
- `GET /api/public/forms/{token}`, `POST /api/public/forms/{token}/submit`

API responses use `{ success, message, data, errors, timestamp, path }`. Authentication uses short-lived bearer access tokens and rotating refresh tokens stored hashed in the database and delivered through an HTTP-only, SameSite=Strict cookie. Configure `AUTH_COOKIE_SECURE=true` in HTTPS deployments.

## Tests and build

```powershell
mvn -f form-builder-backend\pom.xml test
Set-Location form-builder-frontend
npm test
npm run build
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | JDBC URL; defaults to local PostgreSQL |
| `DATABASE_USERNAME` / `DATABASE_PASSWORD` | Database login |
| `JWT_SECRET` | Required signing secret, at least 32 bytes |
| `JWT_EXPIRATION_SECONDS` | Access-token expiry (default 900 seconds) |
| `AUTH_COOKIE_SECURE` | Set true when served over HTTPS |
| `CORS_ALLOWED_ORIGIN` | Allowed browser origin (default `http://localhost:4200`) |

