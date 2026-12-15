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
@Table(name = "form_versions")
@Getter
@Setter
@NoArgsConstructor
public class FormVersion {
    @Id
    private UUID id;
    @Column(nullable = false)
    private UUID formId;
    @Column(nullable = false)
    private int versionNumber;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private JsonNode schema;
    @Column(nullable = false)
    private Instant publishedAt;
    @Column(nullable = false)
    private UUID publishedBy;

    public FormVersion(UUID formId, int versionNumber, JsonNode schema, UUID publishedBy) {
        this.id = UUID.randomUUID();
        this.formId = formId;
        this.versionNumber = versionNumber;
        this.schema = schema.deepCopy();
        this.publishedAt = Instant.now();
        this.publishedBy = publishedBy;
    }
}
