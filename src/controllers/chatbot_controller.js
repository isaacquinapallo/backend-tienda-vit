import fetch from "node-fetch";
import { supabaseAdmin } from "../config/supabaseClient.js";

function detectarSaludo(texto) {
  const saludos = ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches", "hey", "ola"];
  return saludos.some(s => texto.includes(s));
}

export async function chatbot(req, res) {
  try {
    let { pregunta } = req.body;

    if (!pregunta || pregunta.trim() === "") {
      return res
        .status(400)
        .json({ respuesta: "Escribe una pregunta 😊", productos: [] });
    }
    pregunta = normalizarTexto(pregunta);
 pregunta = expandirSinonimos(pregunta);
if (detectarSaludo(pregunta)) {
  return res.json({
    respuesta:
      "¡Hola! 😊 Soy VITBot, tu asistente de compras. ¿Qué producto buscas hoy? Celulares, audífonos, cargadores, fundas o cualquier accesorio. ¡Estoy para ayudarte! 💙",
    productos: []
  });
}
    const faq = detectarFAQ(pregunta);
    if (faq) {
      return res.json({ respuesta: faq, productos: [] });
    }

    let productos = [];
    if (esBusquedaProducto(pregunta)) {
      productos = await buscarProductos(pregunta);
    }
    const respuestaIA = await generarRespuestaIA(pregunta, productos);

    return res.json({
      respuesta: respuestaIA,
      productos,
    });
  } catch (err) {
    console.error("Error chatbot:", err);
    return res.status(500).json({
      respuesta:
        "Ocurrió un error, pero estoy aquí para ayudarte 😊 Escríbenos al WhatsApp: https://wa.me/593984965565",
      productos: [],
    });
  }
}

function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ") 
    .replace(/\s+/g, " ") 
    .trim();
}
const FAQS = [
  {
    intent: "ubicacion",
    keywords: [
      "ubicacion",
      "direccion",
      "donde",
      "local",
      "tienda",
      "maps",
      "mapa",
      "queda",
    ],
    answer:
      "📍 Estamos en el Centro Histórico de Quito. Aquí puedes ver la ubicación: https://maps.app.goo.gl/QFQF7zAWyJj72p1e7o",
  },
  {
    intent: "horario",
    keywords: [
      "horario",
      "atienden",
      "hora",
      "abren",
      "cierran",
      "abierto",
      "cerrado",
    ],
    answer:
      "🕒 Atendemos de Lunes a Domingo de 08:00 a 17:00. ¡Con gusto te ayudamos!",
  },
  {
    intent: "pago",
    keywords: [
      "pago",
      "pagos",
      "formas de pago",
      "credito",
      "debito",
      "transferencia",
      "efectivo",
    ],
    answer: "💳 Aceptamos pagos contra entrega en Quito y envíos nacionales.",
  },
  {
    intent: "envio",
    keywords: [
      "envio",
      "envios",
      "entrega",
      "llegar",
      "domicilio",
      "delivery",
      "cuanto cuesta el envio",
    ],
    answer:
      "🚚 Envíos: Quito $3 — Resto del país $5. Entrega rápida entre 24 y 48 horas.",
  },
  {
    intent: "contacto",
    keywords: [
      "contacto",
      "whatsapp",
      "numero",
      "telefono",
      "hablar con asesor",
      "asesor",
    ],
    answer: "📲 Puedes escribirnos al WhatsApp: https://wa.me/593984965565",
  },
  {
    intent: "vit_info",
    keywords: [
      "que es vit",
      "quienes son",
      "info",
      "informacion",
      "sobre vit",
      "empresa",
    ],
    answer:
      "✨ VIT es una tienda de tecnología en Ecuador. Tenemos celulares, accesorios, audífonos y más, con envíos a todo el país.",
  },
];

function detectarFAQ(texto) {
  for (const faq of FAQS) {
    if (faq.keywords.some((k) => texto.includes(k))) {
      return faq.answer;
    }
  }
  return null;
}

