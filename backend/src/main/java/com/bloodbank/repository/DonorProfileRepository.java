package com.bloodbank.repository;

import com.bloodbank.entity.DonorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DonorProfileRepository extends JpaRepository<DonorProfile, Long> {
    Optional<DonorProfile> findByUserId(Long userId);
    List<DonorProfile> findByBloodGroup(String bloodGroup);
    List<DonorProfile> findByBloodGroupAndCityIgnoreCase(String bloodGroup, String city);
    long countByAvailableTrue();
}
