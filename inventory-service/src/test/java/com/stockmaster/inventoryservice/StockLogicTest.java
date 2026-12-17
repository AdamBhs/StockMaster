package com.stockmaster.inventoryservice;

import com.stockmaster.events.LowStockEvent;
import com.stockmaster.inventoryservice.client.ProductClient;
import com.stockmaster.inventoryservice.client.WarehouseClient;
import com.stockmaster.inventoryservice.config.RabbitMQConfig;
import com.stockmaster.inventoryservice.dto.StockMovementRequest;
import com.stockmaster.inventoryservice.entity.Inventory;
import com.stockmaster.inventoryservice.repository.InventoryRepository;
import com.stockmaster.inventoryservice.repository.StockMovementRepository;
import com.stockmaster.inventoryservice.service.InventoryService;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StockLogicTest {
    private final InventoryRepository inventory = mock(InventoryRepository.class);
    private final StockMovementRepository movements = mock(StockMovementRepository.class);
    private final ProductClient products = mock(ProductClient.class);
    private final RabbitTemplate rabbit = mock(RabbitTemplate.class);
    private final InventoryService service = new InventoryService(
            inventory, movements, products, mock(WarehouseClient.class), rabbit);
    private final StockMovementRequest request = new StockMovementRequest(1L, 2L, 1, null);

    private Inventory balance(int quantity) {
        Inventory item = new Inventory();
        item.setProductId(1L);
        item.setWarehouseId(2L);
        item.setQuantity(quantity);
        when(inventory.findByProductIdAndWarehouseIdForUpdate(1L, 2L))
                .thenReturn(Optional.of(item));
        return item;
    }

    @Test
    void rejectsOverflowBeforeAnyWrite() {
        Inventory item = balance(Integer.MAX_VALUE);
        var error = assertThrows(ResponseStatusException.class,
                () -> service.stockIn(request, "operator"));
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(Integer.MAX_VALUE, item.getQuantity());
        verify(inventory, never()).save(any(Inventory.class));
        verifyNoInteractions(movements, rabbit);
    }

    @Test
    void reachingMinimumSendsOneAlertWithOneProductLookup() {
        Inventory item = balance(6);
        when(products.getActiveMinimumStock(1L)).thenReturn(5);
        when(inventory.save(item)).thenReturn(item);

        service.stockOut(request, "operator");

        assertEquals(5, item.getQuantity());
        verify(products).getActiveMinimumStock(1L);
        verify(rabbit).convertAndSend(eq(RabbitMQConfig.EXCHANGE),
                eq(RabbitMQConfig.ROUTING_KEY), any(LowStockEvent.class));
    }
}
