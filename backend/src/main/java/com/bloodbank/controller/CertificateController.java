package com.bloodbank.controller;

import com.bloodbank.dto.CertificateDto;
import com.bloodbank.entity.User;
import com.bloodbank.repository.UserRepository;
import com.bloodbank.security.UserPrincipal;
import com.bloodbank.service.CertificateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Certificates", description = "Donation certificate generation, verification, and retrieval")
public class CertificateController {

    private final CertificateService certificateService;
    private final UserRepository userRepository;

    @GetMapping("/certificates/my")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "Get all verified donation certificates for the logged-in donor")
    public ResponseEntity<List<CertificateDto.Response>> getMyCertificates(
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        return ResponseEntity.ok(certificateService.getMyCertificates(currentUser.getId()));
    }

    @GetMapping("/certificates/{id}")
    @PreAuthorize("hasAnyRole('DONOR', 'BLOOD_BANK_STAFF', 'ADMIN')")
    @Operation(summary = "Get certificate by ID with strict ownership validation")
    public ResponseEntity<CertificateDto.Response> getCertificateById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        return ResponseEntity.ok(certificateService.getCertificateById(
                id,
                currentUser.getId(),
                currentUser.getRole().name()
        ));
    }

    @GetMapping("/certificates/verify/{code}")
    @Operation(summary = "Public verification endpoint for certificate authenticity check")
    public ResponseEntity<CertificateDto.Response> verifyCertificate(
            @PathVariable String code
    ) {
        return ResponseEntity.ok(certificateService.getCertificateByVerificationCode(code));
    }

    @PostMapping("/donations/{id}/verify-completion")
    @PreAuthorize("hasAnyRole('BLOOD_BANK_STAFF', 'ADMIN')")
    @Operation(summary = "Staff verifies completed donation and issues official certificate of appreciation")
    public ResponseEntity<CertificateDto.Response> verifyDonationCompletion(
            @PathVariable Long id,
            @RequestBody(required = false) CertificateDto.VerifyCompletionRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User staffUser = userRepository.findById(currentUser.getId()).orElse(null);
        return ResponseEntity.ok(certificateService.verifyAndIssueCertificate(id, staffUser, request));
    }
}

