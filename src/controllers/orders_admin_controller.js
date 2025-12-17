import { supabaseAdmin } from "../config/supabaseClient.js";
import dotenv from "dotenv";
dotenv.config();

const PHONE = process.env.WHATSAPP_PHONE || "593984965565";
const CATALOG_LINK = process.env.WHATSAPP_CATALOG || `https://wa.me/c/${PHONE}`;

export async function listOrders(req, res) {
  try {
    const { estado, usuario_id } = req.query;
    let query = supabaseAdmin.from("pedidos").select("*");

    if (estado) query = query.eq("estado", estado);
    if (usuario_id) query = query.eq("usuario_id", usuario_id);

    const { data, error } = await query.order("creado_en", {
      ascending: false,
    });
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    console.error(" Error al listar pedidos:", err);
    res.status(500).json({ error: "Error al listar pedidos" });
  }
}

export async function getOrderById(req, res) {
  try {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("pedidos")
      .select("*, items_pedido(*)")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Pedido no encontrado" });
    res.json(data);
  } catch (err) {
    console.error(" Error al obtener pedido:", err);
    res.status(500).json({ error: "Error al obtener pedido" });
  }
}

export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { nuevo_estado, razon } = req.body;

    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("estado, usuario_id")
      .eq("id", id)
      .maybeSingle();

    if (!pedido) return res.status(404).json({ error: "Pedido no encontrado" });

    await supabaseAdmin
      .from("pedidos")
      .update({ estado: nuevo_estado })
      .eq("id", id);

    await supabaseAdmin.from("historial_estados_pedido").insert([
      {
        pedido_id: id,
        de_estado: pedido.estado,
        a_estado: nuevo_estado,
        razon,
        cambiado_por: req.admin?.email || "admin@vit.com",
        fecha_cambio: new Date().toISOString(),
      },
    ]);

    const link = await generarMensajeAdminWhatsApp(id, nuevo_estado, razon);

    res.json({
      message: `Estado actualizado a ${nuevo_estado} correctamente.`,
      whatsapp_url: link,
    });
  } catch (err) {
    console.error(" Error al actualizar estado:", err);
    res.status(500).json({ error: "Error al actualizar estado del pedido" });
  }
}

export async function deleteOrder(req, res) {
  try {
    const { id } = req.params;
    await supabaseAdmin.from("items_pedido").delete().eq("pedido_id", id);
    await supabaseAdmin.from("pedidos").delete().eq("id", id);
    res.json({ message: "Pedido eliminado correctamente." });
  } catch (err) {
    console.error("Error al eliminar pedido:", err);
    res.status(500).json({ error: "Error al eliminar pedido" });
  }
}

export async function getUserOrders(req, res) {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const offset = (page - 1) * limit;

    const { data, error } = await supabaseAdmin
      .from("vw_historial_compras")
      .select("*")
      .eq("usuario_id", userId)
      .range(offset, offset + limit - 1)
      .order("creado_en", { ascending: false });

    if (error) throw error;
    const pedidosMap = {};
    for (const row of data) {
      if (!pedidosMap[row.pedido_id]) {
        pedidosMap[row.pedido_id] = {
          id: row.pedido_id,
          numero_orden: row.numero_orden,
          estado: row.estado,
          metodo_pago: row.metodo_pago,
          monto_total: row.monto_total,
          provincia: row.provincia,
          direccion: row.direccion,
          creado_en: row.creado_en,
          items: [],
        };
      }
      pedidosMap[row.pedido_id].items.push({
        nombre_producto: row.nombre_producto,
        cantidad: row.cantidad,
        subtotal: row.subtotal_item,
      });
    }
    const { count } = await supabaseAdmin
      .from("pedidos")
      .select("id", { count: "exact", head: true })
      .eq("usuario_id", userId);

    const totalPages = Math.ceil(count / limit);

    res.json({
      page,
      totalPages,
      totalPedidos: count,
      pedidos: Object.values(pedidosMap),
    });
  } catch (err) {
    console.error(" Error al obtener historial:", err);
    res.status(500).json({ error: "Error al obtener historial de compras" });
  }
}
export async function getUserOrderById(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from("pedidos")
      .select(
        `
        id, numero_orden, estado, monto_total, metodo_pago, creado_en,
        provincia, direccion, telefono, nombre_receptor,
        items_pedido(nombre_producto, cantidad, subtotal)
      `
      )
      .eq("usuario_id", userId)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Pedido no encontrado" });

    res.json(data);
  } catch (err) {
    console.error(" Error al obtener detalle:", err);
    res.status(500).json({ error: "Error al obtener detalle del pedido" });
  }
}

