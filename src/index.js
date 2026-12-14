import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const PORT = Number(process.env.PORT || 3000);
const API_BASE = (process.env.ARASAAC_API_BASE || "https://api.arasaac.org/api").replace(/\/$/, "");
const IMAGE_BASE = "https://static.arasaac.org/pictograms";

function imageUrl(id) {
  const value = String(id);
  return `${IMAGE_BASE}/${value}/${value}_500.png`;
}

async function apiGet(path) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json", "User-Agent": "ARASAAC-MCP/1.0" },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`ARASAAC API error: HTTP ${response.status}`);
  return response.json();
}

function makeServer() {
  const server = new McpServer({ name: "ARASAAC MCP", version: "1.0.0" });

  server.tool("buscar_pictogramas",
    "Busca pictogramas de ARASAAC por palabra o expresión. Idiomas: es, ca, en, fr, etc.",
    {
      termino: z.string().min(1).max(100),
      idioma: z.string().default("es"),
      limite: z.number().int().min(1).max(30).default(10)
    },
    async ({ termino, idioma, limite }) => {
      const locale = idioma.toLowerCase().replace(/[^a-z-]/g, "");
      const data = await apiGet(`/pictograms/${locale}/search/${encodeURIComponent(termino.trim())}`);
      const resultados = (Array.isArray(data) ? data : []).slice(0, limite).map(p => {
        const id = p._id ?? p.id;
        return { id, etiquetas: p.keywords ?? p.tags ?? [], imagen: imageUrl(id), ficha: `https://arasaac.org/pictograms/${id}` };
      });
      return { content: [{ type: "text", text: JSON.stringify({
        consulta: termino, idioma: locale, resultados,
        atribucion: "Pictogramas de ARASAAC (https://arasaac.org/). Respeta las condiciones de licencia y atribución vigentes."
      }, null, 2) }] };
    }
  );

  server.tool("obtener_pictograma",
    "Obtiene los metadatos y enlaces de un pictograma ARASAAC por su identificador.",
    { id: z.union([z.string(), z.number()]), idioma: z.string().default("es") },
    async ({ id, idioma }) => {
      const pid = String(id).trim();
      if (!/^\d+$/.test(pid)) throw new Error("El identificador debe ser numérico.");
      const locale = idioma.toLowerCase().replace(/[^a-z-]/g, "");
      const data = await apiGet(`/pictograms/${locale}/${pid}`);
      return { content: [{ type: "text", text: JSON.stringify({
        pictograma: data, imagen: imageUrl(pid),
        ficha: `https://arasaac.org/pictograms/${pid}`,
        atribucion: "ARASAAC — https://arasaac.org/"
      }, null, 2) }] };
    }
  );

  server.tool("crear_secuencia_visual",
    "Busca un pictograma para cada paso y devuelve una secuencia visual ordenada. Revisa manualmente que cada imagen sea adecuada.",
    { pasos: z.array(z.string().min(1).max(100)).min(2).max(15), idioma: z.string().default("es") },
    async ({ pasos, idioma }) => {
      const locale = idioma.toLowerCase().replace(/[^a-z-]/g, "");
      const secuencia = [];
      for (const paso of pasos) {
        try {
          const data = await apiGet(`/pictograms/${locale}/search/${encodeURIComponent(paso.trim())}`);
          const p = Array.isArray(data) ? data[0] : null;
          const id = p?._id ?? p?.id;
          secuencia.push({ paso, id: id ?? null, imagen: id ? imageUrl(id) : null,
            ficha: id ? `https://arasaac.org/pictograms/${id}` : null,
            etiquetas: p?.keywords ?? p?.tags ?? [] });
        } catch (error) {
          secuencia.push({ paso, error: String(error.message || error) });
        }
      }
      return { content: [{ type: "text", text: JSON.stringify({
        idioma: locale, secuencia,
        nota: "La selección automática es orientativa. Valida la comprensión y adecuación con la persona usuaria."
      }, null, 2) }] };
    }
  );
  return server;
}

const app = express();
app.use(express.json({ limit: "1mb" }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "ARASAAC MCP", version: "1.0.0" }));
app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  const server = makeServer();
  res.on("close", () => { transport.close(); server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
  }
});
app.get("/mcp", (_req, res) => res.status(405).send("Use POST for MCP."));
app.delete("/mcp", (_req, res) => res.status(405).send("Stateless MCP endpoint."));
app.listen(PORT, "0.0.0.0", () => console.log(`ARASAAC MCP listening on ${PORT}`));
