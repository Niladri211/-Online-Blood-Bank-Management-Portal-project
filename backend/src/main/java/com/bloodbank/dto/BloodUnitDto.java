package com.bloodbank.dto;

import com.bloodbank.entity.ComponentType;
import com.bloodbank.entity.TransactionType;
import com.bloodbank.entity.UnitStatus;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class BloodUnitDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateUnit {
        private String unitBarcode;

        @NotNull(message = "Blood bank ID is required")
        private Long bloodBankId;

        private Long donationId;

        @NotBlank(message = "Blood group is required")
        private String bloodGroup;

        @NotNull(message = "Component type is required")
        private ComponentType componentType;

        private Integer volumeMl = 450;

        @NotNull(message = "Collection date is required")
        private LocalDate collectionDate;

        private LocalDate expiryDate;

        private boolean hivTested = false;
        private boolean hbvTested = false;
        private boolean hcvTested = false;
        private boolean syphilisTested = false;
        private boolean malariaTested = false;

        @NotBlank(message = "Storage location vault is required")
        private String storageLocation = "Vault A";

        private String quarantineReason;

        @JsonProperty("isDemo")
        private boolean isDemo = false;

        @JsonProperty("demo")
        public void setDemo(boolean demo) {
            this.isDemo = demo;
        }

        @JsonProperty("isDemo")
        public boolean isDemo() {
            return isDemo;
        }

        @JsonProperty("isDemo")
        public void setIsDemo(boolean isDemo) {
            this.isDemo = isDemo;
        }
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusUpdate {
        @NotNull(message = "Status is required")
        private UnitStatus status;
        private String remarks;
        private String quarantineReason;
        private Boolean hivTested;
        private Boolean hbvTested;
        private Boolean hcvTested;
        private Boolean syphilisTested;
        private Boolean malariaTested;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String unitBarcode;
        private Long bloodBankId;
        private String bloodBankName;
        private Long donationId;
        private String bloodGroup;
        private ComponentType componentType;
        private Integer volumeMl;
        private LocalDate collectionDate;
        private LocalDate expiryDate;
        private UnitStatus status;
        private String quarantineReason;
        private boolean screenedSafe;
        private boolean hivTested;
        private boolean hbvTested;
        private boolean hcvTested;
        private boolean syphilisTested;
        private boolean malariaTested;
        private String storageLocation;
        private long daysUntilExpiry;

        @JsonProperty("isDemo")
        private boolean isDemo;

        @JsonProperty("isDemo")
        public boolean isDemo() {
            return isDemo;
        }

        @JsonProperty("isDemo")
        public void setIsDemo(boolean isDemo) {
            this.isDemo = isDemo;
        }
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AvailabilityResponse {
        private int totalAvailable;
        private String lastUpdated;
        private String clinicalDisclaimer;
        private List<Response> units;
        private Map<String, Map<String, Integer>> matrix;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AvailabilityItem {
        private String bloodGroup;
        private ComponentType componentType;
        private Long count;
        private Long bloodBankId;
        private String bloodBankName;
        private String city;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InventoryTransactionResponse {
        private Long id;
        private Long bloodUnitId;
        private String unitBarcode;
        private Long bloodBankId;
        private String bloodBankName;
        private TransactionType transactionType;
        private Integer quantity;
        private String previousStatus;
        private String newStatus;
        private String referenceType;
        private String referenceId;
        private String remarks;
        private String performedBy;
        private LocalDateTime createdAt;
    }
}
