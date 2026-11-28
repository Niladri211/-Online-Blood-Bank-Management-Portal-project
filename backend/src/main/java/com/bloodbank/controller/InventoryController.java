package com.bloodbank.controller;

import com.bloodbank.dto.BloodUnitDto;
import com.bloodbank.entity.ComponentType;
import com.bloodbank.entity.InventoryTransaction;
import com.bloodbank.entity.UnitStatus;
import com.bloodbank.entity.User;
import com.bloodbank.repository.InventoryTransactionRepository;
import com.bloodbank.repository.UserRepository;
import com.bloodbank.security.UserPrincipal;
import com.bloodbank.service.InventoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
@Tag(name = "Inventory Management", description = "Blood unit stock, availability queries, and inward entries")
public class InventoryController {

    private final InventoryService inventoryService;
    private final InventoryTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    @GetMapping("/availability")
    @Operation(summary = "Search currently available, unreserved, non-expired blood units and availability matrix")
    public ResponseEntity<BloodUnitDto.AvailabilityResponse> getAvailability(
            @RequestParam(required = false) String bloodGroup,
            @RequestParam(required = false) ComponentType componentType,
            @RequestParam(required = false) Long bloodBankId
    ) {
        return ResponseEntity.ok(inventoryService.getAvailabilitySummary(bloodGroup, componentType, bloodBankId));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF')")
    @Operation(summary = "List all blood units in inventory with optional status and blood group filtering")
    public ResponseEntity<List<BloodUnitDto.Response>> getInventory(
            @RequestParam(required = false) UnitStatus status,
            @RequestParam(required = false) String bloodGroup,
            @RequestParam(required = false) Long bloodBankId
    ) {
        return ResponseEntity.ok(inventoryService.getAllInventory(status, bloodGroup, bloodBankId));
    }

    @PostMapping("/units")
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF')")
    @Operation(summary = "Inward recording of verified blood unit with 5-point pathogen screening")
    public ResponseEntity<BloodUnitDto.Response> registerUnit(
            @Valid @RequestBody BloodUnitDto.CreateUnit request,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        User performingUser = null;
        if (userPrincipal != null) {
            performingUser = userRepository.findById(userPrincipal.getId()).orElse(null);
        }
        return ResponseEntity.ok(inventoryService.registerUnit(request, performingUser));
    }

    @PatchMapping("/units/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF')")
    @Operation(summary = "Update blood unit status (QUARANTINED, DISCARDED, AVAILABLE) with laboratory audit trail")
    public ResponseEntity<BloodUnitDto.Response> updateUnitStatus(
            @PathVariable Long id,
            @Valid @RequestBody BloodUnitDto.StatusUpdate statusUpdate,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        User performingUser = null;
        if (userPrincipal != null) {
            performingUser = userRepository.findById(userPrincipal.getId()).orElse(null);
        }
        return ResponseEntity.ok(inventoryService.updateUnitStatus(id, statusUpdate, performingUser));
    }

    @GetMapping("/transactions")
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF')")
    @Operation(summary = "Audit trail of all inventory inward, reservation, and issuance transactions")
    public ResponseEntity<List<BloodUnitDto.InventoryTransactionResponse>> getTransactions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(inventoryService.getAllTransactions(page, size));
    }
}
