package com.bloodbank.repository;

import com.bloodbank.entity.Donation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DonationRepository extends JpaRepository<Donation, Long> {
    List<Donation> findByDonorIdOrderByAppointmentDateDesc(Long donorId);
    List<Donation> findByDonorIdAndStatusOrderByAppointmentDateDesc(Long donorId, String status);
    List<Donation> findByBloodBankIdOrderByAppointmentDateDesc(Long bloodBankId);
    List<Donation> findByBloodBankIdAndStatusOrderByAppointmentDateDesc(Long bloodBankId, String status);
    List<Donation> findByStatusOrderByAppointmentDateDesc(String status);
    List<Donation> findAllByOrderByAppointmentDateDesc();
    boolean existsByDonorIdAndAppointmentDateAndStatus(Long donorId, LocalDate appointmentDate, String status);
    boolean existsByDonorIdAndAppointmentDateAndStatusAndIdNot(Long donorId, LocalDate appointmentDate, String status, Long id);
    long countByBloodBankIdAndAppointmentDateAndAppointmentTimeAndStatus(Long bloodBankId, LocalDate appointmentDate, String appointmentTime, String status);
    long countByStatus(String status);
}
