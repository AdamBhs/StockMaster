package com.stockmaster.notificationservice.service;

import com.stockmaster.events.LowStockEvent;
import com.stockmaster.notificationservice.config.RabbitMQConfig;
import com.stockmaster.notificationservice.entity.StockNotification;
import com.stockmaster.notificationservice.repository.NotificationRepository;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void handleLowStock(LowStockEvent event) {

        StockNotification notification = new StockNotification();

        notification.setProductId(event.productId());
        notification.setWarehouseId(event.warehouseId());
        notification.setCurrentQuantity(event.currentQuantity());
        notification.setMinimumStock(event.minimumStock());

        notification.setMessage(
                "Low stock detected for product ID "
                        + event.productId()
                        + ". Current quantity: "
                        + event.currentQuantity()
        );

        repository.save(notification);
    }

    public List<StockNotification> getAllNotifications() {
        return repository.findAll();
    }
}