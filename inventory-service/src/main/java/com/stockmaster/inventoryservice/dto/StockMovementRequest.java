package com.stockmaster.inventoryservice.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record StockMovementRequest(

        @NotNull
        @Positive
        Long productId,

        @NotNull
        @Positive
        Long warehouseId,

        @NotNull
        @Positive
        Integer quantity,

        String description

) {}