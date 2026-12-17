package com.stockmaster.warehouseservice.controller;

import com.stockmaster.warehouseservice.entity.Warehouse;
import com.stockmaster.warehouseservice.service.WarehouseService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/warehouses")
public class WarehouseController {

    private final WarehouseService service;

    public WarehouseController(WarehouseService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Warehouse create(@Valid @RequestBody Warehouse warehouse) {
        return service.create(warehouse);
    }

    @GetMapping
    public List<Warehouse> findAll() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public Warehouse findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @GetMapping("/code/{code}")
    public Warehouse findByCode(@PathVariable String code) {
        return service.findByCode(code);
    }

    @PutMapping("/{id}")
    public Warehouse update(
            @PathVariable Long id,
            @Valid @RequestBody Warehouse warehouse
    ) {
        return service.update(id, warehouse);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivate(@PathVariable Long id) {
        service.deactivate(id);
    }
}