package com.example.formbuilder.repository;

import com.example.formbuilder.entity.FormDefinition;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface FormRepository extends JpaRepository<FormDefinition, UUID> {
    Page<FormDefinition> findAllByOrganizationId(UUID organizationId, Pageable pageable);
    Optional<FormDefinition> findByIdAndOrganizationId(UUID id, UUID organizationId);
    Optional<FormDefinition> findByPublicTokenAndStatus(String publicToken, String status);
}
