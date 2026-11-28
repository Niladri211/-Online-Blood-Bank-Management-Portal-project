package com.bloodbank.controller;

import com.bloodbank.entity.BloodBank;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.BloodBankRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/blood-banks")
@RequiredArgsConstructor
@Tag(name = "Blood Bank Facilities", description = "Endpoints for blood bank directory, onboarding, and regulatory approval")
public class BloodBankController {

    private final BloodBankRepository bloodBankRepository;

    @GetMapping
    @Operation(summary = "List certified blood banks with optional city filter")
    public ResponseEntity<List<BloodBank>> getBloodBanks(
            @RequestParam(required = false) String city,
            @RequestParam(required = false, defaultValue = "true") boolean approvedOnly
    ) {
        if (approvedOnly) {
            if (city != null && !city.isBlank()) {
                return ResponseEntity.ok(bloodBankRepository.findByCityIgnoreCaseAndApprovedTrue(city.trim()));
            }
            return ResponseEntity.ok(bloodBankRepository.findByApprovedTrue());
        }
        return ResponseEntity.ok(bloodBankRepository.findAll());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Register a new blood bank facility (Requires ADMIN)")
    public ResponseEntity<BloodBank> createBloodBank(@Valid @RequestBody BloodBank bloodBank) {
        bloodBank.setApproved(false);
        BloodBank saved = bloodBankRepository.save(bloodBank);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/{id}/verify")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Regulatory accreditation verification/approval of blood bank facility")
    public ResponseEntity<BloodBank> verifyBloodBank(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        BloodBank bank = bloodBankRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found with id: " + id));

        boolean isApproved = body.getOrDefault("isApproved", true);
        bank.setApproved(isApproved);
        BloodBank saved = bloodBankRepository.save(bank);
        return ResponseEntity.ok(saved);
    }
}
