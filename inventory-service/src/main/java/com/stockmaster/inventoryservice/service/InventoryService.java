package com.stockmaster.inventoryservice.service;

import com.stockmaster.inventoryservice.client.WarehouseClient;
import com.stockmaster.inventoryservice.dto.StockMovementRequest;
import com.stockmaster.inventoryservice.entity.Inventory;
import com.stockmaster.inventoryservice.entity.MovementType;
import com.stockmaster.inventoryservice.entity.StockMovement;
import com.stockmaster.inventoryservice.repository.InventoryRepository;
import com.stockmaster.inventoryservice.repository.StockMovementRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.stockmaster.events.LowStockEvent;
import com.stockmaster.inventoryservice.client.ProductClient;
import com.stockmaster.inventoryservice.config.RabbitMQConfig;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import java.time.LocalDateTime;

import java.util.List;

@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository movementRepository;

    private final ProductClient productClient;
    private final RabbitTemplate rabbitTemplate;

    private final WarehouseClient warehouseClient;

    public InventoryService(
            InventoryRepository inventoryRepository,
            StockMovementRepository movementRepository,
            ProductClient productClient,
            WarehouseClient warehouseClient,
            RabbitTemplate rabbitTemplate) {

        this.inventoryRepository = inventoryRepository;
        this.movementRepository = movementRepository;
        this.productClient = productClient;
        this.rabbitTemplate = rabbitTemplate;
        this.warehouseClient = warehouseClient;
    }

    @Transactional
    public Inventory stockIn(StockMovementRequest request, String performedBy) {

        int minimumStock = productClient.getActiveMinimumStock(request.productId());
        warehouseClient.validateWarehouse(request.warehouseId());

        Inventory inventory = inventoryRepository
                .findByProductIdAndWarehouseIdForUpdate(
                        request.productId(),
                        request.warehouseId()
                )
                .orElseGet(() -> {
                    Inventory newInventory = new Inventory();
                    newInventory.setProductId(request.productId());
                    newInventory.setWarehouseId(request.warehouseId());
                    newInventory.setQuantity(0);
                    return newInventory;
                });

        if (request.quantity() > Integer.MAX_VALUE - inventory.getQuantity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Stock quantity exceeds the supported limit"
            );
        }

        inventory.setQuantity(
                inventory.getQuantity() + request.quantity()
        );

        Inventory savedInventory = inventoryRepository.save(inventory);

        saveMovement(request, MovementType.IN, performedBy);

        checkLowStock(savedInventory, minimumStock);

        return savedInventory;
    }

    @Transactional
    public Inventory stockOut(StockMovementRequest request, String performedBy) {

        int minimumStock = productClient.getActiveMinimumStock(request.productId());
        warehouseClient.validateWarehouse(request.warehouseId());

        Inventory inventory = inventoryRepository
                .findByProductIdAndWarehouseIdForUpdate(
                        request.productId(),
                        request.warehouseId()
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "No inventory found for this product and warehouse"
                        )
                );

        if (inventory.getQuantity() < request.quantity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient stock"
            );
        }

        inventory.setQuantity(
                inventory.getQuantity() - request.quantity()
        );

        Inventory savedInventory = inventoryRepository.save(inventory);

        saveMovement(request, MovementType.OUT, performedBy);

        checkLowStock(savedInventory, minimumStock);

        return savedInventory;
    }

    private void checkLowStock(Inventory inventory, int minimumStock) {

        if (inventory.getQuantity() <= minimumStock) {

            LowStockEvent event = new LowStockEvent(
                    inventory.getProductId(),
                    inventory.getWarehouseId(),
                    inventory.getQuantity(),
                    minimumStock,
                    LocalDateTime.now().toString()
            );

            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EXCHANGE,
                    RabbitMQConfig.ROUTING_KEY,
                    event
            );
        }
    }

    private void saveMovement(
            StockMovementRequest request,
            MovementType type,
            String performedBy
    ) {
        StockMovement movement = new StockMovement();

        movement.setProductId(request.productId());
        movement.setWarehouseId(request.warehouseId());
        movement.setType(type);
        movement.setQuantity(request.quantity());
        movement.setDescription(request.description());
        movement.setPerformedBy(performedBy);

        movementRepository.save(movement);
    }

    public List<Inventory> getAllInventory() {
        return inventoryRepository.findAll();
    }

    public List<Inventory> getInventoryByProduct(Long productId) {
        return inventoryRepository.findAllByProductId(productId);
    }

    public List<Inventory> getInventoryByWarehouse(Long warehouseId) {
        return inventoryRepository.findAllByWarehouseId(warehouseId);
    }

    public List<StockMovement> getAllMovements() {
        return movementRepository.findAll();
    }
}