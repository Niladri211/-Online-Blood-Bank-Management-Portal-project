package com.bloodbank.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class DonationDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScheduleRequest {
        @NotNull(message = "Blood bank ID is required")
        private Long bloodBankId;

        @NotNull(message = "Appointment date is required")
        @FutureOrPresent(message = "Appointment date cannot be in the past")
        private LocalDate appointmentDate;

        @NotBlank(message = "Appointment time slot is required")
        private String appointmentTime;

        private String medicalDeclaration;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RescheduleRequest {
        @NotNull(message = "Appointment date is required")
        @FutureOrPresent(message = "Appointment date cannot be in the past")
        private LocalDate appointmentDate;

        @NotBlank(message = "Appointment time slot is required")
        private String appointmentTime;

        private Long bloodBankId;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long donorId;
        private String donorName;
        private String donorEmail;
        private String donorPhone;
        private String bloodGroup;
        private Long bloodBankId;
        private String bloodBankName;
        private LocalDate appointmentDate;
        private String appointmentTime;
        private String status;
        private Integer unitsDonated;
        private BigDecimal hemoglobinLevel;
        private String bloodPressure;
        private String screeningNotes;
        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ScreenAndCollectRequest {
        @NotNull(message = "Screening outcome is required (PASSED or DEFERRED)")
        private String screeningOutcome;

        @NotNull(message = "Hemoglobin level is required")
        private BigDecimal hemoglobinLevel;

        @NotBlank(message = "Blood pressure is required")
        private String bloodPressure;

        private Integer unitsDonated;

        private String componentType;

        private String storageLocation;

        private String screeningNotes;

        @Builder.Default
        private Boolean issueCertificate = true;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SlotAvailability {
        private String slot;
        private boolean available;
        private long bookedCount;
        private int capacity;
        private String reason;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FacilitySlotsResponse {
        private Long bloodBankId;
        private String bloodBankName;
        private LocalDate date;
        private String operatingHours;
        private List<SlotAvailability> slots;
        private List<String> supportedSlots;
    }
}
