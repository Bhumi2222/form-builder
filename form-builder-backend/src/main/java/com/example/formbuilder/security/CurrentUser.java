package com.example.formbuilder.security;

import java.util.UUID;

public record CurrentUser(UUID id, UUID organizationId, String role) {
}
