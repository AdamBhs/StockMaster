package com.stockmaster.warehouseservice;

import com.stockmaster.warehouseservice.entity.Warehouse;
import com.stockmaster.warehouseservice.repository.WarehouseRepository;
import com.stockmaster.warehouseservice.service.WarehouseService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StockLogicTest {
    private final WarehouseRepository repository = mock(WarehouseRepository.class);
    private final WarehouseService service = new WarehouseService(repository);

    @Test
    void inactiveRecordsCannotBeUpdatedById() {
        Warehouse item = new Warehouse();
        item.setActive(false);
        when(repository.findById(1L)).thenReturn(Optional.of(item));

        var error = assertThrows(ResponseStatusException.class,
                () -> service.update(1L, new Warehouse()));
        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
        verify(repository, never()).save(any(Warehouse.class));
    }

    @Test
    void createIgnoresClientSuppliedIdAndActiveFlag() {
        Warehouse item = new Warehouse();
        item.setId(1L);
        item.setActive(false);
        service.create(item);

        verify(repository).save(item);
        assertNull(item.getId());
        assertTrue(item.getActive());
    }
}
