package com.bloodbank.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "donations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "donor_id", nullable = false)
    private DonorProfile donor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blood_bank_id", nullable = false)
    private BloodBank bloodBank;

    @Column(name = "appointment_date", nullable = false)
    private LocalDate appointmentDate;

    @Column(name = "appointment_time", nullable = false, length = 50)
    private String appointmentTime;

    @Column(nullable = false, length = 30)
    private String status; // SCHEDULED, COMPLETED, CANCELLED, DEFERRED

    @Column(name = "units_donated")
    @Builder.Default
    private Integer unitsDonated = 0;

    @Column(name = "hemoglobin_level", precision = 4, scale = 1)
    private BigDecimal hemoglobinLevel;

    @Column(name = "blood_pressure", length = 20)
    private String bloodPressure;

    @Column(name = "screening_notes", columnDefinition = "TEXT")
    private String screeningNotes;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
