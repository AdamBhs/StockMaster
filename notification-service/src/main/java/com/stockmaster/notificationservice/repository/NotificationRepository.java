package com.stockmaster.notificationservice.repository;

import com.stockmaster.notificationservice.entity.StockNotification;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository
        extends JpaRepository<StockNotification, Long> {
}