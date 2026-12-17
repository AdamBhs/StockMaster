package com.stockmaster.inventoryservice.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

@Component
public class ProductClient {

    private final RestClient restClient;

    public ProductClient(
            RestClient.Builder builder,
            @Value("${services.product.url}") String productUrl) {

        this.restClient = builder.baseUrl(productUrl).build();
    }

    public int getActiveMinimumStock(Long productId) {

        try {
            ProductResponse product = restClient.get()
                    .uri("/api/products/{id}", productId)
                    .retrieve()
                    .body(ProductResponse.class);

            if (product == null || !Boolean.TRUE.equals(product.active())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Product does not exist or is inactive"
                );
            }

            if (product.minimumStock() == null || product.minimumStock() < 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY, "Invalid product minimum stock"
                );
            }
            return product.minimumStock();
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Product with ID " + productId + " does not exist"
            );
        } catch (RestClientException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Product Service is currently unavailable"
            );
        }
    }

    private record ProductResponse(
            Long id,
            Integer minimumStock,
            Boolean active
    ) {}
}