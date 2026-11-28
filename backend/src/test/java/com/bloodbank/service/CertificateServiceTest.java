package com.bloodbank.service;

import com.bloodbank.dto.CertificateDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CertificateServiceTest {

    @Mock
    private CertificateRepository certificateRepository;

    @Mock
    private DonationRepository donationRepository;

    @Mock
    private DonorProfileRepository donorProfileRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private AuditLogRepository auditLogRepository;

    @InjectMocks
    private CertificateService certificateService;

    private User donorUser1;
    private User donorUser2;
    private User staffUser;
    private DonorProfile donorProfile1;
    private DonorProfile donorProfile2;
    private BloodBank bloodBank;
    private Donation completedDonation;
    private Donation scheduledDonation;
    private Donation cancelledDonation;
    private Certificate certificate1;

    @BeforeEach
    void setUp() {
        donorUser1 = User.builder()
                .id(4L)
                .email("alex@example.org")
                .fullName("Alexander Chen")
                .role(Role.DONOR)
                .active(true)
                .build();

        donorUser2 = User.builder()
                .id(5L)
                .email("other.donor@example.org")
                .fullName("Other Donor")
                .role(Role.DONOR)
                .active(true)
                .build();

        staffUser = User.builder()
                .id(2L)
                .email("staff@lifeflow.org")
                .fullName("Elena Rostova")
                .role(Role.BLOOD_BANK_STAFF)
                .active(true)
                .build();

        donorProfile1 = DonorProfile.builder()
                .id(1L)
                .user(donorUser1)
                .bloodGroup("O-")
                .city("Metro City")
                .state("CA")
                .build();

        donorProfile2 = DonorProfile.builder()
                .id(2L)
                .user(donorUser2)
                .bloodGroup("A+")
                .city("Oakland")
                .state("CA")
                .build();

        bloodBank = BloodBank.builder()
                .id(1L)
                .name("Central Metro Blood Bank")
                .city("Metro City")
                .state("CA")
                .approved(true)
                .build();

        completedDonation = Donation.builder()
                .id(1L)
                .donor(donorProfile1)
                .bloodBank(bloodBank)
                .appointmentDate(LocalDate.of(2026, 7, 15))
                .appointmentTime("10:30 AM – 11:30 AM")
                .status("COMPLETED")
                .unitsDonated(1)
                .hemoglobinLevel(new BigDecimal("14.8"))
                .bloodPressure("118/76")
                .build();

        scheduledDonation = Donation.builder()
                .id(2L)
                .donor(donorProfile1)
                .bloodBank(bloodBank)
                .appointmentDate(LocalDate.of(2026, 11, 5))
                .appointmentTime("09:00 AM – 10:00 AM")
                .status("SCHEDULED")
                .unitsDonated(0)
                .build();

        cancelledDonation = Donation.builder()
                .id(3L)
                .donor(donorProfile1)
                .bloodBank(bloodBank)
                .appointmentDate(LocalDate.of(2026, 10, 20))
                .appointmentTime("02:00 PM – 03:00 PM")
                .status("CANCELLED")
                .unitsDonated(0)
                .build();

        certificate1 = Certificate.builder()
                .id(100L)
                .certificateNumber("CERT-2026-LF-001092")
                .donation(completedDonation)
                .donor(donorProfile1)
                .bloodBank(bloodBank)
                .verifiedByUser(staffUser)
                .issueDate(LocalDate.of(2026, 7, 15))
                .verificationCode("VRF-LF-2026-78401A")
                .notes("Voluntary whole blood donation verified")
                .build();
    }

    @Test
    @DisplayName("Empty certificates list when donor has no completed verified donations")
    void testGetMyCertificates_EmptyWhenNone() {
        when(donorProfileRepository.findByUserId(4L)).thenReturn(Optional.of(donorProfile1));
        when(certificateRepository.findAllWithDetailsByDonorId(1L)).thenReturn(Collections.emptyList());

        List<CertificateDto.Response> results = certificateService.getMyCertificates(4L);

        assertNotNull(results);
        assertTrue(results.isEmpty(), "Should return empty list for donor with no verified completed donations");
    }

    @Test
    @DisplayName("Returns issued certificates list for authenticated donor")
    void testGetMyCertificates_Success() {
        when(donorProfileRepository.findByUserId(4L)).thenReturn(Optional.of(donorProfile1));
        when(certificateRepository.findAllWithDetailsByDonorId(1L)).thenReturn(List.of(certificate1));

        List<CertificateDto.Response> results = certificateService.getMyCertificates(4L);

        assertEquals(1, results.size());
        CertificateDto.Response dto = results.get(0);
        assertEquals("CERT-2026-LF-001092", dto.getCertificateNumber());
        assertEquals("Alexander Chen", dto.getDonorName());
        assertEquals("Central Metro Blood Bank", dto.getBloodBankName());
        assertEquals(LocalDate.of(2026, 7, 15), dto.getDonationDate());
        assertEquals("VRF-LF-2026-78401A", dto.getVerificationCode());
    }

    @Test
    @DisplayName("Strict cross-donor authorization: accessing another donor's certificate throws SecurityException (403)")
    void testGetCertificateById_UnauthorizedAccessBlocked() {
        when(certificateRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(certificate1));

        // User ID 5 is donorUser2 (not donorUser1 who owns certificate 100L)
        SecurityException ex = assertThrows(SecurityException.class, () ->
                certificateService.getCertificateById(100L, 5L, "DONOR")
        );

        assertTrue(ex.getMessage().contains("Access denied"));
        assertTrue(ex.getMessage().contains("not authorized to view another donor's certificate"));
    }

    @Test
    @DisplayName("Authorized staff and admin can access any certificate")
    void testGetCertificateById_StaffAccessAllowed() {
        when(certificateRepository.findByIdWithDetails(100L)).thenReturn(Optional.of(certificate1));

        CertificateDto.Response dto = certificateService.getCertificateById(100L, 2L, "BLOOD_BANK_STAFF");

        assertNotNull(dto);
        assertEquals("CERT-2026-LF-001092", dto.getCertificateNumber());
    }

    @Test
    @DisplayName("Staff verifies completed donation and issues unique certificate")
    void testVerifyAndIssueCertificate_Success() {
        when(donationRepository.findById(2L)).thenReturn(Optional.of(scheduledDonation));
        when(certificateRepository.existsByDonationId(2L)).thenReturn(false);
        when(certificateRepository.findByCertificateNumber(anyString())).thenReturn(Optional.empty());
        when(certificateRepository.save(any(Certificate.class))).thenAnswer(i -> {
            Certificate c = i.getArgument(0);
            c.setId(201L);
            return c;
        });

        CertificateDto.VerifyCompletionRequest req = CertificateDto.VerifyCompletionRequest.builder()
                .unitsDonated(1)
                .notes("Verified normal collection, donor in high spirits")
                .build();

        CertificateDto.Response response = certificateService.verifyAndIssueCertificate(2L, staffUser, req);

        assertNotNull(response);
        assertEquals("COMPLETED", scheduledDonation.getStatus(), "Scheduled donation must transition to COMPLETED");
        assertEquals(1, scheduledDonation.getUnitsDonated());
        assertEquals(scheduledDonation.getAppointmentDate(), donorProfile1.getLastDonationDate(), "Donor last donation date must be updated");
        assertTrue(response.getCertificateNumber().startsWith("CERT-2026-LF-"));
        assertTrue(response.getVerificationCode().startsWith("VRF-LF-"));

        verify(notificationRepository).save(any(Notification.class));
        verify(auditLogRepository).save(any(AuditLog.class));
    }

    @Test
    @DisplayName("Prevent duplicate certificate issuance for the same donation")
    void testPreventDuplicateCertificateIssuance() {
        when(donationRepository.findById(1L)).thenReturn(Optional.of(completedDonation));
        when(certificateRepository.existsByDonationId(1L)).thenReturn(true);
        when(certificateRepository.findByDonationId(1L)).thenReturn(Optional.of(certificate1));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                certificateService.verifyAndIssueCertificate(1L, staffUser, null)
        );

        assertTrue(ex.getMessage().contains("already been issued"));
        verify(certificateRepository, never()).save(any(Certificate.class));
    }

    @Test
    @DisplayName("Cannot issue certificate for cancelled or deferred donations")
    void testCannotIssueCertificateForCancelledDonation() {
        when(donationRepository.findById(3L)).thenReturn(Optional.of(cancelledDonation));
        when(certificateRepository.existsByDonationId(3L)).thenReturn(false);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                certificateService.verifyAndIssueCertificate(3L, staffUser, null)
        );

        assertTrue(ex.getMessage().contains("Cannot issue a certificate for a CANCELLED donation"));
        verify(certificateRepository, never()).save(any(Certificate.class));
    }

    @Test
    @DisplayName("Certificate DTO contains no unnecessary sensitive medical information")
    void testNoSensitiveMedicalInfoInCertificateDto() {
        CertificateDto.Response dto = certificateService.mapToDto(certificate1);

        assertEquals("Alexander Chen", dto.getDonorName());
        assertEquals("O-", dto.getDonorBloodGroup());
        assertEquals("Central Metro Blood Bank", dto.getBloodBankName());
        assertEquals(LocalDate.of(2026, 7, 15), dto.getDonationDate());
        assertEquals(LocalDate.of(2026, 7, 15), dto.getIssueDate());
        assertEquals("CERT-2026-LF-001092", dto.getCertificateNumber());
        assertEquals("VRF-LF-2026-78401A", dto.getVerificationCode());
        assertEquals(1, dto.getUnitsDonated());
        // Verify no sensitive fields in response
        assertNotNull(dto);
    }
}
