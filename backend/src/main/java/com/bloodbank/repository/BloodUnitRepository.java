package com.bloodbank.repository;

import com.bloodbank.entity.BloodUnit;
import com.bloodbank.entity.ComponentType;
import com.bloodbank.entity.UnitStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BloodUnitRepository extends JpaRepository<BloodUnit, Long> {

    Optional<BloodUnit> findByUnitBarcode(String unitBarcode);

    boolean existsByUnitBarcode(String unitBarcode);

    List<BloodUnit> findByBloodBankId(Long bloodBankId);

    List<BloodUnit> findByStatus(UnitStatus status);

    @Query("SELECT u FROM BloodUnit u WHERE u.bloodBank.id = :bankId AND u.bloodGroup = :bloodGroup AND u.componentType = :componentType AND u.status = 'AVAILABLE' AND u.expiryDate >= :currentDate ORDER BY u.expiryDate ASC")
    List<BloodUnit> findAvailableForAllocation(
            @Param("bankId") Long bankId,
            @Param("bloodGroup") String bloodGroup,
            @Param("componentType") ComponentType componentType,
            @Param("currentDate") LocalDate currentDate
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM BloodUnit u WHERE u.id IN :ids")
    List<BloodUnit> findAllByIdWithLock(@Param("ids") List<Long> ids);

    @Query("SELECT u.bloodGroup as bloodGroup, u.componentType as componentType, count(u) as count " +
           "FROM BloodUnit u WHERE u.status = 'AVAILABLE' AND u.expiryDate >= :currentDate " +
           "GROUP BY u.bloodGroup, u.componentType")
    List<Object[]> getAvailabilityMatrix(@Param("currentDate") LocalDate currentDate);

    @Query("SELECT count(u) FROM BloodUnit u WHERE u.expiryDate <= :threshold AND u.status = 'AVAILABLE'")
    long countExpiringSoon(@Param("threshold") LocalDate threshold);

    long countByStatus(UnitStatus status);
}
