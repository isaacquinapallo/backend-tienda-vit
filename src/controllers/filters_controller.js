import { supabaseAdmin } from "../config/supabaseClient.js";

export async function filterProducts(req, res) {
  try {
    const { nombre, categoria_id, precio_min, precio_max, disponible } = req.query;

    let query = supabaseAdmin
      .from("productos")
      .select(`
        id,
        nombre,
        descripcion,
        precio,
        stock,
        publicado,
        categoria_id,
        imagenes_producto ( url ),
        categorias ( nombre )
      `)
      .eq("publicado", true);

    if (nombre && nombre.trim() !== "") {
      const palabra = nombre.trim();
      query = query.or(
        `nombre.ilike.%${palabra}%,descripcion.ilike.%${palabra}%`
      ); 
    }

    if (categoria_id) {
      query = query.eq("categoria_id", categoria_id);
    }

    if (precio_min) {
      const min = Number(precio_min);
      if (isNaN(min)) {
        return res.status(400).json({ error: "precio_min inválido" });
      }
      query = query.gte("precio", min);
    }

    if (precio_max) {
      const max = Number(precio_max);
      if (isNaN(max)) {
        return res.status(400).json({ error: "precio_max inválido" });
      }
      query = query.lte("precio", max);
    }
    if (disponible === "true") {
      query = query.gt("stock", 0);
    }

    const { data, error } = await query;

    if (error) throw error;

    return res.json(data || []);
  } catch (err) {
    console.error("Error en filtro:", err);
    return res.status(500).json({
      error: "Error al filtrar productos",
      details: err.message,
    });
  }
}

export async function filtrarProductos(req, res) {
  return filterProducts(req, res);
}
