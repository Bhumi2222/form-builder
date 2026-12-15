package com.example.formbuilder.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class FormDtos {
    private FormDtos() { }

    public record SaveFormRequest(@NotBlank @Size(max = 200) String title,
                                  @Size(max = 2000) String description,
                                  @NotNull JsonNode schema) { }
    public record FormResponse(UUID id, String title, String description, String status, JsonNode schema,
                               String publicToken, Instant createdAt, Instant updatedAt) { }
    public record PublicFormResponse(UUID id, String title, String description, JsonNode schema, int version) { }
    public record SubmissionResponse(UUID id, Instant submittedAt, JsonNode answers) { }
}
