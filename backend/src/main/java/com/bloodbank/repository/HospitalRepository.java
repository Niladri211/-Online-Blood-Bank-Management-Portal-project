package com.bloodbank.repository;

import com.bloodbank.entity.Hospital;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HospitalRepository extends JpaRepository<Hospital, Long> {
    Optional<Hospital> findByLicenseNumber(String licenseNumber);
    Optional<Hospital> findByEmail(String email);
    List<Hospital> findByApprovedTrue();
    List<Hospital> findByCityIgnoreCaseAndApprovedTrue(String city);
}