export async function confirmarCompra(req, res) {
  try {
    const userId = req.user.id;

    const { data: carrito, error: errCarrito } = await supabaseAdmin
      .from("carritos")
      .select("id, estado")
      .eq("usuario_id", userId)
      .eq("estado", "abierto")
      .maybeSingle();

    if (errCarrito) {
      console.error("Error obteniendo carrito:", errCarrito);
      throw errCarrito;
    }

    if (!carrito) {
      return res.status(400).json({ message: "No hay carrito activo." });
    }
    const { data: items, error: errItems } = await supabaseAdmin
      .from("items_carrito")
      .select("producto_id, nombre_producto, cantidad, subtotal")
      .eq("carrito_id", carrito.id);

    if (errItems) {
      console.error("Error obteniendo items_carrito:", errItems);
      throw errItems;
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "El carrito está vacío." });
    }

    const { data: usuario, error: errUsuario } = await supabaseAdmin
      .from("usuarios")
      .select("nombre, apellido, provincia, direccion, celular")
      .eq("id", userId)
      .maybeSingle();

    if (errUsuario) {
      console.error("Error obteniendo usuario:", errUsuario);
      throw errUsuario;
    }

    if (!usuario) {
      return res.status(400).json({ message: "Usuario no encontrado." });
    }
    const subtotal = items.reduce((acc, i) => acc + Number(i.subtotal || 0), 0);

    let recargoEnvio = 0;
    let mensajeEnvio = "";

    if (
      usuario.provincia &&
      usuario.provincia.toLowerCase().includes("quito")
    ) {
      recargoEnvio = 3;
      mensajeEnvio = " Envío a Quito: $3";
    } else {
      recargoEnvio = 5;
      mensajeEnvio = " Envío fuera de Quito: $5";
    }

    const total = subtotal + recargoEnvio;

    const numero_orden = `ORD-${new Date().getFullYear()}-${Math.floor(
      Math.random() * 100000
    )}`;

    const { data: pedido, error: errPedido } = await supabaseAdmin
      .from("pedidos")
      .insert([
        {
          usuario_id: userId,
          numero_orden,
          estado: "pendiente",
          monto_subtotal: subtotal,
          monto_total: total,
          metodo_pago: "contraentrega",
          nombre_receptor: `${usuario.nombre} ${usuario.apellido}`,
          telefono: usuario.celular,
          provincia: usuario.provincia,
          direccion: usuario.direccion,
        },
      ])
      .select("id")
      .single();

    if (errPedido) {
      console.error("Error insertando pedido:", errPedido);
      throw errPedido;
    }
    const itemsPedido = items.map((i) => ({
      pedido_id: pedido.id,
      producto_id: i.producto_id,
      nombre_producto: i.nombre_producto,
      cantidad: i.cantidad,
      subtotal: i.subtotal,
    }));

    const { error: errItemsPedido } = await supabaseAdmin
      .from("items_pedido")
      .insert(itemsPedido);

    if (errItemsPedido) {
      console.error("Error insertando items_pedido:", errItemsPedido);
      throw errItemsPedido;
    }

    for (const item of items) {
      const { data: prod, error: errProd } = await supabaseAdmin
        .from("productos")
        .select("stock")
        .eq("id", item.producto_id)
        .single();

      if (errProd) {
        console.error("Error obteniendo producto para stock:", errProd);
        throw errProd;
      }

      const stockActual = Number(prod.stock || 0);
      const nuevoStock = Math.max(stockActual - Number(item.cantidad || 0), 0);

      const { error: errUpdateStock } = await supabaseAdmin
        .from("productos")
        .update({ stock: nuevoStock })
        .eq("id", item.producto_id);

      if (errUpdateStock) {
        console.error("Error actualizando stock:", errUpdateStock);
        throw errUpdateStock;
      }
    }
    const { error: errUpdateCarrito } = await supabaseAdmin
      .from("carritos")
      .update({ estado: "confirmado" })
      .eq("id", carrito.id);

    if (errUpdateCarrito) {
      console.error("Error actualizando carrito:", errUpdateCarrito);
      throw errUpdateCarrito;
    }
    const PHONE = process.env.WHATSAPP_PHONE || "593984965565";
    const CATALOG_LINK =
      process.env.WHATSAPP_CATALOG || `https://wa.me/c/${PHONE}`;

    let mensaje = `🧾 *Resumen de tu compra en Tienda VIT*%0A`;
    mensaje += `Cliente: ${usuario.nombre} ${usuario.apellido}%0A`;
    mensaje += `Provincia: ${
      usuario.provincia || "No especificada"
    }%0A${mensajeEnvio}%0A%0A`;

    items.forEach((i, index) => {
      mensaje += `${index + 1}. ${i.nombre_producto} x${i.cantidad} — $${
        i.subtotal
      }%0A`;
    });

    mensaje += `%0A💰 Total a pagar: $${total}%0A`;
    mensaje += `Método de pago: Contra entrega%0A%0A`;
    mensaje += `📍 Dirección: ${usuario.direccion || "No especificada"}%0A`;
    mensaje += `📲 Teléfono: ${usuario.celular || "No especificado"}%0A`;
    mensaje += `%0A🛍️ Catálogo: ${CATALOG_LINK}%0A`;
    mensaje += `%0A📎 *Confirma tu pedido respondiendo este mensaje.*`;

    const linkWhatsapp = `https://wa.me/${PHONE}?text=${mensaje}`;

    return res.json({
      message: "Pedido confirmado correctamente.",
      pedido_id: pedido.id,
      numero_orden,
      total,
      mensajeEnvio,
      whatsapp_url: linkWhatsapp,
    });
  } catch (err) {
    console.error("Error al confirmar compra (catch):", err);
    return res.status(500).json({
      error: "Error al confirmar compra.",
      details: err?.message || String(err),
    });
  }
}
export async function summaryWhatsapp(req, res) {
  try {
    const userId = req.user.id;
    const { data: pedido } = await supabaseAdmin
      .from("pedidos")
      .select("numero_orden, monto_total, metodo_pago")
      .eq("usuario_id", userId)
      .order("creado_en", { ascending: false })
      .limit(1)
      .single();

    if (!pedido) {
      return res.status(404).json({ message: "No hay pedidos recientes." });
    }

    const PHONE = process.env.WHATSAPP_PHONE || "593984965565";
    const CATALOG = process.env.WHATSAPP_CATALOG || `https://wa.me/c/${PHONE}`;

    let mensaje = ` *Resumen de tu pedido Tienda VIT*%0A`;
    mensaje += `Orden: ${pedido.numero_orden}%0A`;
    mensaje += `Total: $${pedido.monto_total}%0A`;
    mensaje += `Método: ${pedido.metodo_pago}%0A`;
    mensaje += `%0A📲 Catálogo: ${CATALOG}%0A`;

    const link = `https://wa.me/${PHONE}?text=${mensaje}`;

    res.json({
      message: "Resumen generado correctamente.",
      whatsapp_url: link,
    });
  } catch (err) {
    console.error(" Error al generar resumen WhatsApp:", err);
    res.status(500).json({ error: "Error al generar resumen WhatsApp" });
  }
}
async function generarMensajeAdminWhatsApp(pedido_id, nuevo_estado, razon) {
  const { data: pedido } = await supabaseAdmin
    .from("pedidos")
    .select(
      `
      id, numero_orden, monto_total, nombre_receptor, telefono, provincia, direccion,
      items_pedido(nombre_producto, cantidad, subtotal)
    `
    )
    .eq("id", pedido_id)
    .maybeSingle();

  if (!pedido) return null;

  const PHONE = process.env.WHATSAPP_PHONE || "593984965565";

  let mensaje = `📦 *Actualización de Pedido Tienda VIT*%0A`;
  mensaje += `───────────────────────────────%0A`;
  mensaje += `🧾 *Orden:* ${pedido.numero_orden}%0A`;
  mensaje += `👤 *Cliente:* ${pedido.nombre_receptor || "N/A"}%0A`;
  mensaje += `📞 *Teléfono:* ${pedido.telefono || "No registrado"}%0A`;
  mensaje += `📍 *Provincia:* ${pedido.provincia || "No indicada"}%0A`;
  mensaje += `🏠 *Dirección:* ${pedido.direccion || "No especificada"}%0A`;
  mensaje += `───────────────────────────────%0A`;
  mensaje += `🛍️ *Productos:*%0A`;

  if (pedido.items_pedido?.length) {
    pedido.items_pedido.forEach((item, index) => {
      mensaje += `${index + 1}. ${item.nombre_producto} x${item.cantidad} — $${
        item.subtotal
      }%0A`;
    });
  }

  mensaje += `───────────────────────────────%0A`;
  mensaje += `💰 *Total:* $${pedido.monto_total}%0A`;
  mensaje += `🚚 *Estado:* ${nuevo_estado}%0A`;
  mensaje += `📝 *Motivo:* ${razon || "Sin motivo indicado"}%0A`;
  mensaje += `%0A📲 *Responder para confirmar la entrega.*`;

  return `https://wa.me/${PHONE}?text=${mensaje}`;
}
