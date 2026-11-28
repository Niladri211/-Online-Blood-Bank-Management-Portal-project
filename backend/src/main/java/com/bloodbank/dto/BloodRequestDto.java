package com.bloodbank.dto;

import com.bloodbank.entity.ComponentType;
import com.bloodbank.entity.RequestStatus;
import com.bloodbank.entity.UrgencyLevel;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

public class BloodRequestDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Patient name is required")
        private String patientName;

        private String patientMrn;

        @NotBlank(message = "Blood group is required")
        private String bloodGroup;

        @NotNull(message = "Component type is required")
        private ComponentType componentType;

        @NotNull(message = "Units requested is required")
        @Min(value = 1, message = "At least 1 unit must be requested")
        private Integer unitsRequested;

        @NotNull(message = "Urgency level is required")
        private UrgencyLevel urgencyLevel;

        @NotBlank(message = "Clinical reason is required")
        private String reason;

        private Long hospitalId;
        private Long bloodBankId;
        private String doctorName;
        private String prescriptionNotes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusUpdate {
        @NotNull(message = "New status is required")
        private RequestStatus status;
        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String requestNumber;
        private Long requesterId;
        private String requesterName;
        private String requesterEmail;
        private Long hospitalId;
        private String hospitalName;
        private Long bloodBankId;
        private String bloodBankName;
        private String patientName;
        private String patientMrn;
        private String bloodGroup;
        private ComponentType componentType;
        private Integer unitsRequested;
        private Integer unitsAllocated;
        private Integer unitsIssued;
        private UrgencyLevel urgencyLevel;
        private RequestStatus status;
        private String reason;
        private String doctorName;
        private String prescriptionNotes;
        private List<Long> reservedUnitIds;
        private List<Long> issuedUnitIds;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReservationResponse {
        private String message;
        private Response request;
        private List<BloodUnitDto.Response> reservedUnits;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class IssueResponse {
        private String message;
        private Response request;
        private List<BloodUnitDto.Response> issuedUnits;
    }
}
