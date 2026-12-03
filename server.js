import express from "express";
import cors from "cors";
import { db } from "./db.js";
import auth from "./routes/auth.js";
import zapatos from "./routes/zapatos.js";

const app = express();
const puerto = Number(process.env.PORT || 3000);

app.use(cors({ origin: process.env.FRONTEND_URL || "http://127.0.0.1:5500" }));
app.use(express.json({ limit: "20kb" }));
app.use("/auth", auth);
app.use("/zapatos", zapatos);
app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));
app.use((error, _req, res, _next) => {
    if (error.status === 400) return res.status(400).json({ error: "El JSON enviado es inválido." });
    if (error.status === 413) return res.status(413).json({ error: "La petición supera el tamaño permitido." });
    console.error(error.code || error.name);
    res.status(500).json({ error: "Ocurrió un error en el servidor." });
});

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("Configura JWT_SECRET en .env.");
await db.query("SELECT 1");
app.listen(puerto, "127.0.0.1", () => console.log(`API Paso en http://127.0.0.1:${puerto}`));
