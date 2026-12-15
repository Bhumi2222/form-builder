package com.example.formbuilder.controller;

import com.example.formbuilder.dto.ApiResponse;
import com.example.formbuilder.dto.FormDtos;
import com.example.formbuilder.security.CurrentUser;
import com.example.formbuilder.service.FormService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/forms")
public class FormController {
    private final FormService formService;

    public FormController(FormService formService) {
        this.formService = formService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FormDtos.FormResponse>> create(@AuthenticationPrincipal CurrentUser user,
             @Valid @RequestBody FormDtos.SaveFormRequest request, jakarta.servlet.http.HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Form created", formService.create(user, request), http.getRequestURI()));
    }

    @GetMapping
    public ApiResponse<Page<FormDtos.FormResponse>> list(@AuthenticationPrincipal CurrentUser user,
             Pageable pageable, jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Forms loaded", formService.list(user, pageable), http.getRequestURI());
    }

    @GetMapping("/{id}")
    public ApiResponse<FormDtos.FormResponse> get(@AuthenticationPrincipal CurrentUser user, @PathVariable UUID id,
                                                   jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Form loaded", formService.get(user, id), http.getRequestURI());
    }

    @PutMapping("/{id}")
    public ApiResponse<FormDtos.FormResponse> update(@AuthenticationPrincipal CurrentUser user,
             @PathVariable UUID id, @Valid @RequestBody FormDtos.SaveFormRequest request,
             jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Form saved", formService.update(user, id, request), http.getRequestURI());
    }

    @PostMapping("/{id}/publish")
    public ApiResponse<FormDtos.FormResponse> publish(@AuthenticationPrincipal CurrentUser user,
             @PathVariable UUID id, jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Form published", formService.publish(user, id), http.getRequestURI());
    }

    @PostMapping("/{id}/archive")
    public ApiResponse<FormDtos.FormResponse> archive(@AuthenticationPrincipal CurrentUser user,
             @PathVariable UUID id, jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Form archived", formService.archive(user, id), http.getRequestURI());
    }

    @GetMapping("/{id}/submissions")
    public ApiResponse<Page<FormDtos.SubmissionResponse>> submissions(@AuthenticationPrincipal CurrentUser user,
             @PathVariable UUID id, Pageable pageable, jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Submissions loaded", formService.submissions(user, id, pageable), http.getRequestURI());
    }
}
