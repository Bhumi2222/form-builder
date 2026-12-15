package com.example.formbuilder.repository;

import com.example.formbuilder.entity.FormVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FormVersionRepository extends JpaRepository<FormVersion, UUID> {
    List<FormVersion> findAllByFormIdOrderByVersionNumberDesc(UUID formId);
    Optional<FormVersion> findFirstByFormIdOrderByVersionNumberDesc(UUID formId);
}
