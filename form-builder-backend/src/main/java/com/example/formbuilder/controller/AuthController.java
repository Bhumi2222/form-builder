package com.example.formbuilder.controller;

import com.example.formbuilder.dto.ApiResponse;
import com.example.formbuilder.dto.AuthDtos;
import com.example.formbuilder.config.AuthCookieFactory;
import com.example.formbuilder.security.CurrentUser;
import com.example.formbuilder.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final AuthCookieFactory cookieFactory;

    public AuthController(AuthService authService, AuthCookieFactory cookieFactory) {
        this.authService = authService;
        this.cookieFactory = cookieFactory;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthDtos.AuthResponse>> register(
            @Valid @RequestBody AuthDtos.RegisterRequest request, HttpServletRequest http) {
        AuthDtos.AuthSession session = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, cookieFactory.create(session.refreshToken()).toString())
                .body(ApiResponse.ok("Account created", session.response(), http.getRequestURI()));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthDtos.AuthResponse>> login(
            @Valid @RequestBody AuthDtos.LoginRequest request, HttpServletRequest http) {
        AuthDtos.AuthSession session = authService.login(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookieFactory.create(session.refreshToken()).toString())
                .body(ApiResponse.ok("Signed in", session.response(), http.getRequestURI()));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthDtos.AuthResponse>> refresh(HttpServletRequest http) {
        AuthDtos.AuthSession session = authService.refresh(readRefreshCookie(http));
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookieFactory.create(session.refreshToken()).toString())
                .body(ApiResponse.ok("Session refreshed", session.response(), http.getRequestURI()));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest http) {
        authService.logout(readRefreshCookie(http));
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookieFactory.clear().toString())
                .body(ApiResponse.<Void>ok("Signed out", null, http.getRequestURI()));
    }

    @GetMapping("/me")
    public ApiResponse<AuthDtos.UserResponse> me(@AuthenticationPrincipal CurrentUser user,
                                                 jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Current user", authService.currentUser(user), http.getRequestURI());
    }

    private String readRefreshCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) {
            if (cookie.getName().equals("formbuilder_refresh")) return cookie.getValue();
        }
        return null;
    }
}
