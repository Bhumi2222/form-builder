CREATE TABLE organizations (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE app_users (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(32) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_app_users_org ON app_users(organization_id);

CREATE TABLE forms (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    created_by UUID NOT NULL REFERENCES app_users(id),
    title VARCHAR(200) NOT NULL,
    description VARCHAR(2000),
    status VARCHAR(20) NOT NULL,
    public_token VARCHAR(64) UNIQUE,
    schema JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX idx_forms_org_updated ON forms(organization_id, updated_at DESC);
CREATE INDEX idx_forms_public_token ON forms(public_token) WHERE public_token IS NOT NULL;

CREATE TABLE form_versions (
    id UUID PRIMARY KEY,
    form_id UUID NOT NULL REFERENCES forms(id),
    version_number INTEGER NOT NULL,
    schema JSONB NOT NULL,
    published_at TIMESTAMPTZ NOT NULL,
    published_by UUID NOT NULL REFERENCES app_users(id),
    CONSTRAINT uq_form_version UNIQUE(form_id, version_number)
);

CREATE TABLE form_submissions (
    id UUID PRIMARY KEY,
    form_id UUID NOT NULL REFERENCES forms(id),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    form_version_id UUID NOT NULL REFERENCES form_versions(id),
    answers JSONB NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_submissions_org_form_time ON form_submissions(organization_id, form_id, submitted_at DESC);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_users(id),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
