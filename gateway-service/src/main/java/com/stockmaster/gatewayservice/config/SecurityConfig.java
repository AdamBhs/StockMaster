package com.stockmaster.gatewayservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverterAdapter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import reactor.core.publisher.Mono;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(
            ServerHttpSecurity http,
            Converter<Jwt, Mono<AbstractAuthenticationToken>>
                    jwtAuthenticationConverter) {

        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)

                .authorizeExchange(exchange -> exchange
                        // Public health checks (Docker)
                        .pathMatchers("/actuator/health/**").permitAll()

                        // Read-only access
                        .pathMatchers(
                                HttpMethod.GET,
                                "/api/products/**",
                                "/api/warehouses/**",
                                "/api/inventory/**"
                        ).hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")

                        // Product management
                        .pathMatchers(
                                HttpMethod.POST,
                                "/api/products/**"
                        ).hasAnyRole("ADMIN", "MANAGER")

                        .pathMatchers(
                                HttpMethod.PUT,
                                "/api/products/**"
                        ).hasAnyRole("ADMIN", "MANAGER")

                        .pathMatchers(
                                HttpMethod.DELETE,
                                "/api/products/**"
                        ).hasRole("ADMIN")

                        // Warehouse management
                        .pathMatchers(
                                HttpMethod.POST,
                                "/api/warehouses/**"
                        ).hasAnyRole("ADMIN", "MANAGER")

                        .pathMatchers(
                                HttpMethod.PUT,
                                "/api/warehouses/**"
                        ).hasAnyRole("ADMIN", "MANAGER")

                        .pathMatchers(
                                HttpMethod.DELETE,
                                "/api/warehouses/**"
                        ).hasRole("ADMIN")

                        // Stock movements
                        .pathMatchers(
                                HttpMethod.POST,
                                "/api/inventory/stock-in",
                                "/api/inventory/stock-out"
                        ).hasAnyRole("ADMIN", "MANAGER", "EMPLOYEE")

                        // Notifications
                        .pathMatchers(
                                "/api/notifications/**"
                        ).hasAnyRole("ADMIN", "MANAGER")

                        // Everything else
                        .anyExchange().denyAll()
                )

                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(
                                        jwtAuthenticationConverter
                                )
                        )
                )

                .build();
    }

    @Bean
    public Converter<Jwt, Mono<AbstractAuthenticationToken>>
    jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

            List<GrantedAuthority> authorities = new ArrayList<>();

            Map<String, Object> realmAccess =
                    jwt.getClaim("realm_access");

            if (realmAccess != null &&
                    realmAccess.get("roles") instanceof Collection<?> roles) {

                for (Object role : roles) {
                    if (role instanceof String roleName) {
                        authorities.add(
                                new SimpleGrantedAuthority(
                                        "ROLE_" + roleName
                                )
                        );
                    }
                }
            }

            return authorities;
        });

        return new ReactiveJwtAuthenticationConverterAdapter(converter);
    }
}