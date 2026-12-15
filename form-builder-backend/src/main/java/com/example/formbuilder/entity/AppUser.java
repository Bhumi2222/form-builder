package com.example.formbuilder.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "app_users")
@Getter
@Setter
@NoArgsConstructor
public class AppUser {
    @Id
    private UUID id;
    @Column(nullable = false)
    private UUID organizationId;
    @Column(nullable = false, unique = true, length = 254)
    private String email;
    @Column(nullable = false)
    private String passwordHash;
    @Column(nullable = false, length = 32)
    private String role;
    @Column(nullable = false)
    private boolean active;
    @Column(nullable = false)
    private Instant createdAt;

    public AppUser(UUID organizationId, String email, String passwordHash, String role) {
        this.id = UUID.randomUUID();
        this.organizationId = organizationId;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.active = true;
        this.createdAt = Instant.now();
    }
}
