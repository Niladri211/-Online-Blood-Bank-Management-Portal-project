package com.bloodbank.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.*;

import java.util.List;

public class ReservationDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReserveRequest {
        @NotEmpty(message = "At least one blood unit ID must be specified")
        private List<Long> bloodUnitIds;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IssueRequest {
        private List<Long> bloodUnitIds;
        private String crossMatchNotes;
        private String verifiedDoctorNotes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AllocationResult {
        private Long requestId;
        private String requestNumber;
        private Integer unitsAllocated;
        private Integer unitsIssued;
        private String requestStatus;
        private List<String> unitBarcodes;
        private String message;
    }
}
