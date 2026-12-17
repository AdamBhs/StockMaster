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

    public Integer getMinimumStock(Long productId) {

        ProductInfo product = restClient.get()
                .uri("/api/products/{id}", productId)
                .retrieve()
                .body(ProductInfo.class);

        if (product == null || product.minimumStock() == null) {
            throw new IllegalStateException(
                    "Could not retrieve product minimum stock"
            );
        }

        return product.minimumStock();
    }

    public void validateProduct(Long productId) {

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

    private record ProductInfo(Integer minimumStock) {}

    private record ProductResponse(
            Long id,
            Integer minimumStock,
            Boolean active
    ) {}
}