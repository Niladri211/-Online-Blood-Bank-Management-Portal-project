package com.bloodbank.dto;

import lombok.*;

import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDto {
    private long totalDonors;
    private long registeredHospitals;
    private long registeredBloodBanks;
    private long totalBloodUnitsAvailable;
    private long totalActiveRequests;
    private long pendingRequests;
    private long fulfilledRequests;
    private long expiredOrQuarantinedStock;
    private double fulfillmentRatePercentage;
    private Map<String, Long> bloodGroupDistribution;
    private Map<String, Long> componentDistribution;
}
