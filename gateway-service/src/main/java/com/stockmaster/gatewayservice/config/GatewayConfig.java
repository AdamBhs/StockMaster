package com.stockmaster.gatewayservice.config;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class GatewayConfig {

    @Bean
    public RouteLocator customRoutes(RouteLocatorBuilder builder) {

        return builder.routes()

                .route("product-service", route -> route
                        .path("/api/products/**")
                        .uri("lb://product-service"))

                .route("warehouse-service", route -> route
                        .path("/api/warehouses/**")
                        .uri("lb://warehouse-service"))

                .route("inventory-service", route -> route
                        .path("/api/inventory/**")
                        .uri("lb://inventory-service"))

                .route("notification-service", route -> route
                        .path("/api/notifications/**")
                        .uri("lb://notification-service"))

                .build();
    }
}