import express from "express";
import { body } from "express-validator";

/* =======================
   AUTH CONTROLLERS
========================= */
import {
  register,
  verify,
  login,
  logout,
  forgotPassword,
  resetPassword,
  deleteAccount,
} from "../controllers/auth_controller.js";

/* =======================
   USER CONTROLLERS
========================= */
import {
  me,
  updateMe,
  getUserById,
  listUsers,
  adminUpdateUser,
  adminDeleteUser,
} from "../controllers/user_controller.js";

/* =======================
   ADMIN
========================= */
import { adminLogin,getStats } from "../controllers/admin_controller.js";

/* =======================
   PRODUCTOS
========================= */
import {
  createProduct,
  listProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
  filterProducts,
  agregarImagenesAProducto,
} from "../controllers/product_controller.js";

/* =======================
   UPLOAD / IMÁGENES
========================= */
import {
  uploadImage,
  uploadMiddleware, guardarAvatarUsuario
} from "../controllers/upload_controller.js";

/* =======================
   CARRITO
========================= */
import {
  getCart,
  addItem,
  updateItem,
  deleteItem,
  createCart,
} from "../controllers/cart_controller.js";

/* =======================
   PEDIDOS
========================= */
import {
  listOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  confirmarCompra,
  getUserOrders,
  getUserOrderById,
  summaryWhatsapp,
} from "../controllers/orders_admin_controller.js";

/* =======================
   CHATBOT IA
========================= */
import { chatbot } from "../controllers/chatbot_controller.js";

/* =======================
   MIDDLEWARES
========================= */
import {
  authRequired,
  requireAdmin,
} from "../middlewares/JWT.js";

import { filtrarProductos } from "../controllers/filters_controller.js";

import {
  listCategorias,
  createCategoria,
  getCategoria,
  updateCategoria,
  deleteCategoria
} from "../controllers/categorias_controller.js";

const router = express.Router();

/* =========================================================
   AUTENTICACIÓN (HU-001 y HU-002)
========================================================= */
router.post("/auth/register", body("email").isEmail(), register);
router.get("/auth/verify/:token", verify);
router.post("/auth/login", login);
router.post("/auth/logout", authRequired, logout);
router.post("/auth/forgot-password", body("email").isEmail(), forgotPassword);
router.post("/auth/reset-password", resetPassword);
router.delete("/auth/delete", authRequired, deleteAccount);

/* =========================================================
   PERFIL DE USUARIO (HU-003)
========================================================= */
router.get("/users/me", authRequired, me);
router.put("/users/me", authRequired, updateMe);
router.get("/users/:id", authRequired, requireAdmin, getUserById);

/* =========================================================
   ADMINISTRADOR
========================================================= */
// Login administrador
router.post("/auth/admin/login", adminLogin);

// Gestión de usuarios
router.get("/admin/users", authRequired, requireAdmin, listUsers);
router.put("/admin/users/:id", authRequired, requireAdmin, adminUpdateUser);
router.delete("/admin/users/:id", authRequired, requireAdmin, adminDeleteUser);

/* =========================================================
   SUBIDA DE IMÁGENES (MULTIPLES)
========================================================= */
// Subir imágenes a productos o avatar
router.post("/admin/upload", authRequired, requireAdmin, uploadMiddleware, uploadImage);

// Asociar imágenes a un producto
router.post("/admin/products/images", authRequired, requireAdmin, agregarImagenesAProducto);
router.post("/users/avatar", authRequired, guardarAvatarUsuario);
router.post("/users/avatar/upload",authRequired,
  uploadMiddleware,  // permite recibir archivos
  uploadImage         // sube a Supabase
);

/* =========================================================
   PRODUCTOS (CRUD)
========================================================= */
router.get("/admin/products", authRequired, requireAdmin, listProducts);
router.get("/admin/products/search", authRequired, requireAdmin, searchProducts);
router.get("/admin/products/:id", getProductById);
router.post("/admin/products", authRequired, requireAdmin, createProduct);
router.put("/admin/products/:id", authRequired, requireAdmin, updateProduct);
router.delete("/admin/products/:id", authRequired, requireAdmin, deleteProduct);
router.get("/productos/:id", getProductById);
router.get("/productos", listProducts);

// Filtro público
router.get("/productos/filter", filtrarProductos);
router.get("/products/filter", filtrarProductos);

/* =========================================================
   CARRITO (HU-006)
========================================================= */
router.get("/cart", authRequired, getCart);
router.post("/cart", authRequired, addItem);
router.put("/cart/:id", authRequired, updateItem);
router.delete("/cart/:id", authRequired, deleteItem);
router.post("/cart/create", authRequired, createCart);

/* =========================================================
   PEDIDOS / COMPRAS (HU-008, HU-009)
========================================================= */
// ADMIN
router.get("/admin/orders", authRequired, requireAdmin, listOrders);
router.get("/admin/orders/:id", authRequired, requireAdmin, getOrderById);
router.put("/admin/orders/:id", authRequired, requireAdmin, updateOrderStatus);
router.delete("/admin/orders/:id", authRequired, requireAdmin, deleteOrder);

// CLIENTE
router.post("/orders/checkout", authRequired, confirmarCompra);
router.get("/orders/history", authRequired, getUserOrders);
router.get("/orders/history/:id", authRequired, getUserOrderById);
router.post("/orders/confirm", authRequired, confirmarCompra);

// Resumen WhatsApp
router.get("/orders/whatsapp", authRequired, summaryWhatsapp);

/* =========================================================
   CHATBOT IA (HU-010)
========================================================= */
router.post("/chatbot", chatbot);

/* =========================================================
   CATEGORÍAS (CRUD ADMIN)
========================================================= */router.get("/", listCategorias);
router.get("/categorias", listCategorias);
router.post("/admin/categorias", authRequired, requireAdmin, createCategoria);
router.get("/admin/categorias/:id", authRequired, requireAdmin, getCategoria);
router.put("/admin/categorias/:id", authRequired, requireAdmin, updateCategoria);
router.delete("/admin/categorias/:id", authRequired, requireAdmin, deleteCategoria);

router.get("/admin/stats", authRequired, requireAdmin, getStats);

export default router;
