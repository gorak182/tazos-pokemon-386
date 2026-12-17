# Publicar Tazos Pokémon 386 en una Web Gratuita (Juego + Online en el mismo enlace)

`ServidorOnline/server.js` sirve **a la vez**:
- Tu juego WebGL (`WebBuild/`) con compresión Gzip lista para PC y móvil.
- El servidor **WebSocket Online** (`wss://`) con keep-alive automático y autodetección de URL (los jugadores no tienen que escribir ninguna dirección).

## Pasos (2 minutos, 100% gratis en Render.com)

1. **Compila el juego en Unity (1 clic):**
   - En el menú superior de Unity pulsa **`Tazos > Compilar WebGL para Web Gratis`**.
   - Esto crea la carpeta `WebBuild/` en la raíz del proyecto.
2. **Sube el proyecto a GitHub** (incluyendo las carpetas `WebBuild/`, `ServidorOnline/` y el archivo `render.yaml`).
   - *(No hace falta subir `Library/`, `Temp/` ni `Logs/`.)*
3. **Despliega gratis en Render.com:**
   - Entra en [render.com](https://render.com) → **New +** → **Blueprint** (o **Web Service**) y conecta tu repositorio de GitHub.
   - Render detectará automáticamente `render.yaml` (`plan: free`, `buildCommand: cd ServidorOnline && npm install`, `startCommand: cd ServidorOnline && node server.js`).
   - En ~1 minuto tendrás tu enlace gratuito `https://tazos-pokemon-386.onrender.com` funcionando con **WebGL + Multijugador Online** desde PC y móvil.
