# Editar una página en `zuix.page`

Una página `zuix.page` es un archivo JSON con bloques de la suite. La persona la edita en pantalla con el editor de
este repositorio y tú editas el mismo archivo. No hay servidor MCP: trabajas con el archivo y con cuatro comandos,
`blocks`, `templates`, `selection` y `check`.

## Reglas

1. **Consulta el bloque antes de usarlo.** `blocks <Tipo>` da sus props, huecos, reglas de anidado y presets. No
   supongas una prop por el nombre: `Section` elige su etiqueta con `tag`, no con `as`.
2. **Lee el archivo justo antes de cada cambio.** La persona puede haberlo guardado mientras escribías.
3. **Conserva los `id`.** Cada nodo lleva uno único. Cambiarlos rompe la selección y el deshacer de quien edita.
4. **El texto es un nodo `#text`**, nunca una cadena suelta en `children`.
5. **`style` solo admite nombres de token** (`"padding": "space-4"`). Ni `className`, ni CSS, ni medidas.
6. **Mira `html` en `blocks <Tipo>`.** Con `preset` (`Toast`, `Tour`, `ConfirmDialog` y tres más) el bloque se pone con `preset`
   y el id de uno de sus presets, sin props ni hijos. Con `template` lleva sus props: para un gráfico, un reloj o un tablero,
   copia las props de uno de sus presets y cambia los datos. No escribas `data-z-props`: lo pone zuix.
   En `Tabs` y `Accordion` cada sección es un hijo (`TabPanel` con su nombre en `slots.label`, `AccordionItem` con su título en
   `slots.title`) y dentro van los bloques que quieras. `"open": true` marca la que empieza abierta.
   Lo que se abre (`Modal`, `Drawer`, `Popover`, `CommandPalette`…) lleva su botón en `slots.trigger` y el contenido dentro.
   `Stepper` lleva igual un `StepperStep` por paso. En un formulario, cada control va dentro de un `Field` con su etiqueta en
   `slots.label`; lo obligatorio y el error se escriben en el `Field`, y el botón que envía lleva `"type": "submit"`.
   Un layout (`Shell`, `Navbar`, `DocsLayout`…) lleva el contenido en `children` y cada zona en su hueco de `slots`. En un
   `Shell` con barra lateral pon también un `ShellToggle` en la barra de título: sin él no se abre en el móvil.
7. **No conviertas un `.tsx` en página** ni al revés si no te lo piden. El editor no toca componentes existentes.
8. **«Este bloque» es el elegido en el editor.** Si la persona dice «este» o «el seleccionado», ejecuta `selection` antes
   de preguntar cuál es.
9. **Una sección entera sale de `templates`.** Copia el nodo y dale `id` nuevos. Sus bloques son todos editables.
10. **Un bloque con `name` se llama así para la persona.** Si te pide «la cabecera de precios», búscalo por `name` antes que por
   su texto, y no lo cambies. Con `"hidden": true` está en el archivo pero no sale en la página: no lo borres por no verlo, y
   no lo muestres si no te lo piden.
11. **Termina con `check`.** Con un código de salida distinto de 0, la página no está lista.

## Patrones

### Los comandos

Desde la raíz de zuix. El primero construye el editor; los demás necesitan que ya esté construido.

```
node editor/build.mjs
node editor/dist/cli.mjs blocks                       # tipo y descripción de cada bloque
node editor/dist/cli.mjs blocks Card                  # el detalle de uno, en JSON
node editor/dist/cli.mjs templates                    # secciones ya montadas
node editor/dist/cli.mjs templates pricing            # el nodo de una, en JSON
node editor/dist/cli.mjs selection ../my-app/home.json  # el bloque que la persona tiene elegido
node editor/dist/cli.mjs check ../my-app/home.json --json
```

`selection` devuelve `{ sizeClass, path, node }`: el tamaño de pantalla que ve la persona, los `id` desde la raíz hasta el
bloque y el bloque. `node` es `null` si no hay nada elegido, y el comando sale con 1 si no hay un editor abierto sobre esa
página.

`check` sale con 0 si la página vale, con 1 si tiene errores y con 2 si el comando está mal escrito. Con `--json`
devuelve `{ ok, error?, issues }`, y cada incidencia trae `code`, `severity`, `message` y `pointer`, la ruta exacta
dentro del JSON.

Para que la persona vea la página: `pnpm edit:page ../my-app/home.json`. El comando se queda en marcha hasta `Ctrl C` e
imprime la dirección; solo se abre desde el mismo equipo.

### La marca

La persona puede tener abierto también el archivo de marca (`pnpm edit:page home.json --brand acme.brand.json`). Edita ese JSON
directamente: el cambio aparece en su pantalla al guardar, y si coincidís se le pregunta qué versión conservar. Al acabar, genera
la hoja con `zuix-brand acme.brand.json --out <carpeta> --json`: si algo falla no escribe nada y dice dónde está. Ver
[Marca propia](../users/19-marca-propia.md).

### Una página completa

```json
{
  "format": "zuix.page",
  "schemaVersion": 1,
  "lang": "en",
  "body": [
    {
      "id": "main",
      "type": "Section",
      "props": { "tag": "main" },
      "style": { "padding": "space-8" },
      "children": [
        { "id": "title", "type": "Heading", "props": { "level": 1 }, "children": [{ "id": "title-t", "type": "#text", "text": "Billing" }] },
        {
          "id": "plan",
          "type": "Card",
          "children": [
            {
              "id": "plan-h",
              "type": "CardHeader",
              "slots": { "title": [{ "id": "plan-t", "type": "#text", "text": "Team plan" }] }
            },
            {
              "id": "actions",
              "type": "ButtonGroup",
              "props": { "label": "Plan" },
              "children": [
                { "id": "change", "type": "Button", "children": [{ "id": "change-t", "type": "#text", "text": "Change plan" }] },
                { "id": "cancel", "type": "Button", "children": [{ "id": "cancel-t", "type": "#text", "text": "Cancel" }] }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

El título de `CardHeader` es un hueco: va en `slots`, no en `props`.

### Cuando la persona edita a la vez

- Tu cambio aparece en su pantalla al guardar el archivo.
- Si los dos cambiáis a la vez, el editor le pregunta qué versión conservar. No repitas tu cambio encima: vuelve a leer.
- Si dejas el JSON roto, el editor sigue mostrando la última versión válida hasta que lo arregles.

### Llevar la página al código

`toHTML`, `renderToDOM` y `toReact` pintan el mismo archivo en la aplicación. Ver
[Conectar un editor](../users/12-conectar-un-editor.md#las-salidas).

## Verificación

| Comando | Objetivo |
|---|---|
| `node editor/dist/cli.mjs check <página.json>` | Código de salida 0 |
| `pnpm test:unit page-editor` y `pnpm test:html "editor de páginas"` | Si cambias `editor/`. Sin fallos |