const PRODUCT_SYNONYMS = {
  celular: [
    "cel",
    "celu",
    "telefono",
    "movil",
    "smartphone",
    "iphone",
    "samsung",
    "xiaomi",
  ],
  audifono: [
    "audif",
    "audifono",
    "audifonos",
    "earbuds",
    "airpods",
    "bluetooth",
  ],
  cargador: [
    "carg",
    "carga",
    "charger",
    "adaptador",
    "cubo",
    "cable",
    "tipo c",
    "usb c",
  ],
  case: ["funda", "case", "protector", "carcasa"],
  reloj: ["reloj", "smartwatch", "watch"],
  accesorio: ["accesorio", "accesorios", "combo", "kit"],
};

function esBusquedaProducto(texto) {
  const t = texto.toLowerCase();
  return Object.values(PRODUCT_SYNONYMS)
    .flat()
    .some((k) => t.includes(k));
}

function expandirSinonimos(texto) {
  let t = texto;

  for (const [key, syns] of Object.entries(PRODUCT_SYNONYMS)) {
    if (syns.some((s) => t.includes(s))) {
      t += ` ${key}`;
    }
  }
  return t;
}

const STOPWORDS = ["de","la","el","los","las","un","una","para","por","con","y","o","que","tienen",
  "tiene", "precio","cuesta","vale","busco","quiero","necesito","hay",];

function extraerKeywords(texto) {
  return texto.split(" ").filter((w) => w.length > 2 && !STOPWORDS.includes(w));
}
async function buscarProductos(texto) {
  try {
    const keywords = extraerKeywords(texto);

    if (!keywords.length) return [];
    const orQuery = keywords
      .map((k) => `nombre.ilike.%${k}%,descripcion.ilike.%${k}%`)
      .join(",");

    const { data } = await supabaseAdmin
      .from("productos")
      .select("id, nombre, precio, stock, imagenes_producto(url)")
      .or(orQuery)
      .eq("publicado", true)
      .limit(8);

    return data || [];
  } catch (err) {
    console.error("Error buscando productos:", err);
    return [];
  }
}
async function generarRespuestaIA(pregunta, productos) {
  const contexto = `
Eres el asistente virtual de *Tienda VIT (Ecuador)*.
Responde siempre AMABLE, CLARO y con EMOJIS.

📌 Información importante:
- Horario: 08h00 - 17h00
- Envíos: Quito $3 — Ecuador $5
- Forma de pago: Contra entrega
- WhatsApp: https://wa.me/593984965565

Si hay productos encontrados, inclúyelos en la respuesta y ofrece ayuda adicional.

Productos encontrados:
${
  productos.length
    ? productos
        .map((p, i) => `${i + 1}. ${p.nombre}\n💰 Precio: $${p.precio}\n📦 Stock: ${p.stock}\n📝 Descripción: ${p.descripcion || "Sin descripción"}\n`)
        .join("\n")
    : "No hay productos detectados."
}


Pregunta del cliente: "${pregunta}"

Responde con tono humano, natural, bonito y fácil de entender.
Sugiere preguntas como:
- ¿Cuáles son los métodos de envío?
- ¿Qué audífonos recomendados tienen?
- ¿Tienen celulares baratos?
- ¿Dónde están ubicados?
`;

  try {
    const apiURL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GOOGLE_API_KEY}`;

    const response = await fetch(apiURL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: contexto }] }],
      }),
    });

    const data = await response.json();

    return (
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      ` Te puedo ayudar con estas opciones: Celulares disponibles, Audífonos y accesorios, Envíos y formas de pago 
      Escríbeme el número de la opción o cuéntame qué producto buscas 😊  
      📲 Si prefieres atención directa: WhatsApp https://wa.me/593984965565
`.trim()
    );
  } catch (e) {
    console.error("Error Google AI Studio:", e);
    return "Hubo un problema procesando tu solicitud :( Escríbenos al WhatsApp: https://wa.me/593984965565";
  }
}
