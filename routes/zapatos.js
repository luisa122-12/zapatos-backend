import { Router } from "express";
import { db } from "../db.js";
import { verificarToken, requerirAdmin } from "../middlewares/auth.js";

const router = Router();
const columnas = "id, nombre, marca, talla, precio, stock, imagen";

router.param("id", (req, res, next, valor) => {
    const id = Number(valor);
    if (!/^[1-9]\d*$/.test(valor) || id > 4294967295) return res.status(400).json({ errores: { id: "ID inválido." } });
    req.zapatoId = id;
    next();
});

function validar(body, parcial) {
    const errores = {};
    const valores = {};

    if (!body || typeof body !== "object" || Array.isArray(body)) return { errores: { cuerpo: "Envía un objeto JSON." }, valores };

    const reglas = {
        nombre: [v => typeof v === "string" && v.length > 0 && v.length <= 100, "Escribe un nombre de hasta 100 caracteres."],
        marca: [v => typeof v === "string" && v.length > 0 && v.length <= 80, "Escribe una marca de hasta 80 caracteres."],
        talla: [v => Number.isInteger(v) && v >= 15 && v <= 55, "Escribe una talla entera entre 15 y 55."],
        precio: [v => typeof v === "number" && v > 0 && /^\d{1,10}(\.\d{1,2})?$/.test(String(v)), "Escribe un precio positivo con máximo dos decimales."],
        stock: [v => Number.isInteger(v) && v >= 0 && v <= 4294967295, "Escribe una cantidad entera de 0 a 4294967295."],
        imagen: [v => v === null || (typeof v === "string" && v.length <= 500 && /^https?:\/\/\S+$/i.test(v)), "Usa una URL http o https válida de hasta 500 caracteres."]
    };

    for (const [campo, [valida, mensaje]] of Object.entries(reglas)) {
        if (parcial && !Object.hasOwn(body, campo)) continue;
        let valor = typeof body[campo] === "string" ? body[campo].trim() : body[campo];
        if (campo === "imagen") valor = valor === "" ? null : valor ?? null;
        if (valida(valor)) valores[campo] = valor;
        else errores[campo] = mensaje;
    }

    if (parcial && !Object.keys(valores).length && !Object.keys(errores).length) errores.cuerpo = "Envía al menos un campo editable.";
    return { errores, valores };
}

router.get("/", async (_req, res) => {
    const [filas] = await db.execute(`SELECT ${columnas} FROM zapatos ORDER BY id DESC`);
    res.json(filas);
});

router.get("/:id", async (req, res) => {
    const [[zapato]] = await db.execute(`SELECT ${columnas} FROM zapatos WHERE id = ?`, [req.zapatoId]);
    if (!zapato) return res.status(404).json({ error: "Zapato no encontrado." });
    res.json(zapato);
});

router.post("/", verificarToken, requerirAdmin, async (req, res) => {
    const { errores, valores } = validar(req.body, false);
    if (Object.keys(errores).length) return res.status(400).json({ errores });

    const { nombre, marca, talla, precio, stock, imagen } = valores;
    const [resultado] = await db.execute("INSERT INTO zapatos (nombre, marca, talla, precio, stock, imagen) VALUES (?, ?, ?, ?, ?, ?)", [nombre, marca, talla, precio, stock, imagen]);
    res.status(201).json({ id: resultado.insertId, ...valores });
});

async function actualizar(req, res) {
    const { errores, valores } = validar(req.body, req.method === "PATCH");
    if (Object.keys(errores).length) return res.status(400).json({ errores });

    const columnas = Object.keys(valores).map(campo => `${campo} = ?`).join(", ");
    const [resultado] = await db.execute(`UPDATE zapatos SET ${columnas} WHERE id = ?`, [...Object.values(valores), req.zapatoId]);

    if (!resultado.affectedRows) return res.status(404).json({ error: "Zapato no encontrado." });
    res.json({ id: req.zapatoId, mensaje: "Zapato actualizado." });
}

router.put("/:id", verificarToken, requerirAdmin, actualizar);
router.patch("/:id", verificarToken, requerirAdmin, actualizar);
router.delete("/:id", verificarToken, requerirAdmin, async (req, res) => {
    const [resultado] = await db.execute("DELETE FROM zapatos WHERE id = ?", [req.zapatoId]);
    if (!resultado.affectedRows) return res.status(404).json({ error: "Zapato no encontrado." });
    res.status(204).end();
});

export default router;
