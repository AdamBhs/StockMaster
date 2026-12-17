package com.stockmaster.notificationservice.controller;

import com.stockmaster.notificationservice.entity.StockNotification;
import com.stockmaster.notificationservice.service.NotificationService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(
            NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<StockNotification> getAllNotifications() {
        return notificationService.getAllNotifications();
    }
}