import { supabaseAdmin } from "../config/supabaseClient.js";

export async function listCategorias(req, res) {
  try {
    const { data, error } = await supabaseAdmin
      .from("categorias")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw error;

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Error al listar categorías" });
  }
}
export async function createCategoria(req, res) {
  try {
    const { nombre, descripcion, slug } = req.body;

    if (!nombre || !slug)
      return res.status(400).json({ message: "Nombre y slug son obligatorios." });

    const { count } = await supabaseAdmin
      .from("categorias")
      .select("id", { count: "exact", head: true })
      .eq("slug", slug);

    if (count > 0) {
      return res.status(400).json({
        message: "El slug ya existe. Debe ser único."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("categorias")
      .insert([{ nombre, descripcion, slug }])
      .select("*")
      .single();

    if (error) throw error;

    res.json({ message: "Categoría creada correctamente", categoria: data });
  } catch (err) {
    console.error("Error al crear categoría:", err);
    res.status(500).json({ error: "Error al crear categoría" });
  }
}

export async function getCategoria(req, res) {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from("categorias")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ message: "Categoría no encontrada" });

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener categoría" });
  }
}

export async function updateCategoria(req, res) {
  try {
    const { id } = req.params;
    const { nombre, descripcion, slug } = req.body;

    const { count } = await supabaseAdmin
      .from("categorias")
      .select("id", { count: "exact", head: true })
      .eq("slug", slug)
      .neq("id", id);

    if (count > 0) {
      return res.status(400).json({
        message: "Ya existe otra categoría con este slug."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("categorias")
      .update({ nombre, descripcion, slug })
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;

    res.json({ message: "Categoría actualizada correctamente.", categoria: data });

  } catch (err) {
    console.error("Error al actualizar categoría:", err);
    res.status(500).json({ error: "Error al actualizar categoría" });
  }
}

export async function deleteCategoria(req, res) {
  try {
    const { id } = req.params;
    
    const { count } = await supabaseAdmin
      .from("productos")
      .select("id", { count: "exact", head: true })
      .eq("categoria_id", id);

    if (count > 0) {
      return res.status(400).json({
        error: "No se puede eliminar una categoría con productos asociados"
      });
    }
    await supabaseAdmin.from("categorias").delete().eq("id", id);
    res.json({ message: "Categoría eliminada correctamente" });
  } catch (err) {
    res.status(500).json({ error: "Error al eliminar categoría" });
  }
}
