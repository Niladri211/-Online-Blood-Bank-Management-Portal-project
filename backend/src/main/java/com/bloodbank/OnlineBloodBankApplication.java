package com.bloodbank;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * Online Blood Bank Management Portal
 * Final Year B.Tech CSE Project Main Entry Point
 */
@SpringBootApplication
@EnableTransactionManagement
@EnableScheduling
public class OnlineBloodBankApplication {

    public static void main(String[] args) {
        SpringApplication.run(OnlineBloodBankApplication.class, args);
    }
}
