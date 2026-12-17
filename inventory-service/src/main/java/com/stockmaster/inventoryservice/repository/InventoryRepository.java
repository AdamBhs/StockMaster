package com.stockmaster.inventoryservice.repository;

import com.stockmaster.inventoryservice.entity.Inventory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InventoryRepository
        extends JpaRepository<Inventory, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    SELECT i FROM Inventory i
    WHERE i.productId = :productId
    AND i.warehouseId = :warehouseId
""")
    Optional<Inventory> findByProductIdAndWarehouseIdForUpdate(
            @Param("productId") Long productId,
            @Param("warehouseId") Long warehouseId
    );

    List<Inventory> findAllByProductId(Long productId);

    List<Inventory> findAllByWarehouseId(Long warehouseId);
}