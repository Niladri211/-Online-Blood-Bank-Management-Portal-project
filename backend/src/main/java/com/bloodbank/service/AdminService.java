package com.bloodbank.service;

import com.bloodbank.dto.DashboardStatsDto;
import com.bloodbank.entity.RequestStatus;
import com.bloodbank.entity.Role;
import com.bloodbank.entity.UnitStatus;
import com.bloodbank.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final BloodBankRepository bloodBankRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final BloodRequestRepository bloodRequestRepository;
    private final DonorProfileRepository donorProfileRepository;

    @Transactional(readOnly = true)
    public DashboardStatsDto getDashboardStats() {
        long totalDonors = donorProfileRepository.count();
        long registeredHospitals = hospitalRepository.count();
        long registeredBloodBanks = bloodBankRepository.count();
        long availableUnits = bloodUnitRepository.countByStatus(UnitStatus.AVAILABLE);
        long pendingRequests = bloodRequestRepository.countByStatus(RequestStatus.PENDING);
        long fulfilledRequests = bloodRequestRepository.countByStatus(RequestStatus.FULFILLED);
        long totalRequests = bloodRequestRepository.count();
        long expiredOrQuarantine = bloodUnitRepository.countByStatus(UnitStatus.EXPIRED) + bloodUnitRepository.countByStatus(UnitStatus.QUARANTINED);

        double fulfillmentRate = totalRequests > 0 ? ((double) fulfilledRequests / totalRequests) * 100.0 : 100.0;

        Map<String, Long> bloodGroupDist = new HashMap<>();
        String[] groups = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};
        for (String bg : groups) {
            long count = bloodUnitRepository.findByStatus(UnitStatus.AVAILABLE)
                    .stream().filter(u -> u.getBloodGroup().equals(bg)).count();
            bloodGroupDist.put(bg, count);
        }

        return DashboardStatsDto.builder()
                .totalDonors(totalDonors)
                .registeredHospitals(registeredHospitals)
                .registeredBloodBanks(registeredBloodBanks)
                .totalBloodUnitsAvailable(availableUnits)
                .totalActiveRequests(totalRequests - fulfilledRequests)
                .pendingRequests(pendingRequests)
                .fulfilledRequests(fulfilledRequests)
                .expiredOrQuarantinedStock(expiredOrQuarantine)
                .fulfillmentRatePercentage(Math.round(fulfillmentRate * 10.0) / 10.0)
                .bloodGroupDistribution(bloodGroupDist)
                .build();
    }
}
