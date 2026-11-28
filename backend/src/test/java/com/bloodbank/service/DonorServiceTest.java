package com.bloodbank.service;

import com.bloodbank.dto.DonationDto;
import com.bloodbank.dto.DonorProfileDto;
import com.bloodbank.entity.*;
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
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DonorServiceTest {

    @Mock
    private DonorProfileRepository donorProfileRepository;

    @Mock
    private DonationRepository donationRepository;

    @Mock
    private BloodBankRepository bloodBankRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private BloodUnitRepository bloodUnitRepository;

    @Mock
    private InventoryTransactionRepository inventoryTransactionRepository;

    @Mock
    private AuditLogRepository auditLogRepository;

    @Mock
    private CertificateService certificateService;

    @InjectMocks
    private DonorService donorService;

    private User donorUser;
    private DonorProfile donorProfile;
    private BloodBank bloodBank;
    private Donation existingDonation;

    @BeforeEach
    void setUp() {
        donorUser = User.builder()
                .id(10L)
                .email("test.donor@lifeflow.org")
                .fullName("Jane Doe")
                .phoneNumber("+1-555-0100")
                .role(Role.DONOR)
                .active(true)
                .build();

        donorProfile = DonorProfile.builder()
                .id(1L)
                .user(donorUser)
                .bloodGroup("O+")
                .dateOfBirth(LocalDate.of(1995, 5, 20))
                .gender("FEMALE")
                .address("123 Main St")
                .city("Ranaghat")
                .state("")
                .pincode("741201")
                .available(true)
                .build();

        bloodBank = BloodBank.builder()
                .id(1L)
                .name("Metro Blood Bank")
                .operatingHours("Mon-Sat 08:00 - 20:00")
                .approved(true)
                .build();

        existingDonation = Donation.builder()
                .id(100L)
                .donor(donorProfile)
                .bloodBank(bloodBank)
                .appointmentDate(LocalDate.now().plusDays(3))
                .appointmentTime("09:00 AM – 10:00 AM")
                .status("SCHEDULED")
                .build();
    }

    @Test
    @DisplayName("Successfully schedule appointment with full time slot range")
    void testScheduleAppointment_Success() {
        LocalDate appointmentDate = LocalDate.now().plusDays(2);
        DonationDto.ScheduleRequest req = new DonationDto.ScheduleRequest(
                1L,
                appointmentDate,
                "09:00 AM – 10:00 AM",
                "Fit and healthy"
        );

        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(donationRepository.existsByDonorIdAndAppointmentDateAndStatus(1L, appointmentDate, "SCHEDULED")).thenReturn(false);
        when(donationRepository.save(any(Donation.class))).thenAnswer(invocation -> {
            Donation d = invocation.getArgument(0);
            d.setId(200L);
            return d;
        });

        DonationDto.Response response = donorService.scheduleAppointment(req, donorUser);

        assertNotNull(response);
        assertEquals(200L, response.getId());
        assertEquals("09:00 AM – 10:00 AM", response.getAppointmentTime());
        assertEquals("SCHEDULED", response.getStatus());
        verify(donationRepository, times(1)).save(any(Donation.class));
        verify(notificationRepository, times(1)).save(any(Notification.class));
    }

    @Test
    @DisplayName("Reject appointment scheduling with past date")
    void testScheduleAppointment_PastDate() {
        DonationDto.ScheduleRequest req = new DonationDto.ScheduleRequest(
                1L,
                LocalDate.now().minusDays(1),
                "09:00 AM – 10:00 AM",
                null
        );

        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.scheduleAppointment(req, donorUser)
        );
        assertTrue(ex.getMessage().contains("past"));
    }

    @Test
    @DisplayName("Reject appointment scheduling for unapproved blood bank")
    void testScheduleAppointment_UnapprovedBank() {
        bloodBank.setApproved(false);
        DonationDto.ScheduleRequest req = new DonationDto.ScheduleRequest(
                1L,
                LocalDate.now().plusDays(2),
                "09:00 AM – 10:00 AM",
                null
        );

        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.scheduleAppointment(req, donorUser)
        );
        assertTrue(ex.getMessage().contains("regulatory accreditation"));
    }

    @Test
    @DisplayName("Reject appointment scheduling with duplicate booking on same date")
    void testScheduleAppointment_DuplicateOnSameDate() {
        LocalDate appointmentDate = LocalDate.now().plusDays(2);
        DonationDto.ScheduleRequest req = new DonationDto.ScheduleRequest(
                1L,
                appointmentDate,
                "09:00 AM – 10:00 AM",
                null
        );

        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(donationRepository.existsByDonorIdAndAppointmentDateAndStatus(1L, appointmentDate, "SCHEDULED")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.scheduleAppointment(req, donorUser)
        );
        assertTrue(ex.getMessage().contains("already have an active appointment"));
    }

    @Test
    @DisplayName("Reject appointment scheduling with unsupported time slot")
    void testScheduleAppointment_UnsupportedSlot() {
        DonationDto.ScheduleRequest req = new DonationDto.ScheduleRequest(
                1L,
                LocalDate.now().plusDays(2),
                "11:45 PM – 03:00 AM",
                null
        );

        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.scheduleAppointment(req, donorUser)
        );
        assertTrue(ex.getMessage().contains("Unsupported appointment time slot"));
    }

    @Test
    @DisplayName("Successfully cancel scheduled appointment and retain historical record")
    void testCancelAppointment_Success() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));
        when(donationRepository.save(any(Donation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        DonationDto.Response res = donorService.cancelAppointment(100L, 10L);

        assertEquals("CANCELLED", res.getStatus());
        assertEquals("CANCELLED", existingDonation.getStatus());
        verify(donationRepository, times(1)).save(existingDonation);
        verify(notificationRepository, times(1)).save(any(Notification.class));
    }

    @Test
    @DisplayName("Reject cancellation if user does not own the appointment")
    void testCancelAppointment_Unauthorized() {
        when(donorProfileRepository.findByUserId(99L)).thenReturn(Optional.of(
                DonorProfile.builder().id(999L).user(User.builder().id(99L).build()).build()
        ));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        assertThrows(SecurityException.class, () -> donorService.cancelAppointment(100L, 99L));
    }

    @Test
    @DisplayName("Reject cancellation on terminal (already cancelled) appointment")
    void testCancelAppointment_TerminalState() {
        existingDonation.setStatus("CANCELLED");
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                donorService.cancelAppointment(100L, 10L)
        );
        assertTrue(ex.getMessage().contains("Only scheduled appointments"));
    }

    @Test
    @DisplayName("Prove that every authoritative displayed slot (including 10:30 AM–11:30 AM) is accepted when rescheduling")
    void testEveryDisplayedSlotAcceptedWhenAvailable() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));
        when(donationRepository.save(any(Donation.class))).thenAnswer(invocation -> invocation.getArgument(0));

        LocalDate newDate = LocalDate.now().plusDays(5);

        for (String slot : DonorService.AUTHORITATIVE_SLOTS) {
            DonationDto.RescheduleRequest req = new DonationDto.RescheduleRequest(newDate, slot, 1L);
            DonationDto.Response res = donorService.rescheduleAppointment(100L, req, 10L);

            assertNotNull(res);
            assertEquals(slot, res.getAppointmentTime());
            assertEquals(newDate, res.getAppointmentDate());
        }
    }

    @Test
    @DisplayName("Reject rescheduling with unsupported time slot")
    void testReschedule_UnsupportedSlotRejected() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        LocalDate newDate = LocalDate.now().plusDays(5);
        DonationDto.RescheduleRequest req = new DonationDto.RescheduleRequest(newDate, "06:00 AM – 07:00 AM", 1L);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.rescheduleAppointment(100L, req, 10L)
        );
        assertTrue(ex.getMessage().contains("Unsupported appointment time slot"));
    }

    @Test
    @DisplayName("Reject rescheduling into a fully booked time slot")
    void testReschedule_FullyBookedSlotRejected() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        LocalDate newDate = LocalDate.now().plusDays(5);
        String targetSlot = "10:30 AM – 11:30 AM";
        DonationDto.RescheduleRequest req = new DonationDto.RescheduleRequest(newDate, targetSlot, 1L);

        when(donationRepository.countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(
                1L, newDate, targetSlot, "SCHEDULED"
        )).thenReturn((long) DonorService.DEFAULT_SLOT_CAPACITY);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.rescheduleAppointment(100L, req, 10L)
        );
        assertTrue(ex.getMessage().contains("fully booked"));
    }

    @Test
    @DisplayName("Verify that a failed reschedule leaves the original appointment completely unchanged")
    void testFailedRescheduleLeavesOriginalUnchanged() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        LocalDate originalDate = existingDonation.getAppointmentDate();
        String originalSlot = existingDonation.getAppointmentTime();
        String originalStatus = existingDonation.getStatus();

        // 1. Attempt past date
        DonationDto.RescheduleRequest pastReq = new DonationDto.RescheduleRequest(
                LocalDate.now().minusDays(2), "10:30 AM – 11:30 AM", 1L
        );
        assertThrows(IllegalArgumentException.class, () ->
                donorService.rescheduleAppointment(100L, pastReq, 10L)
        );

        // 2. Attempt unsupported slot
        DonationDto.RescheduleRequest badSlotReq = new DonationDto.RescheduleRequest(
                LocalDate.now().plusDays(4), "01:15 AM – 02:15 AM", 1L
        );
        assertThrows(IllegalArgumentException.class, () ->
                donorService.rescheduleAppointment(100L, badSlotReq, 10L)
        );

        // Verify original appointment state was preserved without any mutation
        assertEquals(originalDate, existingDonation.getAppointmentDate());
        assertEquals(originalSlot, existingDonation.getAppointmentTime());
        assertEquals(originalStatus, existingDonation.getStatus());
        verify(donationRepository, never()).save(any(Donation.class));
    }

    @Test
    @DisplayName("Facility slots endpoint returns authoritative schedule and accurate availability")
    void testGetFacilitySlots() {
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));

        LocalDate targetDate = LocalDate.now().plusDays(5);
        lenient().when(donationRepository.countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(
                eq(1L), eq(targetDate), anyString(), eq("SCHEDULED")
        )).thenReturn(0L);

        when(donationRepository.countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(
                1L, targetDate, "10:30 AM – 11:30 AM", "SCHEDULED"
        )).thenReturn(2L);

        DonationDto.FacilitySlotsResponse response = donorService.getFacilitySlots(1L, targetDate, 10L);

        assertNotNull(response);
        assertEquals(4, response.getSupportedSlots().size());
        assertTrue(response.getSupportedSlots().contains("10:30 AM – 11:30 AM"));
        assertEquals(4, response.getSlots().size());

        DonationDto.SlotAvailability slot1030 = response.getSlots().stream()
                .filter(s -> "10:30 AM – 11:30 AM".equals(s.getSlot()))
                .findFirst().orElseThrow();
        assertEquals(2L, slot1030.getBookedCount());
        assertTrue(slot1030.isAvailable());
    }

    @Test
    @DisplayName("Retrieve donor profile DTO without lazy loading issues and with accurate location")
    void testGetProfileDtoByUserId() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));

        DonorProfileDto.Response dto = donorService.getProfileDtoByUserId(10L);

        assertNotNull(dto);
        assertEquals("Jane Doe", dto.getFullName());
        assertEquals("Ranaghat", dto.getCity());
        assertEquals("", dto.getState());
        assertEquals("O+", dto.getBloodGroup());
    }

    @Test
    @DisplayName("Donation history returns only COMPLETED verified donations, never SCHEDULED appointments")
    void testGetMyDonationHistory_OnlyCompletedDonations() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));

        Donation completed = Donation.builder()
                .id(201L)
                .donor(donorProfile)
                .bloodBank(bloodBank)
                .appointmentDate(LocalDate.of(2026, 7, 15))
                .appointmentTime("10:30 AM – 11:30 AM")
                .status("COMPLETED")
                .unitsDonated(1)
                .build();

        when(donationRepository.findByDonorIdAndStatusOrderByAppointmentDateDesc(1L, "COMPLETED"))
                .thenReturn(List.of(completed));

        List<DonationDto.Response> history = donorService.getMyDonationHistory(10L);

        assertNotNull(history);
        assertEquals(1, history.size());
        assertEquals("COMPLETED", history.get(0).getStatus());
        assertEquals(201L, history.get(0).getId());
    }

    @Test
    @DisplayName("Appointments endpoint returns all appointment bookings including SCHEDULED")
    void testGetMyAppointments() {
        when(donorProfileRepository.findByUserId(10L)).thenReturn(Optional.of(donorProfile));
        when(donationRepository.findByDonorIdOrderByAppointmentDateDesc(1L))
                .thenReturn(List.of(existingDonation));

        List<DonationDto.Response> appointments = donorService.getMyAppointments(10L);

        assertNotNull(appointments);
        assertEquals(1, appointments.size());
        assertEquals("SCHEDULED", appointments.get(0).getStatus());
    }

    @Test
    @DisplayName("Screen and collect with PASSED outcome completes donation and inwards blood unit")
    void testScreenAndCollect_Passed() {
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));
        when(donationRepository.save(any(Donation.class))).thenAnswer(inv -> inv.getArgument(0));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> inv.getArgument(0));

        DonationDto.ScreenAndCollectRequest req = DonationDto.ScreenAndCollectRequest.builder()
                .screeningOutcome("PASSED")
                .hemoglobinLevel(new BigDecimal("13.5"))
                .bloodPressure("120/80")
                .unitsDonated(1)
                .componentType("WHOLE_BLOOD")
                .screeningNotes("Healthy donor verified on-site")
                .issueCertificate(false)
                .build();

        User staffUser = User.builder().id(2L).fullName("Elena Rostova").role(Role.BLOOD_BANK_STAFF).build();
        DonationDto.Response response = donorService.screenAndCollect(100L, req, staffUser);

        assertNotNull(response);
        assertEquals("COMPLETED", response.getStatus());
        assertEquals(1, response.getUnitsDonated());
        assertEquals(new BigDecimal("13.5"), response.getHemoglobinLevel());
        assertEquals("120/80", response.getBloodPressure());
        verify(bloodUnitRepository, times(1)).save(any(BloodUnit.class));
        verify(inventoryTransactionRepository, times(1)).save(any(InventoryTransaction.class));
        verify(donorProfileRepository, times(1)).save(donorProfile);
    }

    @Test
    @DisplayName("Screen and collect with DEFERRED outcome marks appointment DEFERRED and collects zero units")
    void testScreenAndCollect_Deferred() {
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));
        when(donationRepository.save(any(Donation.class))).thenAnswer(inv -> inv.getArgument(0));

        DonationDto.ScreenAndCollectRequest req = DonationDto.ScreenAndCollectRequest.builder()
                .screeningOutcome("DEFERRED")
                .hemoglobinLevel(new BigDecimal("11.8"))
                .bloodPressure("145/95")
                .screeningNotes("Elevated blood pressure and low hemoglobin")
                .build();

        User staffUser = User.builder().id(2L).fullName("Elena Rostova").role(Role.BLOOD_BANK_STAFF).build();
        DonationDto.Response response = donorService.screenAndCollect(100L, req, staffUser);

        assertNotNull(response);
        assertEquals("DEFERRED", response.getStatus());
        assertEquals(0, response.getUnitsDonated());
        verify(bloodUnitRepository, never()).save(any(BloodUnit.class));
        verify(inventoryTransactionRepository, never()).save(any(InventoryTransaction.class));
    }

    @Test
    @DisplayName("Screen and collect rejects PASSED outcome if hemoglobin is below clinical standard 12.5 g/dL")
    void testScreenAndCollect_LowHemoglobinPassedRejected() {
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        DonationDto.ScreenAndCollectRequest req = DonationDto.ScreenAndCollectRequest.builder()
                .screeningOutcome("PASSED")
                .hemoglobinLevel(new BigDecimal("11.5")) // Below 12.5 standard!
                .bloodPressure("120/80")
                .build();

        User staffUser = User.builder().id(2L).fullName("Elena Rostova").role(Role.BLOOD_BANK_STAFF).build();
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                donorService.screenAndCollect(100L, req, staffUser)
        );
        assertTrue(ex.getMessage().contains("below the regulatory threshold"));
    }

    @Test
    @DisplayName("Screen and collect rejects already completed appointment")
    void testScreenAndCollect_AlreadyCompletedRejected() {
        existingDonation.setStatus("COMPLETED");
        when(donationRepository.findById(100L)).thenReturn(Optional.of(existingDonation));

        DonationDto.ScreenAndCollectRequest req = DonationDto.ScreenAndCollectRequest.builder()
                .screeningOutcome("PASSED")
                .hemoglobinLevel(new BigDecimal("13.0"))
                .bloodPressure("120/80")
                .build();

        User staffUser = User.builder().id(2L).fullName("Elena Rostova").role(Role.BLOOD_BANK_STAFF).build();
        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                donorService.screenAndCollect(100L, req, staffUser)
        );
        assertTrue(ex.getMessage().contains("already been verified and marked COMPLETED"));
    }
}
