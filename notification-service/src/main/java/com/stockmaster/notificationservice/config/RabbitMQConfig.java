package com.stockmaster.notificationservice.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "stockmaster.exchange";
    public static final String QUEUE = "notification.low-stock.queue";
    public static final String ROUTING_KEY = "inventory.low-stock";

    @Bean
    public TopicExchange stockmasterExchange() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    public Queue lowStockQueue() {
        return new Queue(QUEUE, true);
    }

    @Bean
    public Binding lowStockBinding(
            Queue lowStockQueue,
            TopicExchange stockmasterExchange) {

        return BindingBuilder
                .bind(lowStockQueue)
                .to(stockmasterExchange)
                .with(ROUTING_KEY);
    }

    @Bean
    public JacksonJsonMessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter(
                "com.stockmaster.events"
        );
    }
}