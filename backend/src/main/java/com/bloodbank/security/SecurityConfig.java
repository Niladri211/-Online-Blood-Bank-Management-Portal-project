package com.bloodbank.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final UserDetailsServiceImpl userDetailsService;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Public endpoints
                .requestMatchers(
                    "/api/auth/**",
                    "/api/inventory/availability",
                    "/swagger-ui/**",
                    "/v3/api-docs/**",
                    "/api-docs/**"
                ).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/blood-banks/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/hospitals/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/donors").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/donations/slots").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/certificates/verify/**").permitAll()

                // Admin-only operations
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/blood-banks/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/blood-banks/*/verify").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/hospitals/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/hospitals/*/verify").hasRole("ADMIN")

                // Laboratory inventory operations & staff screening
                .requestMatchers(HttpMethod.GET, "/api/donations").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers(HttpMethod.POST, "/api/donations/*/screen-and-collect").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers(HttpMethod.POST, "/api/donations/*/verify-completion").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers(HttpMethod.GET, "/api/inventory").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers(HttpMethod.POST, "/api/inventory/units").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers(HttpMethod.PATCH, "/api/inventory/units/*/status").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers("/api/inventory/transactions").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")

                // Blood Request workflows
                .requestMatchers(HttpMethod.GET, "/api/requests").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF", "HOSPITAL_STAFF")
                .requestMatchers(HttpMethod.PATCH, "/api/requests/*/status").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF", "HOSPITAL_STAFF")
                .requestMatchers("/api/requests/*/reservations").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")
                .requestMatchers("/api/requests/*/issue").hasAnyRole("ADMIN", "BLOOD_BANK_STAFF")

                // Donor-specific operations
                .requestMatchers("/api/donors/me").hasRole("DONOR")
                .requestMatchers(HttpMethod.POST, "/api/donations").hasRole("DONOR")
                .requestMatchers(HttpMethod.PATCH, "/api/donations/**").hasRole("DONOR")
                .requestMatchers("/api/donations/my").hasRole("DONOR")
                .requestMatchers("/api/donations/history").hasRole("DONOR")
                .requestMatchers("/api/donations/appointments").hasRole("DONOR")
                .requestMatchers("/api/certificates/my").hasRole("DONOR")
                .requestMatchers("/api/certificates/**").hasAnyRole("DONOR", "ADMIN", "BLOOD_BANK_STAFF")

                // All other requests require authentication
                .anyRequest().authenticated()
            )
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:3000", "http://localhost:5173"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "X-Requested-With"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
