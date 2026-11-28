package com.bloodbank.service;

import com.bloodbank.dto.BloodRequestDto;
import com.bloodbank.dto.BloodUnitDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.InsufficientInventoryException;
import com.bloodbank.exception.InvalidStatusTransitionException;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BloodRequestService {

    private final BloodRequestRepository bloodRequestRepository;
    private final BloodBankRepository bloodBankRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodReservationRepository bloodReservationRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final InventoryService inventoryService;
    private final NotificationRepository notificationRepository;

    @Transactional
    public BloodRequestDto.Response createRequest(BloodRequestDto.CreateRequest dto, User requester) {
        Hospital hospital = null;
        if (dto.getHospitalId() != null) {
            hospital = hospitalRepository.findById(dto.getHospitalId()).orElse(null);
        }

        BloodBank bloodBank = null;
        if (dto.getBloodBankId() != null) {
            bloodBank = bloodBankRepository.findById(dto.getBloodBankId()).orElse(null);
        }

        String reqNumber = "REQ-" + (System.currentTimeMillis() % 1000000);

        BloodRequest request = BloodRequest.builder()
                .requestNumber(reqNumber)
                .requester(requester)
                .hospital(hospital)
                .bloodBank(bloodBank)
                .patientName(dto.getPatientName().trim())
                .patientMrn(dto.getPatientMrn() != null ? dto.getPatientMrn().trim() : "MRN-" + (10000 + (int)(Math.random() * 90000)))
                .bloodGroup(dto.getBloodGroup().trim())
                .componentType(dto.getComponentType())
                .unitsRequested(dto.getUnitsRequested())
                .unitsAllocated(0)
                .unitsIssued(0)
                .urgencyLevel(dto.getUrgencyLevel())
                .status(RequestStatus.PENDING)
                .reason(dto.getReason())
                .doctorName(dto.getDoctorName())
                .prescriptionNotes(dto.getPrescriptionNotes())
                .build();

        BloodRequest saved = bloodRequestRepository.save(request);

        Notification notification = Notification.builder()
                .user(requester)
                .title("Blood Request Logged: " + reqNumber)
                .message("Your blood request for patient " + saved.getPatientName() + " (" + saved.getBloodGroup() + ") has been submitted for laboratory review.")
                .type("REQUEST_UPDATE")
                .referenceUrl("/requests/" + saved.getId())
                .build();
        notificationRepository.save(notification);

        return mapToDto(saved);
    }

    @Transactional
    public BloodRequestDto.Response updateStatus(Long requestId, RequestStatus newStatus, String notes, User reviewer) {
        BloodRequest request = bloodRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found with id: " + requestId));

        RequestStatus currentStatus = request.getStatus();

        // Prevent modification of terminal states
        if (currentStatus == RequestStatus.FULFILLED) {
            throw new InvalidStatusTransitionException("Cannot alter status of an already fulfilled request.");
        }
        if (currentStatus == RequestStatus.REJECTED) {
            throw new InvalidStatusTransitionException("Cannot alter status of a rejected request.");
        }
        if (currentStatus == RequestStatus.CANCELLED) {
            throw new InvalidStatusTransitionException("Cannot transition a cancelled request.");
        }

        // FULFILLED and PARTIALLY_FULFILLED can only occur via the issue workflow
        if (newStatus == RequestStatus.FULFILLED || newStatus == RequestStatus.PARTIALLY_FULFILLED) {
            throw new InvalidStatusTransitionException("Requests can only be marked " + newStatus + " by formally issuing reserved blood units.");
        }

        // Strict state machine validation
        if (currentStatus == RequestStatus.PENDING) {
            if (newStatus != RequestStatus.UNDER_REVIEW && newStatus != RequestStatus.APPROVED && newStatus != RequestStatus.REJECTED && newStatus != RequestStatus.CANCELLED) {
                throw new InvalidStatusTransitionException("Pending requests can only transition to UNDER_REVIEW, APPROVED, REJECTED, or CANCELLED.");
            }
        } else if (currentStatus == RequestStatus.UNDER_REVIEW) {
            if (newStatus != RequestStatus.APPROVED && newStatus != RequestStatus.REJECTED && newStatus != RequestStatus.CANCELLED) {
                throw new InvalidStatusTransitionException("Under-review requests can only transition to APPROVED, REJECTED, or CANCELLED.");
            }
        } else if (currentStatus == RequestStatus.APPROVED) {
            if (newStatus != RequestStatus.CANCELLED) {
                throw new InvalidStatusTransitionException("Approved requests can only be cancelled or fulfilled via blood unit issuance.");
            }
        }

        // If cancelling, release any active reservations
        if (newStatus == RequestStatus.CANCELLED) {
            releaseActiveReservations(request, reviewer, "Request cancelled by user/staff");
        }

        request.setStatus(newStatus);
        if (notes != null && !notes.isBlank()) {
            request.setPrescriptionNotes((request.getPrescriptionNotes() != null ? request.getPrescriptionNotes() + " | " : "") + notes);
        }
        BloodRequest saved = bloodRequestRepository.save(request);

        Notification notification = Notification.builder()
                .user(request.getRequester())
                .title("Blood Request " + newStatus)
                .message("Your request " + request.getRequestNumber() + " is now " + newStatus + ".")
                .type("REQUEST_UPDATE")
                .referenceUrl("/requests/" + saved.getId())
                .build();
        notificationRepository.save(notification);

        return mapToDto(saved);
    }

    @Transactional
    public BloodRequestDto.ReservationResponse reserveUnitsForRequest(Long requestId, List<Long> unitIds, User staff) {
        BloodRequest request = bloodRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found with id: " + requestId));

        if (request.getStatus() != RequestStatus.APPROVED && request.getStatus() != RequestStatus.PARTIALLY_FULFILLED && request.getStatus() != RequestStatus.UNDER_REVIEW) {
            throw new InvalidStatusTransitionException("Cannot reserve units for request in status: " + request.getStatus() + ". Must be APPROVED or UNDER_REVIEW.");
        }

        int remainingDemand = request.getUnitsRequested() - request.getUnitsAllocated();
        if (unitIds.size() > remainingDemand) {
            throw new InsufficientInventoryException("Cannot reserve " + unitIds.size() + " unit(s). Remaining allocation needed is only " + remainingDemand + " unit(s).");
        }

        // Lock and reserve units atomically
        List<BloodUnit> reservedUnits = inventoryService.reserveUnitsAtomically(unitIds, staff, request.getRequestNumber());

        // Validate compatibility and location
        for (BloodUnit unit : reservedUnits) {
            if (!unit.getBloodGroup().equalsIgnoreCase(request.getBloodGroup())) {
                throw new InsufficientInventoryException("Blood group mismatch: Unit " + unit.getUnitBarcode() + " is " + unit.getBloodGroup() + ", but request is for " + request.getBloodGroup());
            }
            if (unit.getComponentType() != request.getComponentType()) {
                throw new InsufficientInventoryException("Component mismatch: Unit " + unit.getUnitBarcode() + " is " + unit.getComponentType() + ", but request requires " + request.getComponentType());
            }
            if (request.getBloodBank() != null && !unit.getBloodBank().getId().equals(request.getBloodBank().getId())) {
                throw new InsufficientInventoryException("Unit " + unit.getUnitBarcode() + " belongs to a different blood bank facility.");
            }

            // Create BloodReservation record
            BloodReservation reservation = BloodReservation.builder()
                    .bloodRequest(request)
                    .bloodUnit(unit)
                    .expiresAt(LocalDateTime.now().plusHours(48)) // 48-hour reservation window
                    .status("ACTIVE")
                    .build();
            bloodReservationRepository.save(reservation);
        }

        request.setUnitsAllocated(request.getUnitsAllocated() + reservedUnits.size());
        if (request.getStatus() == RequestStatus.UNDER_REVIEW) {
            request.setStatus(RequestStatus.APPROVED);
        }
        BloodRequest saved = bloodRequestRepository.save(request);

        Notification notification = Notification.builder()
                .user(request.getRequester())
                .title("Blood Units Reserved")
                .message(reservedUnits.size() + " unit(s) have been reserved in laboratory storage for request " + request.getRequestNumber() + ".")
                .type("REQUEST_UPDATE")
                .referenceUrl("/requests/" + saved.getId())
                .build();
        notificationRepository.save(notification);

        List<BloodUnitDto.Response> unitResponses = reservedUnits.stream()
                .map(inventoryService::mapToResponse)
                .collect(Collectors.toList());

        return BloodRequestDto.ReservationResponse.builder()
                .message("Successfully reserved " + reservedUnits.size() + " blood units with pessimistic locking.")
                .request(mapToDto(saved))
                .reservedUnits(unitResponses)
                .build();
    }

    @Transactional
    public BloodRequestDto.IssueResponse issueBloodForRequest(Long requestId, List<Long> unitIds, String crossMatchNotes, User staff) {
        BloodRequest request = bloodRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found with id: " + requestId));

        if (request.getStatus() != RequestStatus.APPROVED && request.getStatus() != RequestStatus.PARTIALLY_FULFILLED) {
            throw new InvalidStatusTransitionException("Cannot issue blood for request in status: " + request.getStatus() + ". Request must be APPROVED or PARTIALLY_FULFILLED.");
        }

        // Find active reservations for this request
        List<BloodReservation> activeReservations = bloodReservationRepository.findByBloodRequestIdAndStatus(requestId, "ACTIVE");
        List<Long> reservedUnitIds = activeReservations.stream()
                .map(r -> r.getBloodUnit().getId())
                .collect(Collectors.toList());

        List<Long> unitsToIssue = (unitIds != null && !unitIds.isEmpty()) ? unitIds : reservedUnitIds;

        if (unitsToIssue.isEmpty()) {
            throw new InsufficientInventoryException("No reserved units found to issue for request " + request.getRequestNumber() + ". Please reserve units before formal issuance.");
        }

        // Verify that every unit to issue is indeed currently RESERVED for this request
        for (Long uid : unitsToIssue) {
            if (!reservedUnitIds.contains(uid)) {
                throw new InsufficientInventoryException("Unit ID " + uid + " is not currently reserved for request " + request.getRequestNumber() + ". Direct issuance without reservation is prohibited.");
            }
        }

        // Atomically transition units from RESERVED to ISSUED
        inventoryService.issueUnitsAtomically(unitsToIssue, staff, request.getRequestNumber());

        // Mark corresponding reservations as FULFILLED
        for (BloodReservation reservation : activeReservations) {
            if (unitsToIssue.contains(reservation.getBloodUnit().getId())) {
                reservation.setStatus("FULFILLED");
                bloodReservationRepository.save(reservation);
            }
        }

        int newlyIssued = unitsToIssue.size();
        request.setUnitsIssued(request.getUnitsIssued() + newlyIssued);

        if (request.getUnitsIssued() >= request.getUnitsRequested()) {
            request.setStatus(RequestStatus.FULFILLED);
        } else {
            request.setStatus(RequestStatus.PARTIALLY_FULFILLED);
        }

        BloodRequest saved = bloodRequestRepository.save(request);

        Notification notification = Notification.builder()
                .user(request.getRequester())
                .title("Blood Units Dispatched")
                .message(newlyIssued + " unit(s) have been cross-matched and formally issued for " + request.getPatientName() + ".")
                .type("REQUEST_UPDATE")
                .referenceUrl("/requests/" + saved.getId())
                .build();
        notificationRepository.save(notification);

        List<BloodUnit> issuedUnits = bloodUnitRepository.findAllById(unitsToIssue);
        List<BloodUnitDto.Response> unitResponses = issuedUnits.stream()
                .map(inventoryService::mapToResponse)
                .collect(Collectors.toList());

        return BloodRequestDto.IssueResponse.builder()
                .message("Successfully issued " + newlyIssued + " unit(s) with completed cross-match.")
                .request(mapToDto(saved))
                .issuedUnits(unitResponses)
                .build();
    }

    private void releaseActiveReservations(BloodRequest request, User staff, String reason) {
        List<BloodReservation> activeReservations = bloodReservationRepository.findByBloodRequestIdAndStatus(request.getId(), "ACTIVE");
        for (BloodReservation res : activeReservations) {
            res.setStatus("CANCELLED");
            bloodReservationRepository.save(res);

            BloodUnit unit = res.getBloodUnit();
            if (unit.getStatus() == UnitStatus.RESERVED) {
                unit.setStatus(UnitStatus.AVAILABLE);
                bloodUnitRepository.save(unit);

                InventoryTransaction tx = InventoryTransaction.builder()
                        .bloodUnit(unit)
                        .bloodBank(unit.getBloodBank())
                        .transactionType(TransactionType.INWARD_DONATION)
                        .quantity(1)
                        .previousStatus("RESERVED")
                        .newStatus("AVAILABLE")
                        .referenceType("RESERVATION_CANCELLED")
                        .referenceId(request.getRequestNumber())
                        .remarks("Released reservation back to stock: " + reason)
                        .performedByUser(staff)
                        .build();
                transactionRepository.save(tx);
            }
        }
        request.setUnitsAllocated(request.getUnitsIssued());
    }

    @Transactional(readOnly = true)
    public List<BloodRequestDto.Response> getRequests(RequestStatus status, Long bloodBankId) {
        List<BloodRequest> list;
        if (status != null && bloodBankId != null) {
            list = bloodRequestRepository.findByBloodBankIdAndStatus(bloodBankId, status);
        } else if (bloodBankId != null) {
            list = bloodRequestRepository.findByBloodBankId(bloodBankId);
        } else if (status != null) {
            list = bloodRequestRepository.findByStatus(status);
        } else {
            list = bloodRequestRepository.findAllByOrderByCreatedAtDesc();
        }

        return list.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BloodRequestDto.Response> getMyRequests(Long requesterId) {
        return bloodRequestRepository.findByRequesterIdOrderByCreatedAtDesc(requesterId)
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    public BloodRequestDto.Response mapToDto(BloodRequest r) {
        List<Long> reservedIds = new ArrayList<>();
        List<Long> issuedIds = new ArrayList<>();

        List<BloodReservation> reservations = bloodReservationRepository.findByBloodRequestId(r.getId());
        for (BloodReservation res : reservations) {
            if ("ACTIVE".equalsIgnoreCase(res.getStatus())) {
                reservedIds.add(res.getBloodUnit().getId());
            } else if ("FULFILLED".equalsIgnoreCase(res.getStatus())) {
                issuedIds.add(res.getBloodUnit().getId());
            }
        }

        return BloodRequestDto.Response.builder()
                .id(r.getId())
                .requestNumber(r.getRequestNumber())
                .requesterId(r.getRequester() != null ? r.getRequester().getId() : null)
                .requesterName(r.getRequester() != null ? r.getRequester().getFullName() : "Anonymous")
                .requesterEmail(r.getRequester() != null ? r.getRequester().getEmail() : "")
                .hospitalId(r.getHospital() != null ? r.getHospital().getId() : null)
                .hospitalName(r.getHospital() != null ? r.getHospital().getName() : "Direct Patient Requisition")
                .bloodBankId(r.getBloodBank() != null ? r.getBloodBank().getId() : null)
                .bloodBankName(r.getBloodBank() != null ? r.getBloodBank().getName() : "Central Inventory")
                .patientName(r.getPatientName())
                .patientMrn(r.getPatientMrn())
                .bloodGroup(r.getBloodGroup())
                .componentType(r.getComponentType())
                .unitsRequested(r.getUnitsRequested())
                .unitsAllocated(r.getUnitsAllocated())
                .unitsIssued(r.getUnitsIssued())
                .urgencyLevel(r.getUrgencyLevel())
                .status(r.getStatus())
                .reason(r.getReason())
                .doctorName(r.getDoctorName())
                .prescriptionNotes(r.getPrescriptionNotes())
                .reservedUnitIds(reservedIds)
                .issuedUnitIds(issuedIds)
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }
}
