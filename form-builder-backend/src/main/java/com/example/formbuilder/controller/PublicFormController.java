package com.example.formbuilder.controller;

import com.example.formbuilder.dto.ApiResponse;
import com.example.formbuilder.dto.FormDtos;
import com.example.formbuilder.service.FormService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/public/forms")
public class PublicFormController {
    private final FormService formService;

    public PublicFormController(FormService formService) {
        this.formService = formService;
    }

    @GetMapping("/{token}")
    public ApiResponse<FormDtos.PublicFormResponse> get(@PathVariable String token,
                                                        jakarta.servlet.http.HttpServletRequest http) {
        return ApiResponse.ok("Published form loaded", formService.getPublished(token), http.getRequestURI());
    }

    @PostMapping("/{token}/submit")
    public ResponseEntity<ApiResponse<FormDtos.SubmissionResponse>> submit(@PathVariable String token,
            @NotNull @RequestBody JsonNode answers, jakarta.servlet.http.HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Response submitted", formService.submit(token, answers), http.getRequestURI()));
    }
}
