package com.bloodbank.repository;

import com.bloodbank.entity.BloodRequest;
import com.bloodbank.entity.RequestStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BloodRequestRepository extends JpaRepository<BloodRequest, Long> {
    Optional<BloodRequest> findByRequestNumber(String requestNumber);
    List<BloodRequest> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);
    List<BloodRequest> findByBloodBankIdOrderByCreatedAtDesc(Long bloodBankId);
    List<BloodRequest> findByHospitalIdOrderByCreatedAtDesc(Long hospitalId);
    List<BloodRequest> findAllByOrderByCreatedAtDesc();
    List<BloodRequest> findByStatus(RequestStatus status);
    List<BloodRequest> findByBloodBankId(Long bloodBankId);
    List<BloodRequest> findByBloodBankIdAndStatus(Long bloodBankId, RequestStatus status);
    Page<BloodRequest> findByStatus(RequestStatus status, Pageable pageable);
    long countByStatus(RequestStatus status);
}
