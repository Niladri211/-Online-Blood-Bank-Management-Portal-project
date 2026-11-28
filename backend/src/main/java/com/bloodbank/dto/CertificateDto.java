package com.bloodbank.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class CertificateDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private String certificateNumber;
        private Long donationId;
        private Long donorId;
        private String donorName;
        private String donorBloodGroup;
        private Long bloodBankId;
        private String bloodBankName;
        private String bloodBankCity;
        private String bloodBankState;
        private LocalDate donationDate;
        private LocalDate issueDate;
        private String verificationCode;
        private String verifiedByStaffName;
        private String notes;
        private Integer unitsDonated;
        private String certificateUrl;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerifyCompletionRequest {
        private Integer unitsDonated;
        private String notes;
        private java.math.BigDecimal hemoglobinLevel;
        private String bloodPressure;
        private String screeningOutcome;
    }
}

