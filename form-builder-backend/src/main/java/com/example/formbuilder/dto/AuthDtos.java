package com.example.formbuilder.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() { }

    public record RegisterRequest(@NotBlank @Size(max = 160) String organizationName,
                                  @NotBlank @Email @Size(max = 254) String email,
                                  @NotBlank @Size(min = 12, max = 72) String password) { }
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) { }
    public record UserResponse(UUID id, UUID organizationId, String email, String role) { }
    public record AuthResponse(String accessToken, UserResponse user) { }
    public record AuthSession(AuthResponse response, String refreshToken) { }
}
