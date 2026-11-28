package com.bloodbank.controller;

import com.bloodbank.dto.DonationDto;
import com.bloodbank.dto.DonorProfileDto;
import com.bloodbank.entity.DonorProfile;
import com.bloodbank.entity.User;
import com.bloodbank.repository.DonorProfileRepository;
import com.bloodbank.repository.UserRepository;
import com.bloodbank.security.UserPrincipal;
import com.bloodbank.service.DonorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Donor Operations", description = "Donor profiles, appointment bookings, and donation history")
public class DonorController {

    private final DonorService donorService;
    private final DonorProfileRepository donorProfileRepository;
    private final UserRepository userRepository;

    @GetMapping("/donors/me")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "Get the profile for the logged in donor")
    public ResponseEntity<DonorProfileDto.Response> getMyProfile(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(donorService.getProfileDtoByUserId(currentUser.getId()));
    }

    @GetMapping("/donations/slots")
    @Operation(summary = "Get facility schedule, authoritative supported time slots, and slot availability")
    public ResponseEntity<DonationDto.FacilitySlotsResponse> getFacilitySlots(
            @RequestParam(required = false) Long bloodBankId,
            @RequestParam(required = false) LocalDate date,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        Long userId = currentUser != null ? currentUser.getId() : null;
        return ResponseEntity.ok(donorService.getFacilitySlots(bloodBankId, date, userId));
    }

    @GetMapping("/donations")
    @PreAuthorize("hasAnyRole('BLOOD_BANK_STAFF', 'ADMIN')")
    @Operation(summary = "List appointments for staff with optional facility, status, and date filters")
    public ResponseEntity<List<DonationDto.Response>> getFacilityDonations(
            @RequestParam(required = false) Long bloodBankId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) LocalDate date,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        return ResponseEntity.ok(donorService.getFacilityAppointments(bloodBankId, status, date, currentUser));
    }

    @PostMapping("/donations/{id}/screen-and-collect")
    @PreAuthorize("hasAnyRole('BLOOD_BANK_STAFF', 'ADMIN')")
    @Operation(summary = "Staff records on-site clinical screening and confirms donation collection")
    public ResponseEntity<DonationDto.Response> screenAndCollectDonation(
            @PathVariable Long id,
            @Valid @RequestBody DonationDto.ScreenAndCollectRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User staffUser = userRepository.findById(currentUser.getId()).orElse(null);
        return ResponseEntity.ok(donorService.screenAndCollect(id, request, staffUser));
    }

    @PostMapping("/donations")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "Book a blood donation appointment")
    public ResponseEntity<DonationDto.Response> scheduleDonation(
            @Valid @RequestBody DonationDto.ScheduleRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        User user = userRepository.findById(currentUser.getId()).orElseThrow();
        return ResponseEntity.ok(donorService.scheduleAppointment(request, user));
    }

    @GetMapping("/donations/my")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "List all donation appointments and completed donations for logged-in donor")
    public ResponseEntity<List<DonationDto.Response>> getMyDonations(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(donorService.getMyDonations(currentUser.getId()));
    }

    @GetMapping("/donations/history")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "List verified completed donations for logged-in donor")
    public ResponseEntity<List<DonationDto.Response>> getMyDonationHistory(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(donorService.getMyDonationHistory(currentUser.getId()));
    }

    @GetMapping("/donations/appointments")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "List all appointments for logged-in donor")
    public ResponseEntity<List<DonationDto.Response>> getMyAppointments(@AuthenticationPrincipal UserPrincipal currentUser) {
        return ResponseEntity.ok(donorService.getMyAppointments(currentUser.getId()));
    }

    @PatchMapping("/donations/{id}/cancel")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "Cancel a scheduled donation appointment")
    public ResponseEntity<DonationDto.Response> cancelDonation(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        return ResponseEntity.ok(donorService.cancelAppointment(id, currentUser.getId()));
    }

    @PatchMapping("/donations/{id}/reschedule")
    @PreAuthorize("hasRole('DONOR')")
    @Operation(summary = "Reschedule a scheduled donation appointment")
    public ResponseEntity<DonationDto.Response> rescheduleDonation(
            @PathVariable Long id,
            @Valid @RequestBody DonationDto.RescheduleRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser
    ) {
        return ResponseEntity.ok(donorService.rescheduleAppointment(id, request, currentUser.getId()));
    }

    @GetMapping("/donors")
    @Operation(summary = "Query registered blood donors with filtering")
    public ResponseEntity<List<DonorProfileDto.Response>> getDonors(
            @RequestParam(required = false) String bloodGroup,
            @RequestParam(required = false) String city
    ) {
        List<DonorProfile> profiles;
        if (bloodGroup != null && city != null) {
            profiles = donorProfileRepository.findByBloodGroupAndCityIgnoreCase(bloodGroup, city);
        } else if (bloodGroup != null) {
            profiles = donorProfileRepository.findByBloodGroup(bloodGroup);
        } else {
            profiles = donorProfileRepository.findAll();
        }
        List<DonorProfileDto.Response> dtos = profiles.stream()
                .map(donorService::mapToProfileDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(dtos);
    }
}
