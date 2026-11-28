package com.bloodbank.controller;

import com.bloodbank.entity.Hospital;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.HospitalRepository;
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
@RequestMapping("/api/hospitals")
@RequiredArgsConstructor
@Tag(name = "Hospital Directory", description = "Endpoints for accredited hospital directory and trauma center verification")
public class HospitalController {

    private final HospitalRepository hospitalRepository;

    @GetMapping
    @Operation(summary = "List accredited hospitals with optional city filter")
    public ResponseEntity<List<Hospital>> getHospitals(
            @RequestParam(required = false) String city,
            @RequestParam(required = false, defaultValue = "true") boolean approvedOnly
    ) {
        if (approvedOnly) {
            if (city != null && !city.isBlank()) {
                return ResponseEntity.ok(hospitalRepository.findByCityIgnoreCaseAndApprovedTrue(city.trim()));
            }
            return ResponseEntity.ok(hospitalRepository.findByApprovedTrue());
        }
        return ResponseEntity.ok(hospitalRepository.findAll());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Register a new hospital partner (Requires ADMIN)")
    public ResponseEntity<Hospital> createHospital(@Valid @RequestBody Hospital hospital) {
        hospital.setApproved(false);
        Hospital saved = hospitalRepository.save(hospital);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/{id}/verify")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Accreditation license verification of hospital partner")
    public ResponseEntity<Hospital> verifyHospital(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        Hospital hosp = hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found with id: " + id));

        boolean isApproved = body.getOrDefault("isApproved", true);
        hosp.setApproved(isApproved);
        Hospital saved = hospitalRepository.save(hosp);
        return ResponseEntity.ok(saved);
    }
}
