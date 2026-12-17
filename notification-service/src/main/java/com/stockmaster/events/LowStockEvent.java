package com.stockmaster.events;

public record LowStockEvent(
        Long productId,
        Long warehouseId,
        Integer currentQuantity,
        Integer minimumStock,
        String occurredAt
) {}