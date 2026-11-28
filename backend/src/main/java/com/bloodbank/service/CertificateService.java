package com.bloodbank.service;

import com.bloodbank.dto.CertificateDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CertificateService {

    private final CertificateRepository certificateRepository;
    private final DonationRepository donationRepository;
    private final DonorProfileRepository donorProfileRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;

    @Transactional(readOnly = true)
    public List<CertificateDto.Response> getMyCertificates(Long userId) {
        DonorProfile donor = donorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Donor profile not found for user ID: " + userId));

        List<Certificate> certs = certificateRepository.findAllWithDetailsByDonorId(donor.getId());
        return certs.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CertificateDto.Response getCertificateById(Long certificateId, Long currentUserId, String role) {
        Certificate cert = certificateRepository.findByIdWithDetails(certificateId)
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found with ID: " + certificateId));

        boolean isStaffOrAdmin = role != null && (role.contains("ADMIN") || role.contains("BLOOD_BANK_STAFF"));
        if (!isStaffOrAdmin) {
            Long ownerUserId = cert.getDonor().getUser().getId();
            if (!ownerUserId.equals(currentUserId)) {
                throw new SecurityException("Access denied: You are not authorized to view another donor's certificate.");
            }
        }

        return mapToDto(cert);
    }

    @Transactional(readOnly = true)
    public CertificateDto.Response getCertificateByVerificationCode(String code) {
        Certificate cert = certificateRepository.findByVerificationCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found with verification code: " + code));
        return mapToDto(cert);
    }

    @Transactional
    public CertificateDto.Response verifyAndIssueCertificate(Long donationId, User staffUser, CertificateDto.VerifyCompletionRequest req) {
        Donation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation record not found with ID: " + donationId));

        // Prevent duplicate certificate issuance
        if (certificateRepository.existsByDonationId(donationId)) {
            Certificate existing = certificateRepository.findByDonationId(donationId).orElseThrow();
            throw new IllegalStateException("A certificate has already been issued for this donation (Certificate ID: " +
                    existing.getCertificateNumber() + ").");
        }

        // Validate status transition: cannot issue certificate for cancelled or deferred donations
        String currentStatus = donation.getStatus();
        if ("CANCELLED".equalsIgnoreCase(currentStatus) || "DEFERRED".equalsIgnoreCase(currentStatus)) {
            throw new IllegalStateException("Cannot issue a certificate for a " + currentStatus + " donation.");
        }

        // If donation was SCHEDULED, mark it COMPLETED now
        if ("SCHEDULED".equalsIgnoreCase(currentStatus)) {
            donation.setStatus("COMPLETED");
            int units = (req != null && req.getUnitsDonated() != null && req.getUnitsDonated() > 0) ? req.getUnitsDonated() : 1;
            donation.setUnitsDonated(units);
            if (req != null && req.getHemoglobinLevel() != null) {
                donation.setHemoglobinLevel(req.getHemoglobinLevel());
            }
            if (req != null && req.getBloodPressure() != null && !req.getBloodPressure().isBlank()) {
                donation.setBloodPressure(req.getBloodPressure().trim());
            }
            if (req != null && req.getNotes() != null && !req.getNotes().isBlank()) {
                donation.setScreeningNotes(req.getNotes().trim());
            }
            
            // Update donor profile last donation date
            DonorProfile donor = donation.getDonor();
            donor.setLastDonationDate(donation.getAppointmentDate());
            donorProfileRepository.save(donor);
            donationRepository.save(donation);
        }

        // Generate unique certificate reference and verification code
        int year = donation.getAppointmentDate().getYear();
        String certNumber = String.format("CERT-%d-LF-%06d", year, donation.getId());
        // In case of any conflict, add unique suffix
        if (certificateRepository.findByCertificateNumber(certNumber).isPresent()) {
            certNumber = String.format("CERT-%d-LF-%06d-%s", year, donation.getId(), UUID.randomUUID().toString().substring(0, 4).toUpperCase());
        }

        String verificationCode = "VRF-LF-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();

        String notes = (req != null && req.getNotes() != null && !req.getNotes().isBlank())
                ? req.getNotes()
                : "Voluntary blood donation verified by clinical blood bank staff";

        Certificate certificate = Certificate.builder()
                .certificateNumber(certNumber)
                .donation(donation)
                .donor(donation.getDonor())
                .bloodBank(donation.getBloodBank())
                .verifiedByUser(staffUser)
                .issueDate(LocalDate.now())
                .verificationCode(verificationCode)
                .notes(notes)
                .build();

        Certificate saved = certificateRepository.save(certificate);

        // Send in-app notification to donor
        Notification notification = Notification.builder()
                .user(donation.getDonor().getUser())
                .title("Donation Certificate Issued")
                .message("Congratulations! Your Certificate of Appreciation (" + certNumber + ") for your donation at " +
                        donation.getBloodBank().getName() + " is now available in your Donor Dashboard.")
                .type("APPOINTMENT")
                .referenceUrl("/donor/certificates")
                .build();
        notificationRepository.save(notification);

        // Security & Compliance Audit Log
        AuditLog audit = AuditLog.builder()
                .user(staffUser)
                .userEmail(staffUser != null ? staffUser.getEmail() : "system")
                .role(staffUser != null ? staffUser.getRole().name() : "SYSTEM")
                .action("CERTIFICATE_ISSUED")
                .entityName("Certificate")
                .entityId(certNumber)
                .details(String.format("Issued certificate %s for donation ID %d to donor %s (donorId=%d)",
                        certNumber, donation.getId(), donation.getDonor().getUser().getFullName(), donation.getDonor().getId()))
                .build();
        auditLogRepository.save(audit);

        return mapToDto(saved);
    }

    public CertificateDto.Response mapToDto(Certificate c) {
        return CertificateDto.Response.builder()
                .id(c.getId())
                .certificateNumber(c.getCertificateNumber())
                .donationId(c.getDonation().getId())
                .donorId(c.getDonor().getId())
                .donorName(c.getDonor().getUser().getFullName())
                .donorBloodGroup(c.getDonor().getBloodGroup())
                .bloodBankId(c.getBloodBank().getId())
                .bloodBankName(c.getBloodBank().getName())
                .bloodBankCity(c.getBloodBank().getCity())
                .bloodBankState(c.getBloodBank().getState())
                .donationDate(c.getDonation().getAppointmentDate())
                .issueDate(c.getIssueDate())
                .verificationCode(c.getVerificationCode())
                .verifiedByStaffName(c.getVerifiedByUser() != null ? c.getVerifiedByUser().getFullName() : "Authorized Blood Bank Staff")
                .notes(c.getNotes())
                .unitsDonated(c.getDonation().getUnitsDonated() != null ? c.getDonation().getUnitsDonated() : 1)
                .certificateUrl(c.getCertificateUrl())
                .createdAt(c.getCreatedAt())
                .build();
    }
}

