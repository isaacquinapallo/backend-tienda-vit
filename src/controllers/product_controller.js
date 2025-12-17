import { supabaseAdmin } from "../config/supabaseClient.js";

export async function createProduct(req, res) {
  try {
    const { nombre, descripcion, precio, stock, categoria_id, publicado, imagenes } = req.body;

    if (!nombre || !descripcion || !precio || !stock || !categoria_id) {
      return res.status(400).json({ message: "Todos los campos son obligatorios." });
    }
    if (isNaN(precio) || precio <= 0) {
      return res.status(400).json({ message: "El precio debe ser mayor que 0." });
    }
    if (isNaN(stock) || stock < 0) {
      return res.status(400).json({ message: "El stock debe ser un número válido." });
    }
    const { data: producto, error: errorProducto } = await supabaseAdmin
      .from("productos")
      .insert([{ nombre, descripcion, precio, stock, categoria_id, publicado }])
      .select("*")
      .single();

    if (errorProducto) throw errorProducto;
    if (imagenes && Array.isArray(imagenes) && imagenes.length > 0) {
      const imagenData = imagenes.map((url) => ({
        producto_id: producto.id,
        url,
      }));
      await supabaseAdmin.from("imagenes_producto").insert(imagenData);
    }

    res.status(201).json({
      message: "Producto creado correctamente.",
      producto,
    });
  } catch (err) {
    console.error("Error al crear producto:", err);
    res.status(500).json({ error: "Error al crear producto" });
  }
const { count } = await supabaseAdmin
  .from("productos")
  .select("id", { count: "exact", head: true })
  .ilike("nombre", nombre);

if (count > 0) {
  return res.status(400).json({
    message: "Ya existe un producto con ese nombre."
  });
}

}
export async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const { nombre, descripcion, precio, stock, publicado, nuevas_imagenes } = req.body;

    const patch = { 
      nombre, 
      descripcion, 
      precio, 
      stock, 
      publicado, 
      updated_at: new Date().toISOString() 
    };

    const { data: producto, error } = await supabaseAdmin
      .from("productos")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;

    if (nuevas_imagenes && nuevas_imagenes.length > 0) {
      const imagenData = nuevas_imagenes.map((url) => ({
        producto_id: producto.id,
        url,
      }));
      await supabaseAdmin.from("imagenes_producto").insert(imagenData);
    }

    res.json({ message: "Producto actualizado correctamente.", producto });
  } catch (err) {
    console.error("Error al actualizar producto:", err);
    res.status(500).json({ error: "Error al actualizar producto" });
  }
}
export async function searchProducts(req, res) {
  try {
    const { q } = req.query;
    const query = q ? `%${q}%` : "%";

    const { data, error } = await supabaseAdmin
      .from("productos")
      .select("*, imagenes_producto(url)")
      .ilike("nombre", query);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error("Error al buscar productos:", err);
    res.status(500).json({ error: "Error al buscar productos" });
  }
}

export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;

    await supabaseAdmin.from("imagenes_producto").delete().eq("producto_id", id);
    await supabaseAdmin.from("productos").delete().eq("id", id);

    res.json({ message: "Producto eliminado correctamente." });
  } catch (err) {
    console.error("Error al eliminar producto:", err);
    res.status(500).json({ error: "Error al eliminar producto" });
  }
}

export async function listProducts(req, res) {
  try {
    const { data, error } = await supabaseAdmin
      .from("productos")
      .select("id, nombre, descripcion, precio, stock, publicado, categoria_id, created_at, updated_at, imagenes_producto(url)");

    if (error) throw error;

    res.json(data);
  } catch (err) {
    console.error("Error al listar productos:", err);
    res.status(500).json({ error: "Error al listar productos" });
  }
}

export async function getProductById(req, res) {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from("productos")
      .select("*, imagenes_producto(url)")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ message: "Producto no encontrado." });

    res.json(data);
  } catch (err) {
    console.error("Error al obtener producto por ID:", err);
    res.status(500).json({ error: "Error al obtener producto." });
  }
}
export async function filterProducts(req, res) {
  try {
    const { nombre, categoria_id, precio_min, precio_max, disponible } = req.query;

    let query = supabaseAdmin
      .from("productos")
      .select("*, imagenes_producto(url), categorias(nombre)")
      .eq("publicado", true);

    if (nombre) query = query.ilike("nombre", `%${nombre}%`);
    if (categoria_id) query = query.eq("categoria_id", categoria_id);
    if (precio_min) query = query.gte("precio", parseFloat(precio_min));
    if (precio_max) query = query.lte("precio", parseFloat(precio_max));
    if (disponible === "true") query = query.gt("stock", 0);

    const { data, error } = await query;
    if (error) throw error;

    res.json(data);
  } catch (err) {
    console.error("Error en filtro:", err);
    res.status(500).json({ error: "Error al filtrar productos" });
  }
}
export const agregarImagenesAProducto = async (req, res) => {
  try {
    const { producto_id, urls } = req.body;

    if (!producto_id || !urls || urls.length === 0) {
      return res.status(400).json({ error: "Datos incompletos" });
    }

    const registros = urls.map(url => ({
      producto_id,
      url
    }));

    const { error } = await supabaseAdmin
      .from("imagenes_producto")
      .insert(registros);

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "No se pudieron registrar las imágenes" });
    }

    return res.json({ message: "Imágenes asociadas correctamente" });

  } catch (err) {
    console.error("Error asociando imágenes:", err);
    return res.status(500).json({ error: "Error interno" });
  }
};
