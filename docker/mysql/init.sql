CREATE DATABASE IF NOT EXISTS stockmaster_products;
CREATE DATABASE IF NOT EXISTS stockmaster_warehouses;
CREATE DATABASE IF NOT EXISTS stockmaster_inventory;
CREATE DATABASE IF NOT EXISTS stockmaster_notifications;

CREATE USER IF NOT EXISTS 'product_usr'@'%' IDENTIFIED BY 'Product123!';
CREATE USER IF NOT EXISTS 'warehouse_usr'@'%' IDENTIFIED BY 'Warehouse123!';
CREATE USER IF NOT EXISTS 'inventory_usr'@'%' IDENTIFIED BY 'Inventory123!';
CREATE USER IF NOT EXISTS 'notification_usr'@'%' IDENTIFIED BY 'Notification123!';

GRANT ALL PRIVILEGES ON stockmaster_products.* TO 'product_usr'@'%';
GRANT ALL PRIVILEGES ON stockmaster_warehouses.* TO 'warehouse_usr'@'%';
GRANT ALL PRIVILEGES ON stockmaster_inventory.* TO 'inventory_usr'@'%';
GRANT ALL PRIVILEGES ON stockmaster_notifications.* TO 'notification_usr'@'%';
