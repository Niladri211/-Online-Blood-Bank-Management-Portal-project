package com.bloodbank.service;

import com.bloodbank.dto.BloodUnitDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.InsufficientInventoryException;
import com.bloodbank.repository.AuditLogRepository;
import com.bloodbank.repository.BloodBankRepository;
import com.bloodbank.repository.BloodUnitRepository;
import com.bloodbank.repository.InventoryTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock
    private BloodUnitRepository bloodUnitRepository;

    @Mock
    private BloodBankRepository bloodBankRepository;

    @Mock
    private InventoryTransactionRepository transactionRepository;

    @Mock
    private AuditLogRepository auditLogRepository;

    @InjectMocks
    private InventoryService inventoryService;

    private BloodUnit availableUnit;
    private BloodBank bloodBank;
    private User staffUser;

    @BeforeEach
    void setUp() {
        bloodBank = BloodBank.builder()
                .id(1L)
                .name("Central Blood Bank")
                .city("Metro City")
                .approved(true)
                .build();

        staffUser = User.builder()
                .id(2L)
                .email("staff@bloodbank.org")
                .role(Role.BLOOD_BANK_STAFF)
                .build();

        availableUnit = BloodUnit.builder()
                .id(101L)
                .unitBarcode("BU-TEST-001")
                .bloodBank(bloodBank)
                .bloodGroup("O-")
                .componentType(ComponentType.PACKED_RBC)
                .status(UnitStatus.AVAILABLE)
                .expiryDate(LocalDate.now().plusDays(20))
                .hivTested(true)
                .hbvTested(true)
                .hcvTested(true)
                .syphilisTested(true)
                .malariaTested(true)
                .build();
    }

    @Test
    @DisplayName("Should successfully reserve an available non-expired blood unit")
    void reserveUnitsAtomically_Success() {
        when(bloodUnitRepository.findAllByIdWithLock(List.of(101L)))
                .thenReturn(List.of(availableUnit));
        when(bloodUnitRepository.save(any(BloodUnit.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        List<BloodUnit> reserved = inventoryService.reserveUnitsAtomically(List.of(101L), staffUser, "REQ-1001");

        assertNotNull(reserved);
        assertEquals(1, reserved.size());
        assertEquals(UnitStatus.RESERVED, reserved.get(0).getStatus());
        verify(transactionRepository, times(1)).save(any(InventoryTransaction.class));
    }

    @Test
    @DisplayName("Should throw InsufficientInventoryException when reserving an already reserved unit")
    void reserveUnitsAtomically_AlreadyReserved_ThrowsException() {
        availableUnit.setStatus(UnitStatus.RESERVED);
        when(bloodUnitRepository.findAllByIdWithLock(List.of(101L)))
                .thenReturn(List.of(availableUnit));

        assertThrows(InsufficientInventoryException.class, () -> {
            inventoryService.reserveUnitsAtomically(List.of(101L), staffUser, "REQ-1002");
        });

        verify(bloodUnitRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw InsufficientInventoryException when unit is expired")
    void reserveUnitsAtomically_Expired_ThrowsException() {
        availableUnit.setExpiryDate(LocalDate.now().minusDays(1));
        when(bloodUnitRepository.findAllByIdWithLock(List.of(101L)))
                .thenReturn(List.of(availableUnit));

        assertThrows(InsufficientInventoryException.class, () -> {
            inventoryService.reserveUnitsAtomically(List.of(101L), staffUser, "REQ-1003");
        });
    }

    @Test
    @DisplayName("Should successfully issue reserved blood unit and log inventory transaction")
    void issueUnitsAtomically_Success() {
        availableUnit.setStatus(UnitStatus.RESERVED);
        when(bloodUnitRepository.findAllByIdWithLock(List.of(101L)))
                .thenReturn(List.of(availableUnit));

        inventoryService.issueUnitsAtomically(List.of(101L), staffUser, "REQ-1001");

        assertEquals(UnitStatus.ISSUED, availableUnit.getStatus());
        verify(bloodUnitRepository, times(1)).save(availableUnit);
        verify(transactionRepository, times(1)).save(any(InventoryTransaction.class));
    }

    @Test
    @DisplayName("Inward unit with unverified pathogen screening enters QUARANTINED status")
    void registerUnit_UnverifiedScreening_EntersQuarantine() {
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(bloodUnitRepository.existsByUnitBarcode(anyString())).thenReturn(false);
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> {
            BloodUnit u = inv.getArgument(0);
            u.setId(201L);
            return u;
        });

        BloodUnitDto.CreateUnit req = new BloodUnitDto.CreateUnit();
        req.setBloodBankId(1L);
        req.setBloodGroup("A+");
        req.setComponentType(ComponentType.PACKED_RBC);
        req.setCollectionDate(LocalDate.now());
        req.setStorageLocation("Vault A-01");
        // Pathogen screening results remain unverified (false)
        req.setHivTested(false);
        req.setHbvTested(false);
        req.setHcvTested(false);
        req.setSyphilisTested(false);
        req.setMalariaTested(false);

        BloodUnitDto.Response response = inventoryService.registerUnit(req, staffUser);

        assertNotNull(response);
        assertEquals(UnitStatus.QUARANTINED, response.getStatus());
        assertFalse(response.isScreenedSafe());
        assertNotNull(response.getUnitBarcode());
        assertTrue(response.getUnitBarcode().startsWith("BU-"));
        verify(bloodUnitRepository, times(1)).save(any(BloodUnit.class));
        verify(transactionRepository, times(1)).save(any(InventoryTransaction.class));
        verify(auditLogRepository, times(1)).save(any(AuditLog.class));
    }

    @Test
    @DisplayName("Inward unit with all 5 pathogen tests verified negative enters AVAILABLE status")
    void registerUnit_VerifiedScreening_EntersAvailableStock() {
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(bloodUnitRepository.existsByUnitBarcode("BU-MANUAL-001")).thenReturn(false);
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> {
            BloodUnit u = inv.getArgument(0);
            u.setId(202L);
            return u;
        });

        BloodUnitDto.CreateUnit req = new BloodUnitDto.CreateUnit();
        req.setUnitBarcode("BU-MANUAL-001");
        req.setBloodBankId(1L);
        req.setBloodGroup("O-");
        req.setComponentType(ComponentType.WHOLE_BLOOD);
        req.setCollectionDate(LocalDate.now());
        req.setStorageLocation("Vault B-02");
        req.setHivTested(true);
        req.setHbvTested(true);
        req.setHcvTested(true);
        req.setSyphilisTested(true);
        req.setMalariaTested(true);

        BloodUnitDto.Response response = inventoryService.registerUnit(req, staffUser);

        assertNotNull(response);
        assertEquals(UnitStatus.AVAILABLE, response.getStatus());
        assertTrue(response.isScreenedSafe());
        assertEquals("BU-MANUAL-001", response.getUnitBarcode());
    }

    @Test
    @DisplayName("Inward unit with duplicate barcode throws IllegalArgumentException")
    void registerUnit_DuplicateBarcode_ThrowsException() {
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(bloodUnitRepository.existsByUnitBarcode("BU-EXISTING-001")).thenReturn(true);

        BloodUnitDto.CreateUnit req = new BloodUnitDto.CreateUnit();
        req.setUnitBarcode("BU-EXISTING-001");
        req.setBloodBankId(1L);
        req.setBloodGroup("B+");
        req.setComponentType(ComponentType.PACKED_RBC);
        req.setCollectionDate(LocalDate.now());
        req.setStorageLocation("Vault A-05");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> {
            inventoryService.registerUnit(req, staffUser);
        });

        assertTrue(ex.getMessage().contains("already exists in inventory"));
        verify(bloodUnitRepository, never()).save(any());
    }

    @Test
    @DisplayName("Releasing quarantined unit to AVAILABLE without 5-point pathogen clearance throws IllegalStateException")
    void updateUnitStatus_ReleaseWithoutClearance_ThrowsException() {
        BloodUnit quarantinedUnit = BloodUnit.builder()
                .id(301L)
                .unitBarcode("BU-QUAR-001")
                .bloodBank(bloodBank)
                .bloodGroup("AB+")
                .componentType(ComponentType.PLATELETS)
                .status(UnitStatus.QUARANTINED)
                .expiryDate(LocalDate.now().plusDays(5))
                .hivTested(false)
                .hbvTested(true)
                .hcvTested(true)
                .syphilisTested(true)
                .malariaTested(true)
                .build();

        when(bloodUnitRepository.findById(301L)).thenReturn(Optional.of(quarantinedUnit));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            inventoryService.updateUnitStatus(301L, UnitStatus.AVAILABLE, "Attempt release", staffUser);
        });

        assertTrue(ex.getMessage().contains("Full 5-point pathogen screening clearance is mandatory"));
        verify(bloodUnitRepository, never()).save(any());
    }

    @Test
    @DisplayName("Releasing quarantined unit with confirmed 5-point pathogen clearance succeeds")
    void updateUnitStatus_ReleaseWithVerifiedClearance_Succeeds() {
        BloodUnit quarantinedUnit = BloodUnit.builder()
                .id(302L)
                .unitBarcode("BU-QUAR-002")
                .bloodBank(bloodBank)
                .bloodGroup("AB+")
                .componentType(ComponentType.PLATELETS)
                .status(UnitStatus.QUARANTINED)
                .expiryDate(LocalDate.now().plusDays(5))
                .hivTested(false)
                .build();

        when(bloodUnitRepository.findById(302L)).thenReturn(Optional.of(quarantinedUnit));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodUnitDto.StatusUpdate updateReq = new BloodUnitDto.StatusUpdate();
        updateReq.setStatus(UnitStatus.AVAILABLE);
        updateReq.setRemarks("Confirmed all assays negative");
        updateReq.setHivTested(true);
        updateReq.setHbvTested(true);
        updateReq.setHcvTested(true);
        updateReq.setSyphilisTested(true);
        updateReq.setMalariaTested(true);

        BloodUnitDto.Response response = inventoryService.updateUnitStatus(302L, updateReq, staffUser);

        assertNotNull(response);
        assertEquals(UnitStatus.AVAILABLE, response.getStatus());
        assertTrue(response.isScreenedSafe());
        verify(bloodUnitRepository, times(1)).save(any(BloodUnit.class));
        verify(transactionRepository, times(1)).save(any(InventoryTransaction.class));
        verify(auditLogRepository, times(1)).save(any(AuditLog.class));
    }

    @Test
    @DisplayName("Modifying a permanently DISCARDED unit throws IllegalStateException")
    void updateUnitStatus_OnDiscardedUnit_ThrowsException() {
        BloodUnit discardedUnit = BloodUnit.builder()
                .id(401L)
                .unitBarcode("BU-DISC-001")
                .bloodBank(bloodBank)
                .bloodGroup("A-")
                .componentType(ComponentType.PACKED_RBC)
                .status(UnitStatus.DISCARDED)
                .expiryDate(LocalDate.now().plusDays(10))
                .build();

        when(bloodUnitRepository.findById(401L)).thenReturn(Optional.of(discardedUnit));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            inventoryService.updateUnitStatus(401L, UnitStatus.AVAILABLE, "Attempting un-discard", staffUser);
        });

        assertTrue(ex.getMessage().contains("already been permanently DISCARDED"));
    }

    @Test
    @DisplayName("Quarantining a 5-point screened unit preserves screening state and records specific hold reason")
    void quarantineUnit_WithSafetyHold_PreservesScreeningAndStoresReason() {
        // availableUnit has all 5 assays true
        availableUnit.setStatus(UnitStatus.AVAILABLE);
        when(bloodUnitRepository.findById(101L)).thenReturn(Optional.of(availableUnit));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodUnitDto.StatusUpdate updateReq = new BloodUnitDto.StatusUpdate();
        updateReq.setStatus(UnitStatus.QUARANTINED);
        updateReq.setQuarantineReason("Safety Hold: Cold-chain storage temperature anomaly");
        updateReq.setRemarks("Vault temperature deviation inspection hold");

        BloodUnitDto.Response response = inventoryService.updateUnitStatus(101L, updateReq, staffUser);

        assertNotNull(response);
        assertEquals(UnitStatus.QUARANTINED, response.getStatus());
        // Screening status is separated from inventory status
        assertTrue(response.isScreenedSafe(), "5-point screened safe state must remain true even when unit is quarantined for a safety hold");
        assertEquals("Safety Hold: Cold-chain storage temperature anomaly", response.getQuarantineReason());
        verify(bloodUnitRepository, times(1)).save(availableUnit);
        verify(auditLogRepository, times(1)).save(any(AuditLog.class));
    }

    @Test
    @DisplayName("Releasing a quarantined safety-hold unit clears quarantine reason and updates status to AVAILABLE")
    void releaseQuarantinedUnit_ClearsQuarantineReason() {
        availableUnit.setStatus(UnitStatus.QUARANTINED);
        availableUnit.setQuarantineReason("Safety Hold: Cold-chain storage temperature anomaly");
        when(bloodUnitRepository.findById(101L)).thenReturn(Optional.of(availableUnit));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodUnitDto.StatusUpdate updateReq = new BloodUnitDto.StatusUpdate();
        updateReq.setStatus(UnitStatus.AVAILABLE);
        updateReq.setRemarks("Safety hold cleared following temperature log verification");

        BloodUnitDto.Response response = inventoryService.updateUnitStatus(101L, updateReq, staffUser);

        assertNotNull(response);
        assertEquals(UnitStatus.AVAILABLE, response.getStatus());
        assertNull(response.getQuarantineReason(), "Quarantine reason must be cleared upon successful clinical release");
        assertTrue(response.isScreenedSafe());
    }

    @Test
    @DisplayName("Discarding a unit records discard reason and terminal status")
    void discardUnit_RecordsReasonAndTerminalStatus() {
        when(bloodUnitRepository.findById(101L)).thenReturn(Optional.of(availableUnit));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> inv.getArgument(0));

        BloodUnitDto.StatusUpdate updateReq = new BloodUnitDto.StatusUpdate();
        updateReq.setStatus(UnitStatus.DISCARDED);
        updateReq.setRemarks("Biohazard: Pathogen screening reactive / positive");

        BloodUnitDto.Response response = inventoryService.updateUnitStatus(101L, updateReq, staffUser);

        assertNotNull(response);
        assertEquals(UnitStatus.DISCARDED, response.getStatus());
        assertTrue(response.getQuarantineReason().contains("Biohazard"));
        verify(bloodUnitRepository, times(1)).save(availableUnit);
    }

    @Test
    @DisplayName("Inward unit in demo/synthetic mode sets unverified assays, QUARANTINED status, and DEMO barcode prefix")
    void registerUnit_DemoMode_CreatesQuarantinedUnitWithUnverifiedAssays() {
        when(bloodBankRepository.findById(1L)).thenReturn(Optional.of(bloodBank));
        when(bloodUnitRepository.existsByUnitBarcode(any(String.class))).thenReturn(false);
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(inv -> {
            BloodUnit u = inv.getArgument(0);
            u.setId(999L);
            return u;
        });

        BloodUnitDto.CreateUnit req = new BloodUnitDto.CreateUnit();
        req.setBloodBankId(1L);
        req.setBloodGroup("O-");
        req.setComponentType(ComponentType.PACKED_RBC);
        req.setVolumeMl(450);
        req.setCollectionDate(LocalDate.now());
        req.setStorageLocation("Academic Simulation Vault DEMO-01");
        req.setDemo(true);
        // Even if someone passed true for assays in demo mode:
        req.setHivTested(true);
        req.setHbvTested(true);

        BloodUnitDto.Response res = inventoryService.registerUnit(req, staffUser);

        assertNotNull(res);
        assertTrue(res.isDemo(), "Response isDemo must be true");
        assertTrue(res.getUnitBarcode().startsWith("DEMO-SYNTH-"), "Barcode must have DEMO-SYNTH prefix");
        assertEquals(UnitStatus.QUARANTINED, res.getStatus(), "Demo unit must enter QUARANTINED status");
        assertFalse(res.isScreenedSafe(), "Demo unit must never be marked screenedSafe");
        assertFalse(res.isHivTested(), "Assays must be locked to false in demo mode");
        assertTrue(res.getQuarantineReason().contains("Academic Demonstration"));
        verify(bloodUnitRepository, times(1)).save(any(BloodUnit.class));
    }

    @Test
    @DisplayName("Releasing a synthetic demo blood unit to AVAILABLE stock must be strictly blocked")
    void updateUnitStatus_DemoUnitToAvailable_ThrowsSecurityViolation() {
        BloodUnit demoUnit = BloodUnit.builder()
                .id(999L)
                .unitBarcode("DEMO-SYNTH-2026-ONEG-TEST01")
                .bloodBank(bloodBank)
                .bloodGroup("O-")
                .componentType(ComponentType.PACKED_RBC)
                .status(UnitStatus.QUARANTINED)
                .expiryDate(LocalDate.now().plusDays(30))
                .hivTested(true)
                .hbvTested(true)
                .hcvTested(true)
                .syphilisTested(true)
                .malariaTested(true)
                .build();

        when(bloodUnitRepository.findById(999L)).thenReturn(Optional.of(demoUnit));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> {
            inventoryService.updateUnitStatus(999L, UnitStatus.AVAILABLE, "Attempting demo release", staffUser);
        });

        assertTrue(ex.getMessage().contains("Synthetic demo blood units are strictly isolated"), "Must prevent demo unit release");
    }
}
