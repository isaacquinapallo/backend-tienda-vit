# 🛍️ Backend Tienda VIT

Este proyecto implementa el backend para la aplicación **Tienda VIT**, desarrollada con **Node.js + Express** y **Supabase** como base de datos.

## 🚀 Funcionalidades Implementadas

### 📘 HU-001 — Registrar, Verificar y Eliminar Cuenta
- Registro de usuarios con envío de correo de verificación (Nodemailer)
- Activación mediante token (tabla `tokens`)
- Eliminación definitiva de cuenta (usuario y avatar en Supabase)

### 🔐 HU-002 — Iniciar Sesión, Cerrar Sesión y Restablecer Contraseña
- Login con JWT y verificación de cuenta activa
- Logout (token stateless)
- Recuperación de contraseña por correo con token temporal

### 👤 HU-003 — Gestión de Perfil
- Consultar perfil del usuario autenticado
- Actualizar datos personales (nombre, celular, provincia, avatar)

### 🧑‍💼 HU-004 — Gestión de Usuarios por Administrador
- Listar todos los usuarios
- Actualizar rol, nombre, provincia, etc.
- Eliminar o desactivar usuarios

### 🛒 HU-005 — Gestión de Catálogo de Productos
- Crear, listar, actualizar y eliminar productos
- Controlar consistencia ante ventas simultáneas
  
- Gestión de Productos e Imágenes
Este módulo permite crear, actualizar, eliminar y listar productos desde el panel de administración.
Cada producto puede contener una o varias imágenes, las cuales se almacenan en Supabase Storage mediante peticiones multipart/form-data.

### 🛒 HU-006 — Gestión de Carrito (Cliente)🗂️
El cliente registrado, necesita poder agregar, ver, modificar y eliminar productos en el carrito de compras para gestionar los artículos que desee comprar antes de confirmar el pedido

### 🤳 HU-007 — whatsApp📩
Los clientes podrán elegir productos y confirmar su pedido con un botón de compra rápida. Al hacer clic en este botón, el sistema genera automáticamente un mensaje personalizado con los productos seleccionados y sus detalles. Luego, este mensaje se adjunta a un enlace de WhatsApp con el formato https://wa.me/?text= , el cual abre el chat del negocio con la información lista para enviar. De esta manera, el cliente puede confirmar su compra fácilmente, y el vendedor recibe todos los datos del pedido directamente por WhatsApp.

### 💳🗒️ HU-008 — Gestión de Compras y pedidos (Administrador)📱
Como administrador, se necesita poder consultar, filtrar, actualizar y eliminar pedidos realizados por los clientes, para mantener el control de las órdenes de compra.

### 🗓️ HU-009 — Historial de Compras (Cliente)📊
El cliente, necesita poder visualizar mi historial de compras realizadas y consultar los detalles de pedidos anteriores para tener un registro de transacciones anteriores.

### 🤖 HU-010 —  Inteligencia Artificial de Chatbot🧑‍🧒‍🧒
Permitir que se pueda formular preguntas sobre: Productos disponibles, envíos, horarios, pagos, datos de contacto y soporte

### 📦📱 HU-011 — Filtrar productos🧩💻
Filtrar y buscar productos por parámetros (nombre, categoría, rango de precio, disponibilidad)

Seguridad:
Todas las rutas están protegidas con autenticación JWT y middleware requireAdmin, garantizando que solo los usuarios con rol administrador puedan realizar estas operacione

## ⚙️ Tecnologías Utilizadas
- Node.js + Express
- Nodemailer (Gmail SMTP)
- Helmet, CORS y Rate Limiting para seguridad
- Supabase (Base de datos + Storage)  
- JWT (Autenticación segura)  
- Multer (Manejo de archivos)
- Bcrypt (Encriptación de contraseñas)
- PostgreSQL Triggers y Policies  
---
## 🗃️ Estructura de Tablas Principales

| Tabla | Descripción |
|-------|--------------|
| `usuarios` | Datos del cliente o administrador. Incluye hash de contraseña y rol. |
| `productos` | Catálogo de productos con precios, stock, categoría y estado. |
| `imagenes_productos` | URLs de imágenes asociadas a cada producto. |
| `carritos` | Carrito de compras temporal por usuario. |
| `items_carrito` | Ítems individuales dentro del carrito. |
| `pedidos` | Órdenes confirmadas. |
| `items_pedido` | Productos incluidos en cada pedido. |
| `historial_estados_pedido` | Registro de cambios de estado de cada compra. |

---
## 🧠 Autor
**Isaac Quinapallo**  
Proyecto de titulación — Tecnólogo Superior en Desarrollo de Software
