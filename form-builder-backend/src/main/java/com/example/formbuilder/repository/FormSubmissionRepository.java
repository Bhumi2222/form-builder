package com.example.formbuilder.repository;

import com.example.formbuilder.entity.FormSubmission;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface FormSubmissionRepository extends JpaRepository<FormSubmission, UUID> {
    Page<FormSubmission> findAllByFormIdAndOrganizationId(UUID formId, UUID organizationId, Pageable pageable);
    long countByFormId(UUID formId);
}
