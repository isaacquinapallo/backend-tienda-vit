import { supabaseAdmin } from "../config/supabaseClient.js";
import multer from "multer";
import fs from "fs";

const upload = multer({ dest: "uploads/" });

export const uploadMiddleware = upload.any();
export async function uploadImage(req, res) {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No se enviaron archivos." });
    }

    const bucket = req.query.bucket;
    if (!bucket) {
      return res
        .status(400)
        .json({ error: "Falta el bucket (?bucket=productos o avatars)" });
    }

    const urls = [];
    for (let file of req.files) {
      const fileName = `${Date.now()}_${file.originalname}`;
      const fileBuffer = fs.readFileSync(file.path);
      const { error } = await supabaseAdmin.storage
        .from(bucket)
        .upload(fileName, fileBuffer, {
          contentType: file.mimetype,
          upsert: false,
        });

      fs.unlinkSync(file.path);

      if (error) {
        console.error("Supabase upload error:", error);
        return res.status(500).json({ error: "Supabase rechazó el archivo" });
      }
      const { data: publicData } = supabaseAdmin.storage
        .from(bucket)
        .getPublicUrl(fileName);

      urls.push(publicData.publicUrl);
    }

    return res.json({
      message: "Imágenes subidas correctamente.",
      urls,
    });
  } catch (err) {
    console.error("Error al subir imágenes:", err);
    return res.status(500).json({ error: "Error al subir imágenes" });
  }
}
export const agregarImagenesAProducto = async (req, res) => {
  const { producto_id, urls } = req.body;

  if (!producto_id || !urls || urls.length === 0) {
    return res.status(400).json({ error: "Datos incompletos" });
  }

  const registros = urls.map((url) => ({
    producto_id,
    url,
  }));

  const { error } = await supabaseAdmin
    .from("imagenes_producto")
    .insert(registros);

  if (error) {
    console.error("Error insert imagenes_producto:", error);
    return res
      .status(500)
      .json({ error: "No se pudieron registrar las imágenes" });
  }

  return res.json({ message: "Imágenes asociadas correctamente" });
};

export const guardarAvatarUsuario = async (req, res) => {
  const { usuario_id, url } = req.body;

  if (!usuario_id || !url) {
    return res.status(400).json({ error: "Datos incompletos" });
  }

  const { error } = await supabaseAdmin
    .from("usuarios")
    .update({ avatar: url, updated_at: new Date() })
    .eq("id", usuario_id);

  if (error) {
    console.error("Error guardando avatar:", error);
    return res.status(500).json({ error: "Error guardando avatar" });
  }

  return res.json({ message: "Avatar actualizado correctamente", url });
};
