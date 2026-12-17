package com.stockmaster.inventoryservice.controller;

import com.stockmaster.inventoryservice.dto.StockMovementRequest;
import com.stockmaster.inventoryservice.entity.Inventory;
import com.stockmaster.inventoryservice.entity.StockMovement;
import com.stockmaster.inventoryservice.service.InventoryService;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @PostMapping("/stock-in")
    public Inventory stockIn(
            @Valid @RequestBody StockMovementRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String performedBy = jwt.getClaimAsString("preferred_username");

        return inventoryService.stockIn(request, performedBy);
    }

    @PostMapping("/stock-out")
    public Inventory stockOut(
            @Valid @RequestBody StockMovementRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String performedBy = jwt.getClaimAsString("preferred_username");

        return inventoryService.stockOut(request, performedBy);
    }

    @GetMapping
    public List<Inventory> getAllInventory() {
        return inventoryService.getAllInventory();
    }

    @GetMapping("/product/{productId}")
    public List<Inventory> getByProduct(
            @PathVariable Long productId) {

        return inventoryService.getInventoryByProduct(productId);
    }

    @GetMapping("/warehouse/{warehouseId}")
    public List<Inventory> getByWarehouse(
            @PathVariable Long warehouseId) {

        return inventoryService.getInventoryByWarehouse(warehouseId);
    }

    @GetMapping("/movements")
    public List<StockMovement> getAllMovements() {
        return inventoryService.getAllMovements();
    }
}