package com.stockmaster.warehouseservice.repository;

import com.stockmaster.warehouseservice.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WarehouseRepository
        extends JpaRepository<Warehouse, Long> {

    Optional<Warehouse> findByCodeIgnoreCase(String code);

    List<Warehouse> findAllByActiveTrue();
}