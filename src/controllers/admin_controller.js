import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { supabaseAdmin } from "../config/supabaseClient.js";
import dotenv from "dotenv";

dotenv.config();

export async function adminLogin(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email y contraseña son requeridos." });

    const { data: user, error } = await supabaseAdmin
      .from("usuarios")
      .select("id, email, nombre, role, password_hash, activo")
      .eq("email", email)
      .single();

    if (error || !user)
      return res.status(401).json({ message: "Credenciales incorrectas." });

    if (user.role !== "admin" && user.role !== "administrador")
      return res.status(403).json({ message: "Acceso no autorizado." });

    if (!user.activo)
      return res.status(403).json({ message: "Cuenta desactivada." });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match)
      return res.status(401).json({ message: "Contraseña incorrecta." });

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    console.log(" Admin logueado:", user.id);

    res.json({
      message: "Inicio de sesión exitoso.",
      token,
      admin: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(" Error en adminLogin:", err);
    res.status(500).json({ message: "Error al iniciar sesión." });
  }
}
export async function getStats(req, res) {
  try {
 
    const [usuarios] = await db.query("SELECT COUNT(*) AS total FROM usuarios");

    const [productos] = await db.query("SELECT COUNT(*) AS total FROM productos");

    const [pedidos] = await db.query("SELECT COUNT(*) AS total FROM pedidos");

    const [ventas] = await db.query(`
      SELECT MONTH(creado_en) AS mes, SUM(monto_total) AS total
      FROM pedidos
      WHERE estado = 'completado'
      GROUP BY MONTH(creado_en)
      ORDER BY mes
    `);

    const [productosTop] = await db.query(`
      SELECT p.nombre, SUM(dp.cantidad) AS vendidos
      FROM detalle_pedidos dp
      JOIN productos p ON dp.producto_id = p.id
      GROUP BY p.id
      ORDER BY vendidos DESC
      LIMIT 5
    `);

 
    const [usuariosMes] = await db.query(`
      SELECT MONTH(creado_en) AS mes, COUNT(*) AS cantidad
      FROM usuarios
      GROUP BY MONTH(creado_en)
      ORDER BY mes
    `);

    return res.json({
      total_usuarios: usuarios[0].total,
      total_productos: productos[0].total,
      total_pedidos: pedidos[0].total,
      ventas_mensuales: ventas,
      productos_top: productosTop,
      usuarios_mensuales: usuariosMes,
      pedidos_pendientes: 5,
      pedidos_enviados: 10,
      pedidos_cancelados: 1,
    });

  } catch (err) {
    console.error("Error cargando estadísticas:", err);
    return res.status(500).json({ message: "Error cargando estadísticas" });
  }
}