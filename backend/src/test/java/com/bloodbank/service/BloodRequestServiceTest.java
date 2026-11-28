package com.bloodbank.service;

import com.bloodbank.dto.BloodRequestDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.InsufficientInventoryException;
import com.bloodbank.exception.InvalidStatusTransitionException;
import com.bloodbank.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BloodRequestServiceTest {

    @Mock
    private BloodRequestRepository bloodRequestRepository;

    @Mock
    private BloodBankRepository bloodBankRepository;

    @Mock
    private HospitalRepository hospitalRepository;

    @Mock
    private BloodReservationRepository bloodReservationRepository;

    @Mock
    private BloodUnitRepository bloodUnitRepository;

    @Mock
    private InventoryTransactionRepository transactionRepository;

    @Mock
    private InventoryService inventoryService;

    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private BloodRequestService bloodRequestService;

    private User requester;
    private User staff;
    private BloodBank bloodBank;
    private BloodRequest bloodRequest;
    private BloodUnit unit1;

    @BeforeEach
    void setUp() {
        requester = User.builder().id(10L).email("requester@test.org").role(Role.REQUESTER).fullName("John Doe").build();
        staff = User.builder().id(20L).email("staff@test.org").role(Role.BLOOD_BANK_STAFF).fullName("Jane Staff").build();
        bloodBank = BloodBank.builder().id(1L).name("Central Hub").build();

        bloodRequest = BloodRequest.builder()
                .id(100L)
                .requestNumber("REQ-100")
                .requester(requester)
                .bloodBank(bloodBank)
                .patientName("Alice Smith")
                .bloodGroup("O+")
                .componentType(ComponentType.PACKED_RBC)
                .unitsRequested(2)
                .unitsAllocated(0)
                .unitsIssued(0)
                .urgencyLevel(UrgencyLevel.CRITICAL_EMERGENCY)
                .status(RequestStatus.PENDING)
                .build();

        unit1 = BloodUnit.builder()
                .id(501L)
                .unitBarcode("BU-501")
                .bloodBank(bloodBank)
                .bloodGroup("O+")
                .componentType(ComponentType.PACKED_RBC)
                .status(UnitStatus.AVAILABLE)
                .expiryDate(LocalDate.now().plusDays(10))
                .build();
    }

    @Test
    @DisplayName("Should successfully create a new blood request and trigger notification")
    void createRequest_Success() {
        BloodRequestDto.CreateRequest dto = new BloodRequestDto.CreateRequest();
        dto.setPatientName("Alice Smith");
        dto.setBloodGroup("O+");
        dto.setComponentType(ComponentType.PACKED_RBC);
        dto.setUnitsRequested(2);
        dto.setUrgencyLevel(UrgencyLevel.CRITICAL_EMERGENCY);
        dto.setReason("Severe acute hemorrhage");
        dto.setBloodBankId(1L);

        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(bloodRequestRepository.save(any(BloodRequest.class))).thenAnswer(invocation -> {
            BloodRequest req = invocation.getArgument(0);
            req.setId(100L);
            return req;
        });

        BloodRequestDto.Response response = bloodRequestService.createRequest(dto, requester);

        assertNotNull(response);
        assertEquals("Alice Smith", response.getPatientName());
        assertEquals(RequestStatus.PENDING, response.getStatus());
        verify(notificationRepository, times(1)).save(any(Notification.class));
    }

    @Test
    @DisplayName("Should reject invalid direct transition from PENDING to FULFILLED without issuance")
    void updateStatus_DirectFulfilled_ThrowsException() {
        when(bloodRequestRepository.findById(100L)).thenReturn(Optional.of(bloodRequest));

        assertThrows(InvalidStatusTransitionException.class, () -> {
            bloodRequestService.updateStatus(100L, RequestStatus.FULFILLED, "Direct fulfillment attempt", staff);
        });

        verify(bloodRequestRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should reject issuance when blood units were not previously reserved")
    void issueBloodForRequest_NoReservation_ThrowsException() {
        bloodRequest.setStatus(RequestStatus.APPROVED);
        when(bloodRequestRepository.findById(100L)).thenReturn(Optional.of(bloodRequest));
        when(bloodReservationRepository.findByBloodRequestIdAndStatus(100L, "ACTIVE"))
                .thenReturn(List.of()); // No active reservations

        assertThrows(InsufficientInventoryException.class, () -> {
            bloodRequestService.issueBloodForRequest(100L, List.of(501L), "Cross-matched", staff);
        });

        verify(inventoryService, never()).issueUnitsAtomically(any(), any(), any());
    }

    @Test
    @DisplayName("Should successfully issue blood when valid reservation exists")
    void issueBloodForRequest_WithReservation_Success() {
        bloodRequest.setStatus(RequestStatus.APPROVED);
        bloodRequest.setUnitsAllocated(1);

        BloodReservation reservation = BloodReservation.builder()
                .id(1L)
                .bloodRequest(bloodRequest)
                .bloodUnit(unit1)
                .status("ACTIVE")
                .expiresAt(LocalDateTime.now().plusHours(24))
                .build();

        when(bloodRequestRepository.findById(100L)).thenReturn(Optional.of(bloodRequest));
        when(bloodReservationRepository.findByBloodRequestIdAndStatus(100L, "ACTIVE"))
                .thenReturn(List.of(reservation));
        when(bloodRequestRepository.save(any(BloodRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bloodUnitRepository.findAllById(List.of(501L))).thenReturn(List.of(unit1));

        BloodRequestDto.IssueResponse response = bloodRequestService.issueBloodForRequest(
                100L, List.of(501L), "Cross-match verified compatible", staff
        );

        assertNotNull(response);
        assertEquals(1, bloodRequest.getUnitsIssued());
        assertEquals(RequestStatus.PARTIALLY_FULFILLED, bloodRequest.getStatus());
        assertEquals("FULFILLED", reservation.getStatus());
        verify(inventoryService, times(1)).issueUnitsAtomically(eq(List.of(501L)), eq(staff), eq("REQ-100"));
    }
}
