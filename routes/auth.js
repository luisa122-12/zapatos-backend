import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { verificarToken } from "../middlewares/auth.js";

const router = Router();

function credenciales(body, registro = false) {
    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const errores = {};

    if (registro && (!nombre || nombre.length > 80)) errores.nombre = "Escribe un nombre de hasta 80 caracteres.";
    if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errores.email = "Escribe un correo válido.";
    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) errores.password = "Usa al menos 8 caracteres y máximo 72 bytes.";
    return { nombre, email, password, errores };
}

router.post("/register", async (req, res) => {
    const { nombre, email, password, errores } = credenciales(req.body, true);
    if (Object.keys(errores).length) return res.status(400).json({ errores });

    try {
        const hash = await bcrypt.hash(password, 12);
        const [resultado] = await db.execute("INSERT INTO usuarios (nombre, email, password_hash) VALUES (?, ?, ?)", [nombre, email, hash]);
        res.status(201).json({ id: resultado.insertId, nombre, email });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(400).json({ errores: { email: "Este correo ya está registrado." } });
        throw error;
    }
});

router.post("/login", async (req, res) => {
    const { email, password, errores } = credenciales(req.body);
    if (Object.keys(errores).length) return res.status(400).json({ errores });

    const [[usuario]] = await db.execute("SELECT id, password_hash FROM usuarios WHERE email = ?", [email]);
    if (!usuario || !await bcrypt.compare(password, usuario.password_hash)) return res.status(401).json({ error: "Correo o contraseña incorrectos." });

    const token = jwt.sign({ sub: String(usuario.id) }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" });
    res.json({ token });
});

router.get("/perfil", verificarToken, (req, res) => res.json(req.usuario));


