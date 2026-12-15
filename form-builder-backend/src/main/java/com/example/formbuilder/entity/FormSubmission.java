package com.example.formbuilder.entity;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "form_submissions")
@Getter
@Setter
@NoArgsConstructor
public class FormSubmission {
    @Id
    private UUID id;
    @Column(nullable = false)
    private UUID formId;
    @Column(nullable = false)
    private UUID organizationId;
    @Column(nullable = false)
    private UUID formVersionId;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private JsonNode answers;
    @Column(nullable = false)
    private Instant submittedAt;

    public FormSubmission(UUID formId, UUID organizationId, UUID formVersionId, JsonNode answers) {
        this.id = UUID.randomUUID();
        this.formId = formId;
        this.organizationId = organizationId;
        this.formVersionId = formVersionId;
        this.answers = answers.deepCopy();
        this.submittedAt = Instant.now();
    }
}
