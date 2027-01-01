// Imágenes y pases: carrusel, galería, visor, historias, comparador y las dos rejillas de fotos.

import { CAROUSEL_LABELS, INDICATORS } from "../../core/carousel";
import { EFFECTS, LAYOUTS } from "../../core/carousel-effects";
import { LIGHTBOX_LABELS } from "../../core/lightbox-runtime";
import { localize } from "../../core/locale";
import { STORIES_LABELS } from "../../core/stories";
import { type VEl, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl, withAttrs } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { SIZE, length } from "./feedback";
import { IMAGE, SAMPLES, clamp, finite, number, vars } from "./pieces";
import { BLOCK, FLOW, LAYOUT, el, enumOf, example, link, listOf, rows, s, text } from "./shared";

/** Textos que `zui/dom` lee de `data-label-*`. Solo van los que el idioma de la página cambia. */
const said = <T extends object>(ns: string, base: T, lang: string | undefined, keys: (keyof T & string)[]) => {
  const own = localize(ns, base, lang);
  return Object.fromEntries(
    keys
      .filter((key) => own[key] !== base[key])
      .map((key) => [`data-label-${key.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)}`, String(own[key])]),
  );
};
const carouselTexts = (lang?: string) => {
  const own = said("carousel", CAROUSEL_LABELS, lang, ["previous", "next", "slide", "pause", "play", "goTo", "indicators"]);
  // El carrusel lee este en una sola palabra.
  const { "data-label-go-to": goto, ...rest } = own;
  return goto ? { ...rest, "data-label-goto": goto } : own;
};

const PHOTO: Record<string, JsonSchema> = {
  src: { ...IMAGE, description: "Dirección de la imagen." },
  alt: text("Qué se ve. Vacío si solo decora."),
};
const PHOTOS = listOf(
  { ...PHOTO, thumb: { ...IMAGE, description: "Miniatura. Sin ella, la misma imagen." }, caption: text("Pie de la imagen.") },
  ["src", "alt"],
  "Imágenes, en orden.",
);
const LABEL = { ...text("Nombre accesible."), default: "" };
const LAYOUT_PROP = enumOf([...LAYOUTS], "strip", "Cómo se reparten: tira, varias a la vez, una grande, a sangre o mazo.");
const img = (src: unknown, alt: unknown, cls?: string) =>
  h("img", { class: cls, src: safeUrl(src, "image"), alt: s(alt) ?? "", loading: "lazy", decoding: "async" });

const viewer = (id: string, items: Record<string, JsonValue>[], lang: string | undefined, more: Record<string, string | undefined> = {}) =>
  h(
    "dialog",
    {
      id,
      class: "z-lightbox",
      "data-z-lightbox": "",
      ...more,
      ...said("lightbox", LIGHTBOX_LABELS, lang, ["close", "previous", "next", "zoomIn", "zoomOut", "image"]),
      "aria-label": localize("lightbox", LIGHTBOX_LABELS, lang).dialog,
    },
    ...items.map((item) =>
      h(
        "figure",
        { class: "z-lightbox__item" },
        img(item.src, item.alt),
        s(item.caption) ? h("figcaption", { class: "z-lightbox__caption" }, s(item.caption)) : null,
      ),
    ),
  );

