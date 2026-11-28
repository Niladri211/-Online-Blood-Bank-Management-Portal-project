package com.bloodbank.controller;

import com.bloodbank.dto.AuthDto;
import com.bloodbank.entity.DonorProfile;
import com.bloodbank.entity.Role;
import com.bloodbank.entity.User;
import com.bloodbank.repository.DonorProfileRepository;
import com.bloodbank.repository.UserRepository;
import com.bloodbank.security.JwtTokenProvider;
import com.bloodbank.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Endpoints for user registration, login, and JWT retrieval")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final DonorProfileRepository donorProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and issue JWT token")
    public ResponseEntity<AuthDto.AuthResponse> login(@Valid @RequestBody AuthDto.LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail().trim(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);
        UserPrincipal userDetails = (UserPrincipal) authentication.getPrincipal();

        return ResponseEntity.ok(AuthDto.AuthResponse.builder()
                .token(jwt)
                .type("Bearer")
                .id(userDetails.getId())
                .email(userDetails.getEmail())
                .fullName(userDetails.getFullName())
                .phoneNumber(userDetails.getPhoneNumber())
                .role(userDetails.getRole())
                .build());
    }

    @PostMapping("/register")
    @Transactional
    @Operation(summary = "Register a new user account with role")
    public ResponseEntity<?> register(@Valid @RequestBody AuthDto.RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail().trim())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "An account with this email is already registered."));
        }

        // Enforce role authorization: public registration is ONLY permitted for DONOR and REQUESTER
        Role requestedRole = request.getRole();
        if (requestedRole == Role.ADMIN || requestedRole == Role.HOSPITAL_STAFF || requestedRole == Role.BLOOD_BANK_STAFF) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Registration for staff and administrator roles requires institutional approval."));
        }

        User user = User.builder()
                .email(request.getEmail().trim())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .phoneNumber(request.getPhoneNumber().trim())
                .role(requestedRole)
                .active(true)
                .build();

        User saved = userRepository.save(user);

        // Transactionally create Donor Profile if role is DONOR
        if (requestedRole == Role.DONOR) {
            LocalDate dob;
            try {
                dob = request.getDateOfBirth() != null ? LocalDate.parse(request.getDateOfBirth()) : LocalDate.of(1995, 1, 1);
            } catch (Exception e) {
                dob = LocalDate.of(1995, 1, 1);
            }

            DonorProfile profile = DonorProfile.builder()
                    .user(saved)
                    .bloodGroup(request.getBloodGroup() != null ? request.getBloodGroup() : "O+")
                    .dateOfBirth(dob)
                    .gender(request.getGender() != null ? request.getGender().toUpperCase() : "MALE")
                    .address(request.getAddress() != null ? request.getAddress().trim() : "")
                    .city(request.getCity() != null ? request.getCity().trim() : "")
                    .state(request.getState() != null ? request.getState().trim() : "")
                    .pincode(request.getPincode() != null ? request.getPincode().trim() : "")
                    .available(true)
                    .medicalDeclaration("Self-declaration: No active infections, chronic diseases, or recent surgeries.")
                    .build();

            donorProfileRepository.save(profile);
        }

        String jwt = tokenProvider.generateTokenFromUsername(saved.getEmail(), saved.getRole().name());

        return ResponseEntity.status(HttpStatus.CREATED).body(AuthDto.AuthResponse.builder()
                .token(jwt)
                .type("Bearer")
                .id(saved.getId())
                .email(saved.getEmail())
                .fullName(saved.getFullName())
                .phoneNumber(saved.getPhoneNumber())
                .role(saved.getRole())
                .build());
    }

    @GetMapping("/me")
    @Operation(summary = "Retrieve current authenticated user context")
    public ResponseEntity<AuthDto.UserSummaryDto> getCurrentUser(@AuthenticationPrincipal UserPrincipal currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(AuthDto.UserSummaryDto.builder()
                .id(currentUser.getId())
                .email(currentUser.getEmail())
                .fullName(currentUser.getFullName())
                .phoneNumber(currentUser.getPhoneNumber())
                .role(currentUser.getRole())
                .active(currentUser.isActive())
                .build());
    }
}
