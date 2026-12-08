# Inventario en conversación

Chatbot académico que convierte solicitudes en español en operaciones sobre SQLite. [Probar la aplicación](https://gabrielacohailaalvaradoe.github.io/inventario-chat-sqlite/) · [Ver despliegues](https://github.com/GabrielaCohailaAlvaradoE/inventario-chat-sqlite/actions)

## Demostración

| Escribe | Operación |
| --- | --- |
| Lista productos | Consulta el inventario |
| ¿Cuántos quedan de Lápiz? | Consulta un producto |
| Productos con menos de 5 unidades | Filtra existencias |
| Agrega 8 unidades de Borrador | Crea el producto o suma existencias |
| Actualiza Borrador a 3 | Cambia la cantidad |
| Elimina Borrador | Elimina tras confirmación |

La interfaz identifica un conjunto acotado de intenciones con expresiones regulares. La capa de datos ejecuta sentencias SQLite predefinidas con parámetros. SQLite funciona en WebAssembly mediante sql.js y se inicializa con tres productos ficticios. Los cambios se exportan al almacenamiento local y se recuperan al recargar. Cada navegador conserva su propia copia.

## Desarrollo

Con Node.js 22 o posterior:

```sh
npm ci
npm test
npm run build
python -m http.server 8000 -d dist
```

Abre http://localhost:8000/. Usa un servidor HTTP para servir el archivo WebAssembly.

## Despliegue automático

En **Settings → Pages**, selecciona **GitHub Actions** como fuente. El workflow `.github/workflows/deploy.yml` instala dependencias, ejecuta las pruebas, construye `dist/` y publica el artefacto en GitHub Pages tras los pushes a `main`. Las solicitudes de cambio ejecutan las pruebas y la construcción. El proyecto utiliza GitHub Free y no requiere claves de un proveedor de IA.

