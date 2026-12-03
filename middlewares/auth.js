import jwt from "jsonwebtoken";
import { db } from "../db.js";

export async function verificarToken(req, res, next) {
    const token = /^Bearer (\S+)$/i.exec(req.get("Authorization") || "")?.[1];
    let id;

    try {
        id = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }).sub;
    } catch {
        return res.status(401).json({ error: "Inicia sesión para continuar." });
    }

    const [filas] = await db.execute("SELECT id, nombre, rol FROM usuarios WHERE id = ?", [id]);
    if (!filas.length) return res.status(401).json({ error: "La cuenta ya no existe." });

    req.usuario = filas[0];
    next();
}

export function requerirAdmin(req, res, next) {
    if (req.usuario.rol !== "admin") return res.status(403).json({ error: "Esta acción requiere una cuenta administradora." });
    next();
}
