package com.bloodbank.repository;

import com.bloodbank.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CertificateRepository extends JpaRepository<Certificate, Long> {

    List<Certificate> findByDonorIdOrderByIssueDateDesc(Long donorId);

    Optional<Certificate> findByDonationId(Long donationId);

    boolean existsByDonationId(Long donationId);

    Optional<Certificate> findByCertificateNumber(String certificateNumber);

    Optional<Certificate> findByVerificationCode(String verificationCode);

    @Query("SELECT c FROM Certificate c " +
           "JOIN FETCH c.donor d " +
           "JOIN FETCH d.user " +
           "JOIN FETCH c.bloodBank " +
           "JOIN FETCH c.donation " +
           "WHERE c.donor.id = :donorId " +
           "ORDER BY c.issueDate DESC")
    List<Certificate> findAllWithDetailsByDonorId(@Param("donorId") Long donorId);

    @Query("SELECT c FROM Certificate c " +
           "JOIN FETCH c.donor d " +
           "JOIN FETCH d.user " +
           "JOIN FETCH c.bloodBank " +
           "JOIN FETCH c.donation " +
           "WHERE c.id = :id")
    Optional<Certificate> findByIdWithDetails(@Param("id") Long id);
}

