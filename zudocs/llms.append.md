## Contratos legibles por máquina

Cada uno va dentro de su paquete de npm (`@zuccadev-labs/zuix-<paquete>`) o en el repositorio, en la misma ruta.

- tokens/dist/tokens.json: tokens por marca y tema
- tokens/schema/brand.schema.json: forma de un archivo de marca
- zicon/manifest.json: iconos, palabras clave y sustitución de emojis
- zui/manifest.json y zout/manifest.json: props, variantes, tokens y ejemplos de cada componente
- zui/html.json y zout/html.json: marcado de cada componente para usarlo sin React
- zui/editor/catalog.json: bloques para páginas `zuix.page`, con props como JSON Schema, huecos y anidado
- zui/editor/document.schema.json: forma de una página `zuix.page`

## Todo en un archivo

- [llms-full.txt](https://zuccadev-labs.github.io/zuix/llms-full.txt): la documentación completa, con cada componente