export const MEDIA_BLOCKS: BlockSpec[] = [
  {
    type: "Carousel",
    package: "zui",
    icon: "rectangle-stack",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // El componente pinta cada pieza con una función de la aplicación; aquí cada hijo es una diapositiva.
    markup: true,
    children: LAYOUT,
    required: ["ariaLabel"],
    props: {
      ariaLabel: LABEL,
      effect: true,
      layout: LAYOUT_PROP,
      loop: true,
      autoplay: {
        type: "integer",
        minimum: 1000,
        "x-control": "number",
        description: "Milisegundos entre diapositivas. Sin él no pasa solo.",
      },
      indicators: enumOf(
        INDICATORS.filter((v) => v !== "thumbnails"),
        "counter",
        "Cómo se ve por dónde va: contador, puntos, barra o nada.",
      ),
      slidesPerPage: { type: "integer", minimum: 1, maximum: 12, "x-control": "number" },
      orientation: true,
      slideWidth: SIZE("Ancho de cada diapositiva."),
      gap: SIZE("Separación."),
      height: SIZE("Alto, en vertical."),
      autoHeight: true,
      kenBurns: true,
      defaultIndex: { type: "integer", minimum: 0, "x-control": "number" },
    },
    a11y: [{ rule: "name", props: ["ariaLabel"], message: "un carrusel necesita nombre accesible" }],
    render: ({ props, children, lang }) => {
      const layout = oneOf(props.layout, [...LAYOUTS], "strip");
      const per = Math.round(clamp(props.slidesPerPage, 1, 12, 1));
      const autoplay = finite(props.autoplay);
      const start = Math.round(clamp(props.defaultIndex, 0, 999, 0));
      const size = { width: length(props.slideWidth), gap: length(props.gap), height: length(props.height) };
      return h(
        "div",
        {
          class: "z-carousel",
          "data-z-carousel": "",
          "data-effect": oneOf(props.effect, [...EFFECTS], "lens"),
          "data-layout": layout === "strip" ? undefined : layout,
          "data-loop": props.loop === false ? undefined : "",
          "data-autoplay": autoplay ? String(Math.max(1000, autoplay)) : undefined,
          "data-indicators":
            props.indicators === undefined || props.indicators === "counter"
              ? undefined
              : oneOf(props.indicators, [...INDICATORS], "counter"),
          "data-per-page": per > 1 ? String(per) : undefined,
          "data-orientation": props.orientation === "vertical" ? "vertical" : undefined,
          "data-auto-height": props.autoHeight === true ? "" : undefined,
          "data-kenburns": props.kenBurns === true ? "" : undefined,
          "data-start": start ? String(start) : undefined,
          ...carouselTexts(lang),
          "aria-label": s(props.ariaLabel),
          s: vars({ "--z-carousel-slide-width": size.width, "--z-carousel-gap": size.gap, "--z-carousel-height": size.height }),
        },
        ...children,
      );
    },
    presets: [
      example(
        "tarjetas",
        "Tarjetas",
        el(
          "Carousel",
          { ariaLabel: "Featured projects", effect: "none", slidesPerPage: 2 },
          ["Atlas", "Beacon", "Cinder"].map((name) => el("Card", {}, [el("Paragraph", {}, name)])),
        ),
      ),
    ],
  },
  {
    type: "Gallery",
    package: "zui",
    icon: "photo",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["items", "ariaLabel"],
    props: {
      items: PHOTOS,
      ariaLabel: LABEL,
      thumbnails: true,
      lightbox: true,
      effect: enumOf([...EFFECTS], "fade", "Cómo cambia de una a otra."),
      height: SIZE("Alto de la imagen."),
    },
    a11y: [{ rule: "name", props: ["ariaLabel"], message: "una galería necesita nombre accesible" }],
    render: ({ props, id, lang }) => {
      const items = rows(props.items);
      const thumbnails = oneOf(props.thumbnails, ["bottom", "side", "none"], "bottom");
      const effect = oneOf(props.effect, [...EFFECTS], "fade");
      const height = length(props.height);
      return h(
        "div",
        { class: "z-gallery", "data-z-gallery": "", "data-thumbnails": thumbnails },
        h(
          "div",
          {
            class: "z-carousel",
            "data-z-carousel": "",
            "data-effect": effect,
            "data-layout": effect === "fade" ? "fullscreen" : undefined,
            "data-loop": "",
            "data-indicators": thumbnails === "none" ? "dots" : "thumbnails",
            ...carouselTexts(lang),
            "aria-label": s(props.ariaLabel),
            s: vars({ "--z-carousel-height": height }),
          },
          ...items.map((item) =>
            h(
              "div",
              { class: "z-carousel__slide" },
              img(item.src, item.alt, "z-carousel__media"),
              s(item.caption) ? h("div", { class: "z-carousel__caption" }, s(item.caption)) : null,
            ),
          ),
          thumbnails === "none"
            ? null
            : h(
                "div",
                { class: "z-carousel__thumbs" },
                ...items.map((item) => h("button", { type: "button", class: "z-carousel__thumb" }, img(s(item.thumb) ?? item.src, ""))),
              ),
        ),
        props.lightbox === false ? null : viewer(`${id}-viewer`, items, lang),
      );
    },
    presets: [
      example(
        "tres-fotos",
        "Tres fotos",
        el("Gallery", {
          ariaLabel: "Trip photos",
          lightbox: true,
          items: [
            { src: SAMPLES.dawn, alt: "Dawn over the sea", caption: "Dawn" },
            { src: SAMPLES.lake, alt: "A lake at noon", caption: "Lake" },
            { src: SAMPLES.forest, alt: "A forest in spring", caption: "Forest" },
          ],
        }),
      ),
    ],
  },
  {
    type: "Lightbox",
    package: "zui",
    icon: "arrows-pointing-out",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["items"],
    slots: { trigger: { types: ["Button", "IconButton"], max: 1, required: true } },
    props: { items: PHOTOS, zoom: true },
    render: ({ props, slot, id, lang }) =>
      h(
        "div",
        {},
        ...slot("trigger").map((button) => withAttrs(button as VEl, { "data-z-open": `#${id}-viewer` })),
        viewer(`${id}-viewer`, rows(props.items), lang, {
          "data-no-zoom": props.zoom === false ? "" : undefined,
        }),
      ),
    presets: [
      example(
        "desde-un-boton",
        "Desde un botón",
        el(
          "Lightbox",
          {
            items: [
              { src: SAMPLES.dawn, alt: "Dawn over the sea", caption: "Dawn" },
              { src: SAMPLES.lake, alt: "A lake at noon", caption: "Lake" },
              { src: SAMPLES.forest, alt: "A forest in spring", caption: "Forest" },
            ],
          },
          undefined,
          { trigger: [el("Button", { variant: "secondary" }, "View photos")] },
        ),
      ),
    ],
  },
  {
    type: "Stories",
    package: "zui",
    icon: "play",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["groups", "ariaLabel"],
    props: {
      groups: listOf(
        {
          author: text("De quién son."),
          avatar: { ...IMAGE, description: "Su foto." },
          items: listOf(
            { ...PHOTO, caption: text("Pie."), duration: number("Milisegundos que se ve.", { minimum: 500 }) },
            ["src", "alt"],
            "Sus historias, en orden.",
          ),
        },
        ["author", "items"],
        "Personas con sus historias.",
      ),
      ariaLabel: LABEL,
      defaultGroup: { type: "integer", minimum: 0, "x-control": "number" },
      duration: { type: "integer", minimum: 500, "x-control": "number" },
    },
    a11y: [{ rule: "name", props: ["ariaLabel"], message: "unas historias necesitan nombre accesible" }],
    render: ({ props, lang }) => {
      const start = Math.round(clamp(props.defaultGroup, 0, 999, 0));
      return h(
        "div",
        {
          class: "z-stories",
          "data-z-stories": "",
          "data-duration": String(clamp(props.duration, 500, 600000, 5000)),
          "data-start": start ? String(start) : undefined,
          ...said("stories", STORIES_LABELS, lang, ["previous", "next", "pause", "previousGroup", "nextGroup", "position"]),
          "aria-label": s(props.ariaLabel),
        },
        ...rows(props.groups).map((group) =>
          h(
            "article",
            { class: "z-stories__group", "data-author": s(group.author), "data-avatar": safeUrl(group.avatar, "image") },
            ...rows(group.items).map((item) =>
              h(
                "figure",
                { class: "z-stories__item", "data-duration": finite(item.duration) ? String(item.duration) : undefined },
                h("img", { src: safeUrl(item.src, "image"), alt: s(item.alt) ?? "" }),
                s(item.caption) ? h("figcaption", { class: "z-stories__caption" }, s(item.caption)) : null,
              ),
            ),
          ),
        ),
      );
    },
  },
  {
    type: "CompareSlider",
    package: "zui",
    icon: "arrows-right-left",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    markup: true,
    slots: { before: { ...FLOW, max: 1, required: true }, after: { ...FLOW, max: 1, required: true } },
    props: {
      defaultValue: { type: "integer", minimum: 0, maximum: 100, "x-control": "number" },
      orientation: true,
      showLabels: true,
      beforeLabel: text("Rótulo de la primera capa.", "Before"),
      afterLabel: text("Rótulo de la segunda.", "After"),
      sliderLabel: text("Nombre accesible del divisor.", "Image comparison"),
    },
    render: ({ props, slot }) =>
      h(
        "div",
        {
          class: "z-compare",
          "data-value": String(clamp(props.defaultValue, 0, 100, 50)),
          "data-orientation": props.orientation === "vertical" ? "vertical" : undefined,
          "data-labels": props.showLabels === false ? "false" : undefined,
          "data-label-before": s(props.beforeLabel),
          "data-label-after": s(props.afterLabel),
          "data-label-slider": s(props.sliderLabel),
        },
        ...slot("before"),
        ...slot("after"),
      ),
  },
  {
    type: "ImageList",
    package: "zui",
    icon: "view-columns",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      items: listOf(
        {
          ...PHOTO,
          title: text("Título."),
          subtitle: text("Segunda línea."),
          cols: number("Columnas que ocupa, en la acolchada.", { type: "integer", minimum: 1 }),
          rows: number("Filas que ocupa, en la acolchada.", { type: "integer", minimum: 1 }),
          href: link(),
        },
        ["src", "alt"],
        "Imágenes, en orden.",
      ),
      variant: true,
      columns: { type: "integer", minimum: 1, maximum: 12, "x-control": "number" },
      rowHeight: { type: "integer", minimum: 40, "x-control": "number" },
      captionBelow: true,
      label: true,
    },
    render: ({ props }) => {
      const variant = oneOf(props.variant, ["standard", "quilted", "woven", "masonry"], "standard");
      return h(
        "ul",
        {
          "aria-label": s(props.label),
          class: "z-image-list",
          "data-variant": variant,
          "data-caption": props.captionBelow === true ? "below" : undefined,
          s: { "--z-image-cols": clamp(props.columns, 1, 12, 3), "--z-image-row": `${clamp(props.rowHeight, 40, 2000, 164)}px` },
        },
        ...rows(props.items).map((item) => {
          const photo = img(item.src, item.alt, "z-image-list__image");
          const href = safeUrl(item.href);
          return h(
            "li",
            {
              class: "z-image-list__item",
              s:
                variant === "quilted"
                  ? { "--z-image-span-c": clamp(item.cols, 1, 12, 1), "--z-image-span-r": clamp(item.rows, 1, 12, 1) }
                  : undefined,
            },
            href ? h("a", { class: "z-image-list__link", href }, photo) : photo,
            s(item.title)
              ? h(
                  "div",
                  { class: "z-image-list__bar" },
                  h(
                    "span",
                    { class: "z-image-list__text" },
                    h("span", { class: "z-image-list__title" }, s(item.title)),
                    s(item.subtitle) ? h("span", { class: "z-image-list__subtitle" }, s(item.subtitle)) : null,
                  ),
                )
              : null,
          );
        }),
      );
    },
    presets: [
      example(
        "tres",
        "Tres imágenes",
        el("ImageList", {
          label: "Landscapes",
          columns: 3,
          items: [
            { src: SAMPLES.dawn, alt: "Dawn over the sea", title: "Dawn" },
            { src: SAMPLES.lake, alt: "A lake at noon", title: "Lake" },
            { src: SAMPLES.forest, alt: "A forest in spring", title: "Forest" },
          ],
        }),
      ),
    ],
  },
  {
    type: "Masonry",
    package: "zui",
    icon: "view-columns",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: LAYOUT,
    props: {
      columns: { type: "integer", minimum: 1, maximum: 12, "x-control": "number" },
      minColumnWidth: { type: "integer", minimum: 80, "x-control": "number" },
      gap: true,
    },
    render: ({ props, children }) =>
      h(
        "div",
        {
          class: "z-masonry",
          "data-gap": oneOf(props.gap, ["sm", "md", "lg"], "md"),
          s: {
            "--z-masonry-cols": clamp(props.columns, 1, 12, 3),
            "--z-masonry-min": `${clamp(props.minColumnWidth, 80, 2000, 220)}px`,
          },
        },
        ...children,
      ),
  },
];
