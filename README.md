# ARASAAC MCP para ChatGPT

Servidor MCP remoto para consultar la API pública de ARASAAC.

## Herramientas
- `buscar_pictogramas(termino, idioma, limite)`
- `obtener_pictograma(id, idioma)`
- `crear_secuencia_visual(pasos, idioma)`

Idiomas: códigos como `es`, `ca`, `en`, `fr`.

## Despliegue
Este repositorio incluye un `Dockerfile` y `render.yaml` para desplegarlo en Render:
1. En Render, selecciona **New → Blueprint**.
2. Conecta este repositorio.
3. Render detectará `render.yaml` y desplegará el servicio.
4. Comprueba `https://TU-SERVICIO.onrender.com/health`.
5. La URL MCP será `https://TU-SERVICIO.onrender.com/mcp`.

## Conectar a ChatGPT
Si el plan y el espacio de trabajo permiten conectores MCP personalizados, añade un servidor MCP remoto usando la URL HTTPS terminada en `/mcp`. Este servicio no requiere credenciales propias; solo consulta recursos públicos.

## API y atribución
API: https://github.com/Arasaac/public-api
Portal: https://arasaac.org/
Los pictogramas son recursos de ARASAAC. Revisa y cumple las condiciones de licencia y atribución publicadas por ARASAAC, incluidas las restricciones de uso y redistribución.

## Nota
Las secuencias se generan por coincidencia automática del primer resultado. Revisa siempre la pertinencia semántica y pedagógica antes de utilizarlas.
