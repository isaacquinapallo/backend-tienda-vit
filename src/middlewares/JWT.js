import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { supabaseAdmin } from "../config/supabaseClient.js";

dotenv.config();
export function signJwt(payload, options = {}) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || "7d",
    ...options,
  });
}
export function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Token requerido" });
    }

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.id) {
      return res.status(401).json({ message: "Token inválido o sin ID" });
    }

    req.user = decoded;
    next();
  } catch (err) {
    console.error("Error JWT:", err.message);
    res.status(401).json({ message: "Token inválido o expirado" });
  }
}
export async function requireAdmin(req, res, next) {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: "Token requerido" });

    const token = auth.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id)
      return res
        .status(401)
        .json({ message: "Token inválido (sin ID de usuario)" });

    const { data: user, error } = await supabaseAdmin
      .from("usuarios")
      .select("id, email, role, activo")
      .eq("id", decoded.id)
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return res.status(403).json({ message: "Error consultando usuario" });
    }

    if (!user || user.role.toLowerCase() !== "admin") {
      return res
        .status(403)
        .json({ message: "Acceso denegado. Se requiere rol administrador." });
    }
    req.admin = user;
    next();
  } catch (err) {
    console.error("Error en requireAdmin:", err);
    res.status(401).json({ message: "Token inválido o expirado" });
  }
}
