package com.stockmaster.inventoryservice.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@Component
public class WarehouseClient {

    private final RestClient restClient;

    public WarehouseClient(
            RestClient.Builder builder,
            @Value("${services.warehouse.url}") String warehouseServiceUrl
    ) {
        this.restClient = builder
                .baseUrl(warehouseServiceUrl)
                .build();
    }

    public void validateWarehouse(Long warehouseId) {

        try {
            WarehouseResponse warehouse = restClient.get()
                    .uri("/api/warehouses/{id}", warehouseId)
                    .retrieve()
                    .body(WarehouseResponse.class);

            if (warehouse == null || !Boolean.TRUE.equals(warehouse.active())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Warehouse does not exist or is inactive"
                );
            }

        } catch (org.springframework.web.client.HttpClientErrorException.NotFound ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Warehouse with ID " + warehouseId + " does not exist"
            );
        } catch (org.springframework.web.client.RestClientException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Warehouse Service is currently unavailable"
            );
        }
    }

    private record WarehouseResponse(
            Long id,
            Boolean active
    ) {}
}