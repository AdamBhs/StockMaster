package com.stockmaster.productservice;

import com.stockmaster.productservice.entity.Product;
import com.stockmaster.productservice.repository.ProductRepository;
import com.stockmaster.productservice.service.ProductService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StockLogicTest {
    private final ProductRepository repository = mock(ProductRepository.class);
    private final ProductService service = new ProductService(repository);

    @Test
    void inactiveRecordsCannotBeUpdatedById() {
        Product item = new Product();
        item.setActive(false);
        when(repository.findById(1L)).thenReturn(Optional.of(item));

        var error = assertThrows(ResponseStatusException.class,
                () -> service.update(1L, new Product()));
        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
        verify(repository, never()).save(any(Product.class));
    }

    @Test
    void createIgnoresClientSuppliedIdAndActiveFlag() {
        Product item = new Product();
        item.setId(1L);
        item.setActive(false);
        service.create(item);

        verify(repository).save(item);
        assertNull(item.getId());
        assertTrue(item.getActive());
    }
}
