package com.bloodbank.dto;

import lombok.*;

import java.time.LocalDate;

public class DonorProfileDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long userId;
        private String fullName;
        private String email;
        private String phoneNumber;
        private String bloodGroup;
        private LocalDate dateOfBirth;
        private String gender;
        private String address;
        private String city;
        private String state;
        private String pincode;
        private LocalDate lastDonationDate;
        private boolean isAvailable;
        private String medicalDeclaration;
    }
}

