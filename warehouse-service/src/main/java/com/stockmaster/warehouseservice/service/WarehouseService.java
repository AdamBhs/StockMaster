package com.stockmaster.warehouseservice.service;

import com.stockmaster.warehouseservice.entity.Warehouse;
import com.stockmaster.warehouseservice.repository.WarehouseRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class WarehouseService {

    private final WarehouseRepository repository;

    public WarehouseService(WarehouseRepository repository) {
        this.repository = repository;
    }

    public Warehouse create(Warehouse warehouse) {

        warehouse.setId(null);
        warehouse.setActive(true);
        if (repository.findByCodeIgnoreCase(warehouse.getCode()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Warehouse code already exists"
            );
        }

        return repository.save(warehouse);
    }

    @Transactional(readOnly = true)
    public List<Warehouse> findAll() {
        return repository.findAllByActiveTrue();
    }

    @Transactional(readOnly = true)
    public Warehouse findById(Long id) {

        return repository.findById(id)
                .filter(Warehouse::getActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Warehouse not found"
                ));
    }

    @Transactional(readOnly = true)
    public Warehouse findByCode(String code) {

        return repository.findByCodeIgnoreCase(code)
                .filter(Warehouse::getActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Warehouse not found"
                ));
    }

    public Warehouse update(Long id, Warehouse updatedWarehouse) {

        Warehouse warehouse = findById(id);

        if (!warehouse.getCode().equalsIgnoreCase(updatedWarehouse.getCode())
                && repository.findByCodeIgnoreCase(updatedWarehouse.getCode()).isPresent()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Warehouse code already exists"
            );
        }

        warehouse.setCode(updatedWarehouse.getCode());
        warehouse.setName(updatedWarehouse.getName());
        warehouse.setAddress(updatedWarehouse.getAddress());
        warehouse.setDescription(updatedWarehouse.getDescription());

        return repository.save(warehouse);
    }

    public void deactivate(Long id) {

        Warehouse warehouse = findById(id);

        warehouse.setActive(false);

        repository.save(warehouse);
    }
}