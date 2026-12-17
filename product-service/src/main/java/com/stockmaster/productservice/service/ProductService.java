package com.stockmaster.productservice.service;

import com.stockmaster.productservice.entity.Product;
import com.stockmaster.productservice.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    public Product create(Product product) {
        product.setId(null);
        product.setActive(true);
        if (repository.findBySkuIgnoreCase(product.getSku()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "SKU already exists"
            );
        }

        return repository.save(product);
    }

    @Transactional(readOnly = true)
    public List<Product> findAll() {
        return repository.findAllByActiveTrue();
    }

    @Transactional(readOnly = true)
    public Product findById(Long id) {
        return repository.findById(id)
                .filter(Product::getActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"
                ));
    }

    @Transactional(readOnly = true)
    public Product findBySku(String sku) {
        return repository.findBySkuIgnoreCase(sku)
                .filter(Product::getActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"
                ));
    }

    public Product update(Long id, Product updatedProduct) {
        Product product = findById(id);

        if (!product.getSku().equalsIgnoreCase(updatedProduct.getSku())
                && repository.findBySkuIgnoreCase(updatedProduct.getSku()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "SKU already exists"
            );
        }

        product.setSku(updatedProduct.getSku());
        product.setName(updatedProduct.getName());
        product.setDescription(updatedProduct.getDescription());
        product.setCategory(updatedProduct.getCategory());
        product.setMinimumStock(updatedProduct.getMinimumStock());

        return repository.save(product);
    }

    public void archive(Long id) {
        Product product = findById(id);
        product.setActive(false);
        repository.save(product);
    }
}