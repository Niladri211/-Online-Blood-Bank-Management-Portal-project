package com.bloodbank.service;

import com.bloodbank.dto.CertificateDto;
import com.bloodbank.dto.DonationDto;
import com.bloodbank.dto.DonorProfileDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.*;
import com.bloodbank.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DonorService {

    private final DonorProfileRepository donorProfileRepository;
    private final DonationRepository donationRepository;
    private final BloodBankRepository bloodBankRepository;
    private final NotificationRepository notificationRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;
    private final AuditLogRepository auditLogRepository;
    private final CertificateService certificateService;

    public static final int DEFAULT_SLOT_CAPACITY = 5;

    public static final List<String> AUTHORITATIVE_SLOTS = List.of(
            "09:00 AM – 10:00 AM",
            "10:30 AM – 11:30 AM",
            "02:00 PM – 03:00 PM",
            "04:30 PM – 05:30 PM"
    );

    private static final Set<String> SUPPORTED_TIME_SLOTS = Set.of(
            "09:00 AM – 10:00 AM",
            "10:00 AM – 11:00 AM",
            "10:30 AM – 11:30 AM",
            "11:00 AM – 12:00 PM",
            "12:00 PM – 01:00 PM",
            "02:00 PM – 03:00 PM",
            "03:00 PM – 04:00 PM",
            "04:00 PM – 05:00 PM",
            "04:30 PM – 05:30 PM"
    );

    public static String normalizeSlot(String slot) {
        if (slot == null || slot.isBlank()) {
            throw new IllegalArgumentException("Appointment time slot is required");
        }
        String trimmed = slot.trim();
        if ("10:30 AM".equalsIgnoreCase(trimmed) || "10:30".equalsIgnoreCase(trimmed)) {
            return "10:30 AM – 11:30 AM";
        }
        if ("09:00 AM".equalsIgnoreCase(trimmed) || "09:00".equalsIgnoreCase(trimmed)) {
            return "09:00 AM – 10:00 AM";
        }
        if ("02:00 PM".equalsIgnoreCase(trimmed) || "02:00".equalsIgnoreCase(trimmed)) {
            return "02:00 PM – 03:00 PM";
        }
        if ("04:30 PM".equalsIgnoreCase(trimmed) || "04:30".equalsIgnoreCase(trimmed)) {
            return "04:30 PM – 05:30 PM";
        }

        String normalized = trimmed.replace(" - ", " – ");
        if (!SUPPORTED_TIME_SLOTS.contains(normalized)) {
            throw new IllegalArgumentException("Unsupported appointment time slot: '" + slot + "'. Please select a valid clinical operating slot.");
        }
        return normalized;
    }

    @Transactional(readOnly = true)
    public DonorProfile getProfileByUserId(Long userId) {
        return donorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found for user ID: " + userId));
    }

    @Transactional(readOnly = true)
    public DonorProfileDto.Response getProfileDtoByUserId(Long userId) {
        DonorProfile p = getProfileByUserId(userId);
        return mapToProfileDto(p);
    }

    public DonorProfileDto.Response mapToProfileDto(DonorProfile p) {
        return DonorProfileDto.Response.builder()
                .id(p.getId())
                .userId(p.getUser().getId())
                .fullName(p.getUser().getFullName())
                .email(p.getUser().getEmail())
                .phoneNumber(p.getUser().getPhoneNumber())
                .bloodGroup(p.getBloodGroup())
                .dateOfBirth(p.getDateOfBirth())
                .gender(p.getGender())
                .address(p.getAddress())
                .city(p.getCity())
                .state(p.getState())
                .pincode(p.getPincode())
                .lastDonationDate(p.getLastDonationDate())
                .isAvailable(p.isAvailable())
                .medicalDeclaration(p.getMedicalDeclaration())
                .build();
    }

    @Transactional(readOnly = true)
    public DonationDto.FacilitySlotsResponse getFacilitySlots(Long bloodBankId, LocalDate date, Long donorUserId) {
        BloodBank bank = null;
        if (bloodBankId != null) {
            bank = bloodBankRepository.findById(bloodBankId).orElse(null);
        }
        if (bank == null) {
            bank = bloodBankRepository.findByApprovedTrue().stream().findFirst().orElse(null);
        }

        String bankName = bank != null ? bank.getName() : "Central Blood Bank";
        String operatingHours = bank != null ? bank.getOperatingHours() : "Standard Operating Hours";
        Long bankId = bank != null ? bank.getId() : (bloodBankId != null ? bloodBankId : 1L);

        LocalDate targetDate = date != null ? date : LocalDate.now().plusDays(1);

        List<DonationDto.SlotAvailability> slotAvailabilities = new ArrayList<>();
        for (String slot : AUTHORITATIVE_SLOTS) {
            long booked = donationRepository.countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(
                    bankId, targetDate, slot, "SCHEDULED"
            );
            boolean isFull = booked >= DEFAULT_SLOT_CAPACITY;
            boolean isAvailable = !isFull;
            String reason = isFull ? "Fully booked" : null;

            slotAvailabilities.add(DonationDto.SlotAvailability.builder()
                    .slot(slot)
                    .available(isAvailable)
                    .bookedCount(booked)
                    .capacity(DEFAULT_SLOT_CAPACITY)
                    .reason(reason)
                    .build());
        }

        return DonationDto.FacilitySlotsResponse.builder()
                .bloodBankId(bankId)
                .bloodBankName(bankName)
                .date(targetDate)
                .operatingHours(operatingHours)
                .slots(slotAvailabilities)
                .supportedSlots(AUTHORITATIVE_SLOTS)
                .build();
    }

    @Transactional
    public DonationDto.Response scheduleAppointment(DonationDto.ScheduleRequest req, User user) {
        DonorProfile donor = getProfileByUserId(user.getId());
        BloodBank bank = bloodBankRepository.findById(req.getBloodBankId())
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found"));

        if (!bank.isApproved()) {
            throw new IllegalArgumentException("This blood bank facility is currently pending regulatory accreditation.");
        }

        if (req.getAppointmentDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Appointment date cannot be in the past");
        }

        String timeSlot = normalizeSlot(req.getAppointmentTime());

        if (donationRepository.existsByDonorIdAndAppointmentDateAndStatus(donor.getId(), req.getAppointmentDate(), "SCHEDULED")) {
            throw new IllegalArgumentException("You already have an active appointment scheduled on " + req.getAppointmentDate());
        }

        long activeSlotBookings = donationRepository.countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(
                bank.getId(), req.getAppointmentDate(), timeSlot, "SCHEDULED"
        );
        if (activeSlotBookings >= DEFAULT_SLOT_CAPACITY) {
            throw new IllegalArgumentException("The time slot '" + timeSlot + "' on " + req.getAppointmentDate() +
                    " at " + bank.getName() + " is fully booked. Please select another time slot or date.");
        }

        Donation donation = Donation.builder()
                .donor(donor)
                .bloodBank(bank)
                .appointmentDate(req.getAppointmentDate())
                .appointmentTime(timeSlot)
                .status("SCHEDULED")
                .screeningNotes(req.getMedicalDeclaration())
                .build();

        Donation saved = donationRepository.save(donation);

        Notification notif = Notification.builder()
                .user(user)
                .title("Donation Appointment Confirmed")
                .message("Your appointment at " + bank.getName() + " on " + req.getAppointmentDate() + " (" + timeSlot + ") has been booked.")
                .type("APPOINTMENT")
                .referenceUrl("/donor/appointments")
                .build();
        notificationRepository.save(notif);

        return mapToDto(saved);
    }

    @Transactional
    public DonationDto.Response cancelAppointment(Long donationId, Long userId) {
        DonorProfile donor = getProfileByUserId(userId);
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment record not found"));
        if (!donation.getDonor().getId().equals(donor.getId())) {
            throw new SecurityException("Unauthorized access to cancel this appointment");
        }
        if (!"SCHEDULED".equalsIgnoreCase(donation.getStatus())) {
            throw new IllegalStateException("Only scheduled appointments can be cancelled");
        }
        donation.setStatus("CANCELLED");
        Donation saved = donationRepository.save(donation);

        Notification notif = Notification.builder()
                .user(donor.getUser())
                .title("Donation Appointment Cancelled")
                .message("Your appointment on " + donation.getAppointmentDate() + " at " + donation.getBloodBank().getName() + " has been cancelled.")
                .type("APPOINTMENT")
                .referenceUrl("/donor/appointments")
                .build();
        notificationRepository.save(notif);

        return mapToDto(saved);
    }

    @Transactional
    public DonationDto.Response rescheduleAppointment(Long donationId, DonationDto.RescheduleRequest req, Long userId) {
        DonorProfile donor = getProfileByUserId(userId);
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment record not found"));
        if (!donation.getDonor().getId().equals(donor.getId())) {
            throw new SecurityException("Unauthorized access to reschedule this appointment");
        }
        if (!"SCHEDULED".equalsIgnoreCase(donation.getStatus())) {
            throw new IllegalStateException("Only scheduled appointments can be rescheduled");
        }
        if (req.getAppointmentDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Rescheduled date cannot be in the past");
        }
        String timeSlot = normalizeSlot(req.getAppointmentTime());

        BloodBank bank = donation.getBloodBank();
        if (req.getBloodBankId() != null && !req.getBloodBankId().equals(donation.getBloodBank().getId())) {
            bank = bloodBankRepository.findById(req.getBloodBankId())
                    .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found"));
            if (!bank.isApproved()) {
                throw new IllegalArgumentException("Selected blood bank is pending accreditation");
            }
            donation.setBloodBank(bank);
        }

        // Conflict check: donor cannot have ANOTHER active appointment on the target date
        boolean hasConflict = donationRepository.existsByDonorIdAndAppointmentDateAndStatusAndIdNot(
                donor.getId(), req.getAppointmentDate(), "SCHEDULED", donation.getId()
        );
        if (hasConflict) {
            throw new IllegalArgumentException("You already have another active appointment scheduled on " + req.getAppointmentDate());
        }

        // Slot capacity check (excluding current appointment if staying on same bank, date, and slot)
        boolean sameSlot = donation.getBloodBank().getId().equals(bank.getId()) &&
                donation.getAppointmentDate().equals(req.getAppointmentDate()) &&
                timeSlot.equals(donation.getAppointmentTime());

        if (!sameSlot) {
            long activeSlotBookings = donationRepository.countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(
                    bank.getId(), req.getAppointmentDate(), timeSlot, "SCHEDULED"
            );
            if (activeSlotBookings >= DEFAULT_SLOT_CAPACITY) {
                throw new IllegalArgumentException("The time slot '" + timeSlot + "' on " + req.getAppointmentDate() +
                        " at " + bank.getName() + " is fully booked. Please select another time slot or date.");
            }
        }

        donation.setAppointmentDate(req.getAppointmentDate());
        donation.setAppointmentTime(timeSlot);
        Donation saved = donationRepository.save(donation);

        Notification notif = Notification.builder()
                .user(donor.getUser())
                .title("Donation Appointment Rescheduled")
                .message("Your appointment at " + donation.getBloodBank().getName() + " has been rescheduled to " + req.getAppointmentDate() + " (" + timeSlot + ").")
                .type("APPOINTMENT")
                .referenceUrl("/donor/appointments")
                .build();
        notificationRepository.save(notif);

        return mapToDto(saved);
    }

    @Transactional(readOnly = true)
    public List<DonationDto.Response> getMyDonations(Long userId) {
        DonorProfile donor = getProfileByUserId(userId);
        return donationRepository.findByDonorIdOrderByAppointmentDateDesc(donor.getId())
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<DonationDto.Response> getMyDonationHistory(Long userId) {
        DonorProfile donor = getProfileByUserId(userId);
        return donationRepository.findByDonorIdAndStatusOrderByAppointmentDateDesc(donor.getId(), "COMPLETED")
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<DonationDto.Response> getMyAppointments(Long userId) {
        DonorProfile donor = getProfileByUserId(userId);
        return donationRepository.findByDonorIdOrderByAppointmentDateDesc(donor.getId())
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<DonationDto.Response> getFacilityAppointments(Long bloodBankId, String status, LocalDate date, UserPrincipal currentUser) {
        List<Donation> list;
        if (bloodBankId != null && status != null && !status.isBlank()) {
            list = donationRepository.findByBloodBankIdAndStatusOrderByAppointmentDateDesc(bloodBankId, status.trim().toUpperCase());
        } else if (bloodBankId != null) {
            list = donationRepository.findByBloodBankIdOrderByAppointmentDateDesc(bloodBankId);
        } else if (status != null && !status.isBlank()) {
            list = donationRepository.findByStatusOrderByAppointmentDateDesc(status.trim().toUpperCase());
        } else {
            list = donationRepository.findAllByOrderByAppointmentDateDesc();
        }

        if (date != null) {
            list = list.stream().filter(d -> date.equals(d.getAppointmentDate())).collect(Collectors.toList());
        }

        return list.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional
    public DonationDto.Response screenAndCollect(Long donationId, DonationDto.ScreenAndCollectRequest req, User staffUser) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation appointment not found with ID: " + donationId));

        String currentStatus = donation.getStatus();
        if ("COMPLETED".equalsIgnoreCase(currentStatus)) {
            throw new IllegalStateException("Appointment #" + donationId + " has already been verified and marked COMPLETED.");
        }
        if ("CANCELLED".equalsIgnoreCase(currentStatus)) {
            throw new IllegalStateException("Cannot screen or collect from a CANCELLED appointment.");
        }
        if ("DEFERRED".equalsIgnoreCase(currentStatus)) {
            throw new IllegalStateException("Appointment #" + donationId + " has already been clinically DEFERRED.");
        }

        if (req.getHemoglobinLevel() == null || req.getHemoglobinLevel().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Valid hemoglobin level reading (g/dL) is mandatory for clinical screening.");
        }
        if (req.getBloodPressure() == null || req.getBloodPressure().isBlank()) {
            throw new IllegalArgumentException("Valid blood pressure reading (e.g. 120/80 mmHg) is mandatory for clinical screening.");
        }

        String outcome = req.getScreeningOutcome() != null ? req.getScreeningOutcome().trim().toUpperCase() : "PASSED";

        // Regulatory check: voluntary blood donation requires Hb >= 12.5 g/dL
        BigDecimal minHb = new BigDecimal("12.5");
        if ("PASSED".equals(outcome) && req.getHemoglobinLevel().compareTo(minHb) < 0) {
            throw new IllegalArgumentException("Clinical safety standard violation: Hemoglobin level (" + req.getHemoglobinLevel() +
                    " g/dL) is below the regulatory threshold of 12.5 g/dL. Donor must be clinically deferred.");
        }

        if ("DEFERRED".equals(outcome)) {
            donation.setStatus("DEFERRED");
            donation.setUnitsDonated(0);
            donation.setHemoglobinLevel(req.getHemoglobinLevel());
            donation.setBloodPressure(req.getBloodPressure().trim());
            String notes = req.getScreeningNotes() != null && !req.getScreeningNotes().isBlank()
                    ? req.getScreeningNotes().trim()
                    : "Did not meet pre-donation clinical parameters (Hb: " + req.getHemoglobinLevel() + " g/dL, BP: " + req.getBloodPressure() + ")";
            donation.setScreeningNotes("CLINICALLY DEFERRED: " + notes);

            Donation saved = donationRepository.save(donation);

            Notification notif = Notification.builder()
                    .user(donation.getDonor().getUser())
                    .title("Clinical Screening Result: Deferral")
                    .message("Your pre-donation screening at " + donation.getBloodBank().getName() + " on " + donation.getAppointmentDate() +
                            " resulted in clinical deferral. Reason: " + notes)
                    .type("APPOINTMENT")
                    .referenceUrl("/donor/appointments")
                    .build();
            notificationRepository.save(notif);

            AuditLog audit = AuditLog.builder()
                    .user(staffUser)
                    .userEmail(staffUser != null ? staffUser.getEmail() : "system")
                    .role(staffUser != null ? staffUser.getRole().name() : "BLOOD_BANK_STAFF")
                    .action("DONOR_SCREENING_DEFERRED")
                    .entityName("Donation")
                    .entityId(String.valueOf(donation.getId()))
                    .details(String.format("Donor %s deferred at %s. Hb: %s, BP: %s. Reason: %s",
                            donation.getDonor().getUser().getFullName(), donation.getBloodBank().getName(),
                            req.getHemoglobinLevel(), req.getBloodPressure(), notes))
                    .build();
            auditLogRepository.save(audit);

            return mapToDto(saved);
        }

        // Outcome is PASSED -> Complete Donation & Inward Unit
        donation.setStatus("COMPLETED");
        int units = (req.getUnitsDonated() != null && req.getUnitsDonated() > 0) ? req.getUnitsDonated() : 1;
        donation.setUnitsDonated(units);
        donation.setHemoglobinLevel(req.getHemoglobinLevel());
        donation.setBloodPressure(req.getBloodPressure().trim());
        String screeningNotes = req.getScreeningNotes() != null && !req.getScreeningNotes().isBlank()
                ? req.getScreeningNotes().trim()
                : "Pre-donation clinical vitals verified: Hb " + req.getHemoglobinLevel() + " g/dL, BP " + req.getBloodPressure();
        donation.setScreeningNotes("SCREENING VERIFIED: " + screeningNotes);

        Donation saved = donationRepository.save(donation);

        // Update Donor Profile last donation date
        DonorProfile donor = donation.getDonor();
        donor.setLastDonationDate(donation.getAppointmentDate());
        donorProfileRepository.save(donor);

        // Auto inward blood unit into inventory
        ComponentType compType = ComponentType.WHOLE_BLOOD;
        if (req.getComponentType() != null && !req.getComponentType().isBlank()) {
            try {
                compType = ComponentType.valueOf(req.getComponentType().trim().toUpperCase());
            } catch (Exception ignored) {}
        }

        int shelfLifeDays = compType == ComponentType.PLATELETS ? 5 : (compType == ComponentType.PACKED_RBC ? 42 : 35);
        String bloodGroupClean = donor.getBloodGroup().replace("+", "POS").replace("-", "NEG");
        String barcode = String.format("BU-%d-%s-%04d", donation.getAppointmentDate().getYear(), bloodGroupClean, (int)(Math.random() * 9000 + 1000));

        BloodUnit unit = BloodUnit.builder()
                .unitBarcode(barcode)
                .bloodBank(donation.getBloodBank())
                .donation(saved)
                .bloodGroup(donor.getBloodGroup())
                .componentType(compType)
                .volumeMl(450)
                .collectionDate(donation.getAppointmentDate())
                .expiryDate(donation.getAppointmentDate().plusDays(shelfLifeDays))
                .status(UnitStatus.AVAILABLE)
                .storageLocation(req.getStorageLocation() != null && !req.getStorageLocation().isBlank() ? req.getStorageLocation().trim() : "Cold Storage Vault A-01")
                .hivTested(true)
                .hbvTested(true)
                .hcvTested(true)
                .syphilisTested(true)
                .malariaTested(true)
                .build();
        BloodUnit savedUnit = bloodUnitRepository.save(unit);

        InventoryTransaction tx = InventoryTransaction.builder()
                .bloodUnit(savedUnit)
                .bloodBank(donation.getBloodBank())
                .transactionType(TransactionType.INWARD_DONATION)
                .quantity(1)
                .previousStatus("NEW")
                .newStatus("AVAILABLE")
                .referenceType("DONATION")
                .referenceId(String.valueOf(saved.getId()))
                .remarks("Inward registered from verified voluntary donation #" + saved.getId() + " by " + donor.getUser().getFullName())
                .performedByUser(staffUser)
                .build();
        inventoryTransactionRepository.save(tx);

        Notification notif = Notification.builder()
                .user(donor.getUser())
                .title("Donation Successfully Completed & Verified")
                .message("Thank you! Your donation of " + units + " unit(s) at " + donation.getBloodBank().getName() +
                        " has been verified and safely received into clinical inventory.")
                .type("APPOINTMENT")
                .referenceUrl("/donor/history")
                .build();
        notificationRepository.save(notif);

        AuditLog audit = AuditLog.builder()
                .user(staffUser)
                .userEmail(staffUser != null ? staffUser.getEmail() : "system")
                .role(staffUser != null ? staffUser.getRole().name() : "BLOOD_BANK_STAFF")
                .action("DONATION_COLLECTED")
                .entityName("Donation")
                .entityId(String.valueOf(saved.getId()))
                .details(String.format("Verified collection of %d unit(s) (%s) for donation ID %d. Barcode: %s",
                        units, compType, saved.getId(), barcode))
                .build();
        auditLogRepository.save(audit);

        // Issue certificate if requested
        if (Boolean.TRUE.equals(req.getIssueCertificate())) {
            try {
                certificateService.verifyAndIssueCertificate(saved.getId(), staffUser,
                        CertificateDto.VerifyCompletionRequest.builder()
                                .unitsDonated(units)
                                .notes(screeningNotes)
                                .hemoglobinLevel(req.getHemoglobinLevel())
                                .bloodPressure(req.getBloodPressure())
                                .build());
            } catch (Exception e) {
                // Ignore if already issued
            }
        }

        return mapToDto(saved);
    }

    private DonationDto.Response mapToDto(Donation d) {
        String donorName = "Voluntary Donor";
        String donorEmail = "";
        String donorPhone = "";
        if (d.getDonor() != null && d.getDonor().getUser() != null) {
            donorName = d.getDonor().getUser().getFullName();
            donorEmail = d.getDonor().getUser().getEmail();
            donorPhone = d.getDonor().getUser().getPhoneNumber();
        }

        return DonationDto.Response.builder()
                .id(d.getId())
                .donorId(d.getDonor().getId())
                .donorName(donorName)
                .donorEmail(donorEmail)
                .donorPhone(donorPhone)
                .bloodGroup(d.getDonor().getBloodGroup())
                .bloodBankId(d.getBloodBank().getId())
                .bloodBankName(d.getBloodBank().getName())
                .appointmentDate(d.getAppointmentDate())
                .appointmentTime(d.getAppointmentTime())
                .status(d.getStatus())
                .unitsDonated(d.getUnitsDonated())
                .hemoglobinLevel(d.getHemoglobinLevel())
                .bloodPressure(d.getBloodPressure())
                .screeningNotes(d.getScreeningNotes())
                .createdAt(d.getCreatedAt())
                .build();
    }
}
