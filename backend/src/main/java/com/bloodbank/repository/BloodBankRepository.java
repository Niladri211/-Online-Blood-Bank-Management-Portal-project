package com.bloodbank.repository;

import com.bloodbank.entity.BloodBank;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BloodBankRepository extends JpaRepository<BloodBank, Long> {
    Optional<BloodBank> findByRegistrationNumber(String regNo);
    Optional<BloodBank> findByEmail(String email);
    List<BloodBank> findByApprovedTrue();
    List<BloodBank> findByCityIgnoreCaseAndApprovedTrue(String city);
}
