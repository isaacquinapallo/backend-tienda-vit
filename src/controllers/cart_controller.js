import { supabaseAdmin } from "../config/supabaseClient.js";


async function ensureCart(userId) {

  const { data: activo } = await supabaseAdmin
    .from("carritos")
    .select("id")
    .eq("usuario_id", userId)
    .eq("estado", "abierto")
    .maybeSingle();

  if (activo) return activo.id;

  const { data: nuevo, error } = await supabaseAdmin
    .from("carritos")
    .insert([{ usuario_id: userId, estado: "abierto", subtotal: 0 }])
    .select("id")
    .single();

  if (error) throw error;
  return nuevo.id;
}

export async function getCart(req, res) {
  try {
    const userId = req.user.id;
    const carritoId = await ensureCart(userId);

    const { data: items } = await supabaseAdmin
      .from("items_carrito")
      .select("id, producto_id, nombre_producto, precio_unitario, cantidad, subtotal, imagen")
      .eq("carrito_id", carritoId);

    res.json({
      carrito_id: carritoId,
      items: items || []
    });
  } catch (err) {
    console.error("Error al obtener carrito:", err);
    res.status(500).json({ error: "Error al obtener carrito" });
  }
}

export async function addItem(req, res) {
  try {
    const userId = req.user.id;
    const { producto_id, cantidad } = req.body;

    if (!producto_id || !cantidad) {
      return res.status(400).json({ message: "Producto y cantidad son requeridos." });
    }

    const carritoId = await ensureCart(userId);

   
    const { data: producto } = await supabaseAdmin
      .from("productos")
      .select("id, nombre, precio, stock, imagenes_producto(url)")
      .eq("id", producto_id)
      .single();

    if (!producto) return res.status(404).json({ message: "Producto no encontrado." });

    const { data: existente } = await supabaseAdmin
      .from("items_carrito")
      .select("id, cantidad")
      .eq("carrito_id", carritoId)
      .eq("producto_id", producto_id)
      .maybeSingle();

    const nuevaCantidad = existente
      ? existente.cantidad + cantidad
      : cantidad;

    if (nuevaCantidad > producto.stock) {
      return res.status(400).json({
        message: `Stock insuficiente. Stock disponible: ${producto.stock}, en carrito: ${existente?.cantidad || 0}`,
      });
    }

    const imagen = producto.imagenes_producto?.[0]?.url || null;
    const subtotal = nuevaCantidad * producto.precio;

    if (existente) {
      await supabaseAdmin
        .from("items_carrito")
        .update({
          cantidad: nuevaCantidad,
          subtotal
        })
        .eq("id", existente.id);
    } else {
    
      await supabaseAdmin.from("items_carrito").insert([{
        carrito_id: carritoId,
        producto_id,
        nombre_producto: producto.nombre,
        precio_unitario: producto.precio,
        cantidad,
        subtotal: cantidad * producto.precio,
        imagen
      }]);
    }

    res.json({ message: "Producto añadido correctamente." });

  } catch (err) {
    console.error("Error al añadir producto:", err);
    res.status(500).json({ error: "Error al añadir producto al carrito" });
  }
}

export async function updateItem(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { cantidad } = req.body;

    const carritoId = await ensureCart(userId);

    const { data: item } = await supabaseAdmin
      .from("items_carrito")
      .select("producto_id")
      .eq("id", id)
      .eq("carrito_id", carritoId)
      .single();

    if (!item) return res.status(404).json({ message: "Ítem no encontrado." });

    const { data: producto } = await supabaseAdmin
      .from("productos")
      .select("stock, precio")
      .eq("id", item.producto_id)
      .single();

    if (cantidad > producto.stock) {
      return res.status(400).json({ message: "Stock insuficiente." });
    }

    const subtotal = cantidad * producto.precio;

    await supabaseAdmin
      .from("items_carrito")
      .update({ cantidad, subtotal })
      .eq("id", id);

    res.json({ message: "Item actualizado correctamente." });

  } catch (err) {
    console.error("Error al actualizar ítem:", err);
    res.status(500).json({ error: "Error al actualizar ítem" });
  }
}

export async function deleteItem(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const carritoId = await ensureCart(userId);

    await supabaseAdmin
      .from("items_carrito")
      .delete()
      .eq("id", id)
      .eq("carrito_id", carritoId);

    res.json({ message: "Ítem eliminado correctamente." });
  } catch (err) {
    console.error("Error al eliminar ítem:", err);
    res.status(500).json({ error: "Error al eliminar ítem" });
  }
}

export async function createCart(req, res) {
  try {
    const userId = req.user.id;

    const { data: existente } = await supabaseAdmin
      .from("carritos")
      .select("id")
      .eq("usuario_id", userId)
      .eq("estado", "abierto")
      .maybeSingle();

    if (existente) {
      return res.status(400).json({
        message: "Ya tienes un carrito abierto.",
        carrito_id: existente.id
      });
    }

    const { data: nuevo } = await supabaseAdmin
      .from("carritos")
      .insert([{ usuario_id: userId, estado: "abierto", subtotal: 0 }])
      .select("id")
      .single();

    res.json({
      message: "Carrito creado correctamente.",
      carrito_id: nuevo.id
    });

  } catch (err) {
    console.error("Error al crear carrito:", err);
    res.status(500).json({ error: "Error al crear carrito." });
  }
}

