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
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FormServiceTest {
    private FormRepository forms;
    private FormVersionRepository versions;
    private FormSubmissionRepository submissions;
    private FormService service;
    private final ObjectMapper mapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        forms = mock(FormRepository.class);
        versions = mock(FormVersionRepository.class);
        submissions = mock(FormSubmissionRepository.class);
        service = new FormService(forms, versions, submissions, mapper);
    }

    @Test
    void submissionRejectsMissingRequiredAnswer() throws Exception {
        var schema = mapper.readTree("""
                {"fields":[{"id":"f1","key":"email","label":"Email","type":"EMAIL","required":true}]}
                """);
        var form = new FormDefinition(UUID.randomUUID(), UUID.randomUUID(), "Signup", null, schema);
        form.setPublicToken("public-token");
        form.setStatus("PUBLISHED");
        when(forms.findByPublicTokenAndStatus("public-token", "PUBLISHED")).thenReturn(Optional.of(form));
        when(versions.findFirstByFormIdOrderByVersionNumberDesc(form.getId()))
                .thenReturn(Optional.of(new FormVersion(form.getId(), 1, schema, form.getCreatedBy())));

        ApiException error = assertThrows(ApiException.class,
                () -> service.submit("public-token", mapper.createObjectNode()));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
        verify(submissions, never()).save(any(FormSubmission.class));
    }

    @Test
    void tenantCannotReadAnotherOrganizationsForm() {
        UUID organization = UUID.randomUUID();
        UUID formId = UUID.randomUUID();
        when(forms.findByIdAndOrganizationId(formId, organization)).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class,
                () -> service.get(new CurrentUser(UUID.randomUUID(), organization, "ADMIN"), formId));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(forms).findByIdAndOrganizationId(formId, organization);
    }

    @Test
    void publishCreatesImmutableSnapshotAndPublicToken() throws Exception {
        var schema = mapper.readTree("""
                {"fields":[{"id":"f1","key":"name","label":"Name","type":"TEXT"}]}
                """);
        var form = new FormDefinition(UUID.randomUUID(), UUID.randomUUID(), "Contact", null, schema);
        when(forms.findByIdAndOrganizationId(form.getId(), form.getOrganizationId())).thenReturn(Optional.of(form));
        when(versions.findFirstByFormIdOrderByVersionNumberDesc(form.getId())).thenReturn(Optional.empty());
        when(versions.save(any(FormVersion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(forms.save(any(FormDefinition.class))).thenAnswer(invocation -> invocation.getArgument(0));
        CurrentUser actor = new CurrentUser(form.getCreatedBy(), form.getOrganizationId(), "ADMIN");

        FormDtos.FormResponse published = service.publish(actor, form.getId());

        assertEquals("PUBLISHED", published.status());
        assertEquals(32, published.publicToken().length());
        verify(versions).save(any(FormVersion.class));
        verify(forms).save(form);
    }
}
