package com.stockmaster.inventoryservice.repository;

import com.stockmaster.inventoryservice.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockMovementRepository
        extends JpaRepository<StockMovement, Long> {
}