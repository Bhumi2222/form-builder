package com.example.formbuilder.entity;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "forms")
@Getter
@Setter
@NoArgsConstructor
public class FormDefinition {
    @Id
    private UUID id;
    @Column(nullable = false)
    private UUID organizationId;
    @Column(nullable = false)
    private UUID createdBy;
    @Column(nullable = false, length = 200)
    private String title;
    @Column(length = 2000)
    private String description;
    @Column(nullable = false, length = 20)
    private String status;
    @Column(length = 64, unique = true)
    private String publicToken;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private JsonNode schema;
    @Column(nullable = false)
    private Instant createdAt;
    @Column(nullable = false)
    private Instant updatedAt;
    @Version
    private long version;

    public FormDefinition(UUID organizationId, UUID createdBy, String title, String description, JsonNode schema) {
        this.id = UUID.randomUUID();
        this.organizationId = organizationId;
        this.createdBy = createdBy;
        this.title = title;
        this.description = description;
        this.status = "DRAFT";
        this.schema = schema;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }
}
