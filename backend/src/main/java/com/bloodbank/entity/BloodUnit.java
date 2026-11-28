package com.bloodbank.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "blood_units")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BloodUnit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unit_barcode", nullable = false, unique = true, length = 50)
    private String unitBarcode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blood_bank_id", nullable = false)
    private BloodBank bloodBank;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "donation_id")
    private Donation donation;

    @Column(name = "blood_group", nullable = false, length = 10)
    private String bloodGroup;

    @Enumerated(EnumType.STRING)
    @Column(name = "component_type", nullable = false, length = 30)
    private ComponentType componentType;

    @Column(name = "volume_ml", nullable = false)
    @Builder.Default
    private Integer volumeMl = 450;

    @Column(name = "collection_date", nullable = false)
    private LocalDate collectionDate;

    @Column(name = "expiry_date", nullable = false)
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private UnitStatus status;

    @Column(name = "hiv_tested", nullable = false)
    @Builder.Default
    private boolean hivTested = false;

    @Column(name = "hbv_tested", nullable = false)
    @Builder.Default
    private boolean hbvTested = false;

    @Column(name = "hcv_tested", nullable = false)
    @Builder.Default
    private boolean hcvTested = false;

    @Column(name = "syphilis_tested", nullable = false)
    @Builder.Default
    private boolean syphilisTested = false;

    @Column(name = "malaria_tested", nullable = false)
    @Builder.Default
    private boolean malariaTested = false;

    @Column(name = "storage_location", length = 50)
    @Builder.Default
    private String storageLocation = "Vault-A";

    @Column(name = "quarantine_reason", length = 255)
    private String quarantineReason;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
