 CREATE DATABASE IF NOT EXISTS paso
 CHARACTER SET utf8mb4;
USE paso;
CREATE TABLE IF NOT EXISTS usuarios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('cliente', 'admin') NOT NULL DEFAULT 'cliente'
);
CREATE TABLE IF NOT EXISTS zapatos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    marca VARCHAR(80) NOT NULL,
    talla TINYINT UNSIGNED NOT NULL,
    precio DECIMAL(12,2) NOT NULL,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    imagen VARCHAR(500),
    CHECK (talla BETWEEN 15 AND 55),
    CHECK (precio > 0)
);
INSERT INTO zapatos (nombre, marca, talla, precio, stock)
SELECT 'Andén', 'Paso', 39, 129000, 7 WHERE NOT EXISTS (SELECT 1 FROM zapatos);
INSERT INTO zapatos (nombre, marca, talla, precio, stock)
SELECT 'Terreno', 'Paso', 42, 189000, 4 WHERE NOT EXISTS (SELECT 1 FROM zapatos WHERE nombre = 'Terreno');
