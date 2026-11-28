package com.bloodbank.controller;

import com.bloodbank.dto.BloodRequestDto;
import com.bloodbank.dto.ReservationDto;
import com.bloodbank.entity.RequestStatus;
import com.bloodbank.entity.User;
import com.bloodbank.repository.UserRepository;
import com.bloodbank.security.UserPrincipal;
import com.bloodbank.service.BloodRequestService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
@Tag(name = "Blood Requests", description = "Blood requisition submission, state machine transitions, and unit issuance")
public class BloodRequestController {

    private final BloodRequestService bloodRequestService;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF', 'HOSPITAL_STAFF')")
    @Operation(summary = "List all blood requisitions with status and blood bank filtering")
    public ResponseEntity<List<BloodRequestDto.Response>> getRequests(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) Long bloodBankId
    ) {
        return ResponseEntity.ok(bloodRequestService.getRequests(status, bloodBankId));
    }

    @PostMapping
    @Operation(summary = "Submit a new clinical blood requisition")
    public ResponseEntity<BloodRequestDto.Response> createRequest(
            @Valid @RequestBody BloodRequestDto.CreateRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User user = userRepository.findById(currentUser.getId()).orElseThrow();
        return ResponseEntity.ok(bloodRequestService.createRequest(request, user));
    }

    @GetMapping("/my")
    @Operation(summary = "List all blood requests created by the authenticated requester")
    public ResponseEntity<List<BloodRequestDto.Response>> getMyRequests(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(bloodRequestService.getMyRequests(currentUser.getId()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF', 'HOSPITAL_STAFF')")
    @Operation(summary = "Transition status of a blood request (UNDER_REVIEW, APPROVED, REJECTED, CANCELLED)")
    public ResponseEntity<BloodRequestDto.Response> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody BloodRequestDto.StatusUpdate statusUpdate,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User user = userRepository.findById(currentUser.getId()).orElseThrow();
        return ResponseEntity.ok(bloodRequestService.updateStatus(id, statusUpdate.getStatus(), statusUpdate.getNotes(), user));
    }

    @PostMapping("/{id}/reservations")
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF')")
    @Operation(summary = "Atomically reserve specific blood units with pessimistic locking for an approved request")
    public ResponseEntity<BloodRequestDto.ReservationResponse> reserveUnits(
            @PathVariable Long id,
            @Valid @RequestBody ReservationDto.ReserveRequest reserveRequest,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User user = userRepository.findById(currentUser.getId()).orElseThrow();
        return ResponseEntity.ok(bloodRequestService.reserveUnitsForRequest(id, reserveRequest.getBloodUnitIds(), user));
    }

    @PostMapping("/{id}/issue")
    @PreAuthorize("hasAnyRole('ADMIN', 'BLOOD_BANK_STAFF')")
    @Operation(summary = "Formally issue reserved blood units to patient with pre-transfusion cross-matching verification")
    public ResponseEntity<BloodRequestDto.IssueResponse> issueBloodUnits(
            @PathVariable Long id,
            @RequestBody(required = false) ReservationDto.IssueRequest issueRequest,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User user = userRepository.findById(currentUser.getId()).orElseThrow();
        List<Long> unitIds = issueRequest != null ? issueRequest.getBloodUnitIds() : null;
        String notes = issueRequest != null ? issueRequest.getCrossMatchNotes() : null;
        return ResponseEntity.ok(bloodRequestService.issueBloodForRequest(id, unitIds, notes, user));
    }
}
