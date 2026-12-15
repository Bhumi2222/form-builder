package com.example.formbuilder.service;

import com.example.formbuilder.dto.AuthDtos;
import com.example.formbuilder.entity.AppUser;
import com.example.formbuilder.entity.Organization;
import com.example.formbuilder.entity.RefreshToken;
import com.example.formbuilder.exception.ApiException;
import com.example.formbuilder.repository.AppUserRepository;
import com.example.formbuilder.repository.OrganizationRepository;
import com.example.formbuilder.repository.RefreshTokenRepository;
import com.example.formbuilder.security.CurrentUser;
import com.example.formbuilder.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Locale;

@Service
public class AuthService {
    private final AppUserRepository users;
    private final OrganizationRepository organizations;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(AppUserRepository users, OrganizationRepository organizations,
                       RefreshTokenRepository refreshTokens, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.users = users;
        this.organizations = organizations;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthDtos.AuthSession register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        Organization organization = organizations.save(new Organization(request.organizationName().trim()));
        AppUser user = users.save(new AppUser(organization.getId(), email,
                passwordEncoder.encode(request.password()), "ADMIN"));
        return createSession(user);
    }

    @Transactional
    public AuthDtos.AuthSession login(AuthDtos.LoginRequest request) {
        AppUser user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(AppUser::isActive)
                .filter(account -> passwordEncoder.matches(request.password(), account.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        return createSession(user);
    }

    @Transactional
    public AuthDtos.AuthSession refresh(String token) {
        if (token == null || token.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh session is unavailable");
        }
        RefreshToken stored = refreshTokens.findByTokenHashAndRevokedAtIsNullAndExpiresAtAfter(hash(token), Instant.now())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Refresh session is invalid or expired"));
        AppUser user = users.findById(stored.getUserId()).filter(AppUser::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Account is unavailable"));
        stored.setRevokedAt(Instant.now());
        refreshTokens.save(stored);
        return createSession(user);
    }

    @Transactional
    public void logout(String token) {
        if (token == null || token.isBlank()) return;
        refreshTokens.findByTokenHashAndRevokedAtIsNullAndExpiresAtAfter(hash(token), Instant.now())
                .ifPresent(stored -> {
                    stored.setRevokedAt(Instant.now());
                    refreshTokens.save(stored);
                });
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserResponse currentUser(CurrentUser principal) {
        AppUser user = users.findById(principal.id())
                .filter(AppUser::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Account is unavailable"));
        return userResponse(user);
    }

    private AuthDtos.AuthSession createSession(AppUser user) {
        CurrentUser principal = new CurrentUser(user.getId(), user.getOrganizationId(), user.getRole());
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        refreshTokens.save(new RefreshToken(user.getId(), hash(refreshToken), Instant.now().plus(30, ChronoUnit.DAYS)));
        AuthDtos.AuthResponse response = new AuthDtos.AuthResponse(jwtService.issue(principal), userResponse(user));
        return new AuthDtos.AuthSession(response, refreshToken);
    }

    private AuthDtos.UserResponse userResponse(AppUser user) {
        return new AuthDtos.UserResponse(user.getId(), user.getOrganizationId(), user.getEmail(), user.getRole());
    }

    private String hash(String token) {
        try {
            return java.util.HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is required by the runtime", exception);
        }
    }
}
