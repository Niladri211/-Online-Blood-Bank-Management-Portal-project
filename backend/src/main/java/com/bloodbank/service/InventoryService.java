package com.bloodbank.service;

import com.bloodbank.dto.BloodUnitDto;
import com.bloodbank.entity.*;
import com.bloodbank.exception.InsufficientInventoryException;
import com.bloodbank.exception.ResourceNotFoundException;
import com.bloodbank.repository.AuditLogRepository;
import com.bloodbank.repository.BloodBankRepository;
import com.bloodbank.repository.BloodUnitRepository;
import com.bloodbank.repository.InventoryTransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final BloodUnitRepository bloodUnitRepository;
    private final BloodBankRepository bloodBankRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final AuditLogRepository auditLogRepository;

    @Transactional(readOnly = true)
    public BloodUnitDto.AvailabilityResponse getAvailabilitySummary(String bloodGroup, ComponentType componentType, Long bloodBankId) {
        LocalDate today = LocalDate.now();
        List<BloodUnit> availableUnits = bloodUnitRepository.findByStatus(UnitStatus.AVAILABLE);

        List<BloodUnit> filtered = availableUnits.stream()
                .filter(u -> !u.getExpiryDate().isBefore(today))
                .filter(u -> bloodGroup == null || bloodGroup.isBlank() || u.getBloodGroup().equalsIgnoreCase(bloodGroup.trim()))
                .filter(u -> componentType == null || u.getComponentType() == componentType)
                .filter(u -> bloodBankId == null || (u.getBloodBank() != null && u.getBloodBank().getId().equals(bloodBankId)))
                .collect(Collectors.toList());

        // Build 2D matrix: bloodGroup -> componentType -> count
        Map<String, Map<String, Integer>> matrix = new LinkedHashMap<>();
        String[] groups = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};
        String[] components = {"WHOLE_BLOOD", "PACKED_RBC", "PLATELETS", "FRESH_FROZEN_PLASMA", "CRYOPRECIPITATE"};

        for (String bg : groups) {
            Map<String, Integer> compMap = new LinkedHashMap<>();
            for (String comp : components) {
                compMap.put(comp, 0);
            }
            matrix.put(bg, compMap);
        }

        for (BloodUnit u : availableUnits) {
            if (!u.getExpiryDate().isBefore(today) && matrix.containsKey(u.getBloodGroup())) {
                String comp = u.getComponentType().name();
                matrix.get(u.getBloodGroup()).put(comp, matrix.get(u.getBloodGroup()).getOrDefault(comp, 0) + 1);
            }
        }

        List<BloodUnitDto.Response> unitResponses = filtered.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return BloodUnitDto.AvailabilityResponse.builder()
                .totalAvailable(filtered.size())
                .lastUpdated(LocalDateTime.now().toString())
                .clinicalDisclaimer("Live inventory is for clinical reservation only. All units are subject to mandatory pre-transfusion cross-matching.")
                .units(unitResponses)
                .matrix(matrix)
                .build();
    }

    @Transactional(readOnly = true)
    public List<BloodUnitDto.Response> getAllInventory(UnitStatus status, String bloodGroup, Long bloodBankId) {
        List<BloodUnit> units;
        if (status != null) {
            units = bloodUnitRepository.findByStatus(status);
        } else {
            units = bloodUnitRepository.findAll();
        }

        return units.stream()
                .filter(u -> bloodGroup == null || bloodGroup.isBlank() || u.getBloodGroup().equalsIgnoreCase(bloodGroup.trim()))
                .filter(u -> bloodBankId == null || (u.getBloodBank() != null && u.getBloodBank().getId().equals(bloodBankId)))
                .sorted(Comparator.comparing(BloodUnit::getExpiryDate))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public List<BloodUnit> reserveUnitsAtomically(List<Long> unitIds, User performedBy, String referenceId) {
        if (unitIds == null || unitIds.isEmpty()) {
            throw new IllegalArgumentException("Unit IDs list cannot be empty for reservation.");
        }

        // Sort IDs deterministically to prevent PostgreSQL row lock deadlocks
        List<Long> sortedIds = unitIds.stream().distinct().sorted().collect(Collectors.toList());
        List<BloodUnit> units = bloodUnitRepository.findAllByIdWithLock(sortedIds);

        if (units.size() != sortedIds.size()) {
            throw new ResourceNotFoundException("One or more blood units were not found in inventory.");
        }

        LocalDate today = LocalDate.now();
        for (BloodUnit unit : units) {
            if (unit.getStatus() != UnitStatus.AVAILABLE) {
                throw new InsufficientInventoryException("Unit " + unit.getUnitBarcode() + " is already " + unit.getStatus() + " and cannot be reserved.");
            }
            if (unit.getExpiryDate().isBefore(today)) {
                throw new InsufficientInventoryException("Unit " + unit.getUnitBarcode() + " has expired on " + unit.getExpiryDate() + " and cannot be allocated.");
            }

            unit.setStatus(UnitStatus.RESERVED);
            bloodUnitRepository.save(unit);

            // Audit transaction record
            InventoryTransaction tx = InventoryTransaction.builder()
                    .bloodUnit(unit)
                    .bloodBank(unit.getBloodBank())
                    .transactionType(TransactionType.RESERVED)
                    .quantity(1)
                    .previousStatus("AVAILABLE")
                    .newStatus("RESERVED")
                    .referenceType("BLOOD_REQUEST")
                    .referenceId(referenceId)
                    .remarks("Reserved for blood request #" + referenceId)
                    .performedByUser(performedBy)
                    .build();
            transactionRepository.save(tx);
        }

        return units;
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void issueUnitsAtomically(List<Long> unitIds, User performedBy, String referenceId) {
        if (unitIds == null || unitIds.isEmpty()) {
            throw new IllegalArgumentException("Unit IDs list cannot be empty for issuance.");
        }

        List<Long> sortedIds = unitIds.stream().distinct().sorted().collect(Collectors.toList());
        List<BloodUnit> units = bloodUnitRepository.findAllByIdWithLock(sortedIds);

        if (units.size() != sortedIds.size()) {
            throw new ResourceNotFoundException("One or more blood units were not found for issuance.");
        }

        for (BloodUnit unit : units) {
            // Require unit to be RESERVED before issuance (strictly preventing unreserved direct release)
            if (unit.getStatus() != UnitStatus.RESERVED) {
                throw new InsufficientInventoryException("Unit " + unit.getUnitBarcode() + " cannot be issued because its status is " + unit.getStatus() + ". Units must be reserved prior to clinical issuance.");
            }

            String oldStatus = unit.getStatus().name();
            unit.setStatus(UnitStatus.ISSUED);
            bloodUnitRepository.save(unit);

            InventoryTransaction tx = InventoryTransaction.builder()
                    .bloodUnit(unit)
                    .bloodBank(unit.getBloodBank())
                    .transactionType(TransactionType.ISSUED)
                    .quantity(1)
                    .previousStatus(oldStatus)
                    .newStatus("ISSUED")
                    .referenceType("BLOOD_REQUEST")
                    .referenceId(referenceId)
                    .remarks("Officially issued to patient for request #" + referenceId)
                    .performedByUser(performedBy)
                    .build();
            transactionRepository.save(tx);
        }
    }

    @Transactional
    public BloodUnitDto.Response updateUnitStatus(Long id, UnitStatus newStatus, String remarks, User performedBy) {
        BloodUnitDto.StatusUpdate update = new BloodUnitDto.StatusUpdate();
        update.setStatus(newStatus);
        update.setRemarks(remarks);
        return updateUnitStatus(id, update, performedBy);
    }

    @Transactional
    public BloodUnitDto.Response updateUnitStatus(Long id, BloodUnitDto.StatusUpdate req, User performedBy) {
        BloodUnit unit = bloodUnitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood unit not found with id: " + id));

        UnitStatus currentStatus = unit.getStatus();
        UnitStatus targetStatus = req.getStatus();

        // Terminal state guards
        if (currentStatus == UnitStatus.DISCARDED) {
            throw new IllegalStateException("Cannot modify blood unit #" + id + ": Unit has already been permanently DISCARDED.");
        }
        if (currentStatus == UnitStatus.ISSUED) {
            throw new IllegalStateException("Cannot modify blood unit #" + id + ": Unit has already been ISSUED and transfused.");
        }

        // Apply updated pathogen assays if provided
        if (req.getHivTested() != null) unit.setHivTested(req.getHivTested());
        if (req.getHbvTested() != null) unit.setHbvTested(req.getHbvTested());
        if (req.getHcvTested() != null) unit.setHcvTested(req.getHcvTested());
        if (req.getSyphilisTested() != null) unit.setSyphilisTested(req.getSyphilisTested());
        if (req.getMalariaTested() != null) unit.setMalariaTested(req.getMalariaTested());

        // Regulatory & clinical release checks for AVAILABLE stock
        if (targetStatus == UnitStatus.AVAILABLE) {
            boolean isDemo = unit.getUnitBarcode() != null && unit.getUnitBarcode().startsWith("DEMO-");
            if (isDemo) {
                throw new IllegalStateException("Regulatory & academic violation: Synthetic demo blood units are strictly isolated for demonstration and cannot be released into clinical transfusion inventory.");
            }
            boolean allScreenedSafe = unit.isHivTested() && unit.isHbvTested() && unit.isHcvTested() &&
                                      unit.isSyphilisTested() && unit.isMalariaTested();
            if (!allScreenedSafe) {
                throw new IllegalStateException("Cannot release unit '" + unit.getUnitBarcode() + "' to available stock: Full 5-point pathogen screening clearance is mandatory (HIV, HBV, HCV, Syphilis, and Malaria must all be verified negative).");
            }
            if (unit.getExpiryDate().isBefore(LocalDate.now())) {
                throw new IllegalStateException("Cannot release unit '" + unit.getUnitBarcode() + "' to available stock: Blood unit has expired on " + unit.getExpiryDate());
            }
            unit.setQuarantineReason(null);
        } else if (targetStatus == UnitStatus.QUARANTINED) {
            String qReason = req.getQuarantineReason();
            if (qReason == null || qReason.isBlank()) {
                qReason = req.getRemarks();
            }
            if (qReason == null || qReason.isBlank()) {
                qReason = "Quarantined by laboratory staff for safety/quality hold";
            }
            unit.setQuarantineReason(qReason.trim());
        } else if (targetStatus == UnitStatus.DISCARDED) {
            String dReason = req.getRemarks();
            if (dReason == null || dReason.isBlank()) {
                dReason = req.getQuarantineReason();
            }
            unit.setQuarantineReason(dReason != null && !dReason.isBlank() ? "Discarded: " + dReason.trim() : "Permanently discarded");
        }

        String oldStatus = currentStatus.name();
        unit.setStatus(targetStatus);
        BloodUnit saved = bloodUnitRepository.save(unit);

        TransactionType txType = TransactionType.DISCARDED;
        if (targetStatus == UnitStatus.EXPIRED) txType = TransactionType.EXPIRED_MARKED;
        if (targetStatus == UnitStatus.AVAILABLE) txType = TransactionType.INWARD_DONATION;

        InventoryTransaction tx = InventoryTransaction.builder()
                .bloodUnit(saved)
                .bloodBank(saved.getBloodBank())
                .transactionType(txType)
                .quantity(1)
                .previousStatus(oldStatus)
                .newStatus(targetStatus.name())
                .referenceType("MANUAL_STATUS_UPDATE")
                .referenceId(unit.getUnitBarcode())
                .remarks(req.getRemarks() != null && !req.getRemarks().isBlank() ? req.getRemarks().trim() : "Laboratory status transition: " + oldStatus + " -> " + targetStatus)
                .performedByUser(performedBy)
                .build();
        transactionRepository.save(tx);

        AuditLog audit = AuditLog.builder()
                .user(performedBy)
                .userEmail(performedBy != null ? performedBy.getEmail() : "system")
                .role(performedBy != null ? performedBy.getRole().name() : "BLOOD_BANK_STAFF")
                .action("UNIT_STATUS_TRANSITION")
                .entityName("BloodUnit")
                .entityId(String.valueOf(saved.getId()))
                .details(String.format("Unit %s transitioned from %s to %s. Remarks: %s",
                        saved.getUnitBarcode(), oldStatus, targetStatus, req.getRemarks()))
                .build();
        auditLogRepository.save(audit);

        return mapToResponse(saved);
    }

    @Transactional
    public BloodUnitDto.Response registerUnit(BloodUnitDto.CreateUnit req, User performedBy) {
        BloodBank bank = bloodBankRepository.findById(req.getBloodBankId())
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found with id: " + req.getBloodBankId()));

        // Validate Blood Group
        String bloodGroup = req.getBloodGroup() != null ? req.getBloodGroup().trim().toUpperCase() : "";
        Set<String> validGroups = Set.of("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-");
        if (!validGroups.contains(bloodGroup)) {
            throw new IllegalArgumentException("Invalid blood group '" + bloodGroup + "'. Supported groups: A+, A-, B+, B-, AB+, AB-, O+, O-");
        }

        // Validate Component Type
        if (req.getComponentType() == null) {
            throw new IllegalArgumentException("Blood component type is mandatory.");
        }

        // Validate Storage Location
        String location = req.getStorageLocation() != null ? req.getStorageLocation().trim() : "";
        if (location.isBlank()) {
            throw new IllegalArgumentException("Storage location vault is mandatory.");
        }

        boolean isDemo = req.isDemo() || (req.getUnitBarcode() != null && req.getUnitBarcode().trim().toUpperCase().startsWith("DEMO-"));

        // Barcode handling: generate unique barcode on server if omitted, or validate uniqueness
        String barcode = req.getUnitBarcode() != null ? req.getUnitBarcode().trim() : "";
        if (barcode.isBlank()) {
            barcode = generateUniqueBarcode(bank.getId(), bloodGroup, req.getComponentType(), isDemo);
        } else {
            if (isDemo && !barcode.toUpperCase().startsWith("DEMO-")) {
                barcode = "DEMO-" + barcode;
            }
            if (bloodUnitRepository.existsByUnitBarcode(barcode)) {
                throw new IllegalArgumentException("A blood unit with barcode '" + barcode + "' already exists in inventory.");
            }
        }

        LocalDate collectionDate = req.getCollectionDate() != null ? req.getCollectionDate() : LocalDate.now();
        if (collectionDate.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Collection date cannot be in the future.");
        }

        LocalDate expiry = req.getExpiryDate();
        if (expiry == null) {
            expiry = collectionDate.plusDays(req.getComponentType().getShelfLifeDays());
        }

        boolean hiv = req.isHivTested();
        boolean hbv = req.isHbvTested();
        boolean hcv = req.isHcvTested();
        boolean syphilis = req.isSyphilisTested();
        boolean malaria = req.isMalariaTested();

        // In Academic Demo Mode: screening results are unverified by default and unit is locked to QUARANTINED
        if (isDemo) {
            hiv = false;
            hbv = false;
            hcv = false;
            syphilis = false;
            malaria = false;
        }

        // Clinical 5-point pathogen screening verification
        boolean screenedSafe = !isDemo && (hiv && hbv && hcv && syphilis && malaria);
        UnitStatus initialStatus = screenedSafe ? UnitStatus.AVAILABLE : UnitStatus.QUARANTINED;
        String initialQReason = null;
        if (initialStatus == UnitStatus.QUARANTINED) {
            if (isDemo) {
                initialQReason = "Academic Demonstration: Synthetic test unit pending pathogen laboratory assays";
            } else {
                initialQReason = req.getQuarantineReason() != null && !req.getQuarantineReason().isBlank()
                        ? req.getQuarantineReason().trim()
                        : "Pending complete 5-point pathogen laboratory screening";
            }
        }

        BloodUnit unit = BloodUnit.builder()
                .unitBarcode(barcode)
                .bloodBank(bank)
                .bloodGroup(bloodGroup)
                .componentType(req.getComponentType())
                .volumeMl(req.getVolumeMl() != null && req.getVolumeMl() > 0 ? req.getVolumeMl() : 450)
                .collectionDate(collectionDate)
                .expiryDate(expiry)
                .status(initialStatus)
                .quarantineReason(initialQReason)
                .hivTested(hiv)
                .hbvTested(hbv)
                .hcvTested(hcv)
                .syphilisTested(syphilis)
                .malariaTested(malaria)
                .storageLocation(location)
                .build();

        BloodUnit saved = bloodUnitRepository.save(unit);

        InventoryTransaction tx = InventoryTransaction.builder()
                .bloodUnit(saved)
                .bloodBank(bank)
                .transactionType(TransactionType.INWARD_DONATION)
                .quantity(1)
                .previousStatus("NEW")
                .newStatus(initialStatus.name())
                .referenceType("INWARD_ENTRY")
                .referenceId(saved.getUnitBarcode())
                .remarks("Inward registration. 5-point screening: " + (screenedSafe ? "CLEARED_FOR_RELEASE" : "QUARANTINED_PENDING_SCREENING"))
                .performedByUser(performedBy)
                .build();
        transactionRepository.save(tx);

        AuditLog audit = AuditLog.builder()
                .user(performedBy)
                .userEmail(performedBy != null ? performedBy.getEmail() : "system")
                .role(performedBy != null ? performedBy.getRole().name() : "BLOOD_BANK_STAFF")
                .action("INVENTORY_INWARD_ENTRY")
                .entityName("BloodUnit")
                .entityId(String.valueOf(saved.getId()))
                .details(String.format("Inward unit %s (%s %s) registered at %s. Initial Status: %s. 5-point screening: %s",
                        saved.getUnitBarcode(), saved.getBloodGroup(), saved.getComponentType(), bank.getName(),
                        initialStatus, screenedSafe ? "CLEARED" : "QUARANTINED"))
                .build();
        auditLogRepository.save(audit);

        return mapToResponse(saved);
    }

    private String generateUniqueBarcode(Long bankId, String bloodGroup, ComponentType componentType, boolean isDemo) {
        String cleanBg = bloodGroup.replace("+", "POS").replace("-", "NEG");
        String compCode = switch (componentType) {
            case PACKED_RBC -> "PRBC";
            case WHOLE_BLOOD -> "WB";
            case PLATELETS -> "PLT";
            case FRESH_FROZEN_PLASMA -> "FFP";
            case CRYOPRECIPITATE -> "CRYO";
        };
        int year = LocalDate.now().getYear();
        String prefix = isDemo ? "DEMO-SYNTH" : "BU";
        String barcode;
        do {
            String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            barcode = String.format("%s-%d-%s-%s-%s", prefix, year, cleanBg, compCode, suffix);
        } while (bloodUnitRepository.existsByUnitBarcode(barcode));
        return barcode;
    }

    private String generateUniqueBarcode(Long bankId, String bloodGroup, ComponentType componentType) {
        return generateUniqueBarcode(bankId, bloodGroup, componentType, false);
    }

    public BloodUnitDto.Response mapToResponse(BloodUnit u) {
        LocalDate today = LocalDate.now();
        long daysUntilExpiry = ChronoUnit.DAYS.between(today, u.getExpiryDate());
        boolean isDemo = u.getUnitBarcode() != null && u.getUnitBarcode().startsWith("DEMO-");
        boolean screenedSafe = !isDemo && (u.isHivTested() && u.isHbvTested() && u.isHcvTested() &&
                               u.isSyphilisTested() && u.isMalariaTested());

        return BloodUnitDto.Response.builder()
                .id(u.getId())
                .unitBarcode(u.getUnitBarcode())
                .bloodBankId(u.getBloodBank() != null ? u.getBloodBank().getId() : null)
                .bloodBankName(u.getBloodBank() != null ? u.getBloodBank().getName() : "Unknown Hub")
                .donationId(u.getDonation() != null ? u.getDonation().getId() : null)
                .bloodGroup(u.getBloodGroup())
                .componentType(u.getComponentType())
                .volumeMl(u.getVolumeMl())
                .collectionDate(u.getCollectionDate())
                .expiryDate(u.getExpiryDate())
                .status(u.getStatus())
                .quarantineReason(u.getQuarantineReason())
                .screenedSafe(screenedSafe)
                .hivTested(u.isHivTested())
                .hbvTested(u.isHbvTested())
                .hcvTested(u.isHcvTested())
                .syphilisTested(u.isSyphilisTested())
                .malariaTested(u.isMalariaTested())
                .storageLocation(u.getStorageLocation())
                .daysUntilExpiry(daysUntilExpiry)
                .isDemo(isDemo)
                .build();
    }

    @Transactional(readOnly = true)
    public List<BloodUnitDto.InventoryTransactionResponse> getAllTransactions(int page, int size) {
        return transactionRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .stream()
                .map(tx -> BloodUnitDto.InventoryTransactionResponse.builder()
                        .id(tx.getId())
                        .bloodUnitId(tx.getBloodUnit() != null ? tx.getBloodUnit().getId() : null)
                        .unitBarcode(tx.getBloodUnit() != null ? tx.getBloodUnit().getUnitBarcode() : tx.getReferenceId())
                        .bloodBankId(tx.getBloodBank() != null ? tx.getBloodBank().getId() : null)
                        .bloodBankName(tx.getBloodBank() != null ? tx.getBloodBank().getName() : "Central Metro Blood Bank")
                        .transactionType(tx.getTransactionType())
                        .quantity(tx.getQuantity())
                        .previousStatus(tx.getPreviousStatus())
                        .newStatus(tx.getNewStatus())
                        .referenceType(tx.getReferenceType())
                        .referenceId(tx.getReferenceId())
                        .remarks(tx.getRemarks())
                        .performedBy(tx.getPerformedByUser() != null ? tx.getPerformedByUser().getFullName() : "Authorized Staff")
                        .createdAt(tx.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }
}
