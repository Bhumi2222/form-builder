package com.example.formbuilder.service;

import com.example.formbuilder.entity.AppUser;
import com.example.formbuilder.entity.Organization;
import com.example.formbuilder.entity.RefreshToken;
import com.example.formbuilder.exception.ApiException;
import com.example.formbuilder.repository.AppUserRepository;
import com.example.formbuilder.repository.OrganizationRepository;
import com.example.formbuilder.repository.RefreshTokenRepository;
import com.example.formbuilder.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {
    private AppUserRepository users;
    private OrganizationRepository organizations;
    private RefreshTokenRepository refreshTokens;
    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        users = mock(AppUserRepository.class);
        organizations = mock(OrganizationRepository.class);
        refreshTokens = mock(RefreshTokenRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        jwtService = mock(JwtService.class);
        authService = new AuthService(users, organizations, refreshTokens, passwordEncoder, jwtService);
    }

    @Test
    void registrationStoresBCryptHashAndOnlyHashOfRefreshToken() {
        Organization organization = new Organization("Northwind");
        when(organizations.save(any(Organization.class))).thenReturn(organization);
        when(users.existsByEmailIgnoreCase("admin@example.com")).thenReturn(false);
        when(passwordEncoder.encode("a-long-password")).thenReturn("$2a$12$hashed");
        when(users.save(any(AppUser.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(refreshTokens.save(any(RefreshToken.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.issue(any())).thenReturn("access-token");

        var session = authService.register(new com.example.formbuilder.dto.AuthDtos.RegisterRequest(
                "Northwind", " ADMIN@example.com ", "a-long-password"));

        ArgumentCaptor<AppUser> userCaptor = ArgumentCaptor.forClass(AppUser.class);
        verify(users).save(userCaptor.capture());
        assertEquals("$2a$12$hashed", userCaptor.getValue().getPasswordHash());
        assertEquals("admin@example.com", userCaptor.getValue().getEmail());

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokens).save(tokenCaptor.capture());
        assertEquals(64, tokenCaptor.getValue().getTokenHash().length());
        assertNotEquals(session.refreshToken(), tokenCaptor.getValue().getTokenHash());
    }

    @Test
    void refreshRevokesOldTokenAndCreatesANewSessionToken() {
        UUID organizationId = UUID.randomUUID();
        AppUser user = new AppUser(organizationId, "admin@example.com", "bcrypt", "ADMIN");
        RefreshToken oldToken = new RefreshToken(user.getId(), "a".repeat(64), Instant.now().plusSeconds(600));
        when(refreshTokens.findByTokenHashAndRevokedAtIsNullAndExpiresAtAfter(anyString(), any()))
                .thenReturn(Optional.of(oldToken));
        when(users.findById(user.getId())).thenReturn(Optional.of(user));
        when(refreshTokens.save(any(RefreshToken.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.issue(any())).thenReturn("refreshed-access-token");

        var session = authService.refresh("raw-refresh-token");

        assertNotNull(oldToken.getRevokedAt());
        assertNotEquals("raw-refresh-token", session.refreshToken());
        assertEquals("refreshed-access-token", session.response().accessToken());
        verify(refreshTokens, times(2)).save(any(RefreshToken.class));
    }

    @Test
    void loginUsesGenericUnauthorizedErrorForUnknownAccount() {
        when(users.findByEmailIgnoreCase("missing@example.com")).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> authService.login(
                new com.example.formbuilder.dto.AuthDtos.LoginRequest("missing@example.com", "secret")));

        assertEquals(401, error.getStatus().value());
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }
}
