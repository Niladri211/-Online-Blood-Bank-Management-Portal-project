package com.bloodbank.repository;

import com.bloodbank.entity.BloodReservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BloodReservationRepository extends JpaRepository<BloodReservation, Long> {
    List<BloodReservation> findByBloodRequestId(Long bloodRequestId);
    List<BloodReservation> findByBloodRequestIdAndStatus(Long bloodRequestId, String status);
    List<BloodReservation> findByBloodUnitId(Long bloodUnitId);
    List<BloodReservation> findByStatus(String status);
}
