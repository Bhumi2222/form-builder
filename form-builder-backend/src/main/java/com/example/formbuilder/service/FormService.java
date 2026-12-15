package com.example.formbuilder.service;

import com.example.formbuilder.dto.FormDtos;
import com.example.formbuilder.entity.FormDefinition;
import com.example.formbuilder.entity.FormSubmission;
import com.example.formbuilder.entity.FormVersion;
import com.example.formbuilder.exception.ApiException;
import com.example.formbuilder.repository.FormRepository;
import com.example.formbuilder.repository.FormSubmissionRepository;
import com.example.formbuilder.repository.FormVersionRepository;
import com.example.formbuilder.security.CurrentUser;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Service
public class FormService {
    private static final Set<String> ALLOWED_TYPES = Set.of("TEXT", "TEXTAREA", "EMAIL", "NUMBER",
            "PHONE", "URL", "RADIO", "CHECKBOX", "DROPDOWN", "DATE", "TIME", "RATING", "YES_NO",
            "PARAGRAPH", "DIVIDER");
    private final FormRepository forms;
    private final FormVersionRepository versions;
    private final FormSubmissionRepository submissions;
    private final ObjectMapper objectMapper;
    private final SecureRandom secureRandom = new SecureRandom();

    public FormService(FormRepository forms, FormVersionRepository versions,
                       FormSubmissionRepository submissions, ObjectMapper objectMapper) {
        this.forms = forms;
        this.versions = versions;
        this.submissions = submissions;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public FormDtos.FormResponse create(CurrentUser user, FormDtos.SaveFormRequest request) {
        validateSchema(request.schema());
        return toResponse(forms.save(new FormDefinition(user.organizationId(), user.id(),
                request.title().trim(), request.description(), request.schema())));
    }

    @Transactional(readOnly = true)
    public Page<FormDtos.FormResponse> list(CurrentUser user, Pageable pageable) {
        return forms.findAllByOrganizationId(user.organizationId(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public FormDtos.FormResponse get(CurrentUser user, UUID id) {
        return toResponse(requireForm(user, id));
    }

    @Transactional
    public FormDtos.FormResponse update(CurrentUser user, UUID id, FormDtos.SaveFormRequest request) {
        FormDefinition form = requireForm(user, id);
        if (!form.getStatus().equals("DRAFT")) {
            throw new ApiException(HttpStatus.CONFLICT, "Published forms are immutable; duplicate to create a draft");
        }
        validateSchema(request.schema());
        form.setTitle(request.title().trim());
        form.setDescription(request.description());
        form.setSchema(request.schema());
        form.setUpdatedAt(java.time.Instant.now());
        return toResponse(forms.save(form));
    }

    @Transactional
    public FormDtos.FormResponse publish(CurrentUser user, UUID id) {
        FormDefinition form = requireForm(user, id);
        if (!form.getStatus().equals("DRAFT")) {
            throw new ApiException(HttpStatus.CONFLICT, "Only draft forms can be published");
        }
        validateSchema(form.getSchema());
        int nextVersion = versions.findFirstByFormIdOrderByVersionNumberDesc(id)
                .map(version -> version.getVersionNumber() + 1).orElse(1);
        versions.save(new FormVersion(id, nextVersion, form.getSchema(), user.id()));
        byte[] tokenBytes = new byte[24];
        secureRandom.nextBytes(tokenBytes);
        form.setPublicToken(Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes));
        form.setStatus("PUBLISHED");
        form.setUpdatedAt(java.time.Instant.now());
        return toResponse(forms.save(form));
    }

    @Transactional
    public FormDtos.FormResponse archive(CurrentUser user, UUID id) {
        FormDefinition form = requireForm(user, id);
        form.setStatus("ARCHIVED");
        form.setPublicToken(null);
        form.setUpdatedAt(java.time.Instant.now());
        return toResponse(forms.save(form));
    }

    @Transactional(readOnly = true)
    public FormDtos.PublicFormResponse getPublished(String token) {
        FormDefinition form = forms.findByPublicTokenAndStatus(token, "PUBLISHED")
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Published form was not found"));
        FormVersion version = versions.findFirstByFormIdOrderByVersionNumberDesc(form.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Published form version was not found"));
        return new FormDtos.PublicFormResponse(form.getId(), form.getTitle(), form.getDescription(),
                version.getSchema(), version.getVersionNumber());
    }

    @Transactional
    public FormDtos.SubmissionResponse submit(String token, JsonNode answers) {
        FormDefinition form = forms.findByPublicTokenAndStatus(token, "PUBLISHED")
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Published form was not found"));
        FormVersion version = versions.findFirstByFormIdOrderByVersionNumberDesc(form.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Published form version was not found"));
        validateAnswers(version.getSchema(), answers);
        FormSubmission submission = submissions.save(new FormSubmission(form.getId(), form.getOrganizationId(),
                version.getId(), answers));
        return new FormDtos.SubmissionResponse(submission.getId(), submission.getSubmittedAt(), submission.getAnswers());
    }

    @Transactional(readOnly = true)
    public Page<FormDtos.SubmissionResponse> submissions(CurrentUser user, UUID formId, Pageable pageable) {
        requireForm(user, formId);
        return submissions.findAllByFormIdAndOrganizationId(formId, user.organizationId(), pageable)
                .map(submission -> new FormDtos.SubmissionResponse(submission.getId(),
                        submission.getSubmittedAt(), submission.getAnswers()));
    }

    private FormDefinition requireForm(CurrentUser user, UUID id) {
        return forms.findByIdAndOrganizationId(id, user.organizationId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Form was not found"));
    }

    private void validateSchema(JsonNode schema) {
        if (schema == null || !schema.isObject() || !schema.path("fields").isArray()
                || schema.path("fields").size() > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Form schema must contain a fields array");
        }
        Set<String> keys = new HashSet<>();
        Set<String> ids = new HashSet<>();
        for (JsonNode field : schema.path("fields")) {
            String id = field.path("id").asText("");
            String key = field.path("key").asText("");
            String type = field.path("type").asText("");
            String label = field.path("label").asText("");
            if (!field.isObject() || id.isBlank() || id.length() > 64
                    || !key.matches("[A-Za-z][A-Za-z0-9_]{0,63}")
                    || label.isBlank() || label.length() > 500 || !ALLOWED_TYPES.contains(type)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Each field needs an id, key, label and supported type");
            }
            if (!keys.add(key) || !ids.add(id)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Field IDs and keys must be unique");
            }
            if (Set.of("RADIO", "CHECKBOX", "DROPDOWN").contains(type)) {
                JsonNode options = field.path("options");
                if (!options.isArray() || options.isEmpty() || options.size() > 100) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Choice fields need between 1 and 100 options");
                }
            }
        }
    }

    private void validateAnswers(JsonNode schema, JsonNode answers) {
        if (answers == null || !answers.isObject()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Answers must be a JSON object");
        }
        Set<String> allowedKeys = new HashSet<>();
        schema.path("fields").forEach(field -> allowedKeys.add(field.path("key").asText()));
        answers.fieldNames().forEachRemaining(key -> {
            if (!allowedKeys.contains(key)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown answer field: " + key);
            }
        });
        for (JsonNode field : schema.path("fields")) {
            String key = field.path("key").asText();
            String type = field.path("type").asText();
            JsonNode value = answers.get(key);
            if (field.path("required").asBoolean(false)
                    && (value == null || value.isNull() || (value.isTextual() && value.asText().isBlank())
                    || (value.isArray() && value.isEmpty()))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Required field is missing: " + key);
            }
            if (value == null || value.isNull()) continue;
            switch (type) {
                case "TEXT", "TEXTAREA", "EMAIL", "PHONE", "URL", "DATE", "TIME", "RADIO", "DROPDOWN", "YES_NO" -> {
                    if (!value.isTextual() || value.asText().length() > 10_000) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid text value for field: " + key);
                    }
                    if (type.equals("EMAIL") && !value.asText().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid email for field: " + key);
                    }
                }
                case "NUMBER", "RATING" -> {
                    double numericValue;
                    try {
                        numericValue = value.isNumber() ? value.doubleValue() : Double.parseDouble(value.asText());
                    } catch (NumberFormatException exception) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid number for field: " + key);
                    }
                    if (!Double.isFinite(numericValue)
                            || (field.has("min") && numericValue < field.path("min").asDouble())
                            || (field.has("max") && numericValue > field.path("max").asDouble())) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Number is outside the allowed range for field: " + key);
                    }
                }
                case "CHECKBOX" -> {
                    if (!value.isArray() || !field.path("options").isArray()
                            || !isAllowedChoice(value, field.path("options"))) {
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid options for field: " + key);
                    }
                }
                case "PARAGRAPH", "DIVIDER" ->
                        throw new ApiException(HttpStatus.BAD_REQUEST, "Field does not accept an answer: " + key);
                default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported field type: " + type);
            }
            if (Set.of("RADIO", "DROPDOWN").contains(type) && field.path("options").isArray()
                    && !isAllowedChoice(value, field.path("options"))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid option for field: " + key);
            }
            if (value.isTextual()
                    && ((field.has("minLength") && value.asText().length() < field.path("minLength").asInt())
                    || (field.has("maxLength") && value.asText().length() > field.path("maxLength").asInt()))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Text length is outside the allowed range for field: " + key);
            }
        }
    }

    private boolean isAllowedChoice(JsonNode value, JsonNode options) {
        if (value.isArray()) {
            Set<String> selectedValues = new HashSet<>();
            for (JsonNode selected : value) {
                if (!selected.isTextual() || !containsOption(options, selected.asText())
                        || !selectedValues.add(selected.asText())) return false;
            }
            return true;
        }
        if (!value.isTextual()) return false;
        return containsOption(options, value.asText());
    }

    private boolean containsOption(JsonNode options, String selected) {
        for (JsonNode option : options) {
            String value = option.isObject() ? option.path("value").asText() : option.asText();
            if (value.equals(selected)) return true;
        }
        return false;
    }

    private FormDtos.FormResponse toResponse(FormDefinition form) {
        return new FormDtos.FormResponse(form.getId(), form.getTitle(), form.getDescription(), form.getStatus(),
                form.getSchema(), form.getPublicToken(), form.getCreatedAt(), form.getUpdatedAt());
    }
}
