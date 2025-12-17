import { usuarios as Users } from "../models/usuario.js";
import { supabaseAdmin } from "../config/supabaseClient.js";

export async function me(req, res) {
  try {
    const u = await Users.findById(req.user.id);
    if (!u) return res.status(404).json({ message: "Usuario no encontrado." });

    const { password_hash, ...safe } = u;
    res.json(safe);
  } catch (err) {
    console.error(" Error al obtener perfil:", err);
    res.status(500).json({ message: "Error interno." });
  }
}
export async function updateMe(req, res) {
  try {
    const allowed = ["nombre", "apellido", "celular", "provincia", "avatar"];
    const patch = {};

    for (const k of allowed) if (k in req.body) patch[k] = req.body[k];

    const updated = await Users.updateById(req.user.id, {
      ...patch,
      updated_at: new Date().toISOString(),
    });

    const { password_hash, ...safe } = updated;
    res.json({ message: "Perfil actualizado correctamente.", user: safe });
  } catch (err) {
    console.error(" Error al actualizar perfil:", err);
    res.status(500).json({ message: "Error interno." });
  }
}

export async function getUserById(req, res) {
  try {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("usuarios")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data)
      return res.status(404).json({ message: "Usuario no encontrado." });
    res.json(data);
  } catch (err) {
    console.error(" Error al obtener usuario:", err);
    res.status(500).json({ message: "Error interno." });
  }
}
export async function listUsers(req, res) {
  try {
    const { data, error } = await supabaseAdmin
      .from("usuarios")
      .select(
        "id, email, nombre, apellido, celular, provincia, role, is_verified, activo, created_at, updated_at"
      )
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error(" Error al listar usuarios:", err);
    res.status(500).json({ error: "Error al listar usuarios" });
  }
}
export async function adminUpdateUser(req, res) {
  try {
    const { id } = req.params;
    const allowed = [
      "nombre",
      "apellido",
      "celular",
      "provincia",
      "role",
      "is_verified",
      "activo",
    ];
    const patch = {};

    for (const key of allowed) if (key in req.body) patch[key] = req.body[key];
    patch.updated_at = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .from("usuarios")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;
    res.json({ message: "Usuario actualizado correctamente.", user: data });
  } catch (err) {
    console.error(" Error al actualizar usuario (admin):", err);
    res.status(500).json({ error: "Error al actualizar usuario" });
  }
}

export async function adminDeleteUser(req, res) {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin
      .from("usuarios")
      .delete()
      .eq("id", id);

    if (error) throw error;
    res.json({ message: "Usuario eliminado correctamente." });
  } catch (err) {
    console.error(" Error al eliminar usuario:", err);
    res.status(500).json({ error: "Error al eliminar usuario" });
  }
}
