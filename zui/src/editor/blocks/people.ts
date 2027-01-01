// Personas: su ficha corta, su tarjeta, la cabecera de su perfil, el menú de su cuenta y las filas de sus ajustes.

import { localize } from "../../core/locale";
import { ACCOUNT_MENU_LABELS, BIO_MAX, HANDLE_PATTERN, PROFILE_LABELS, SETTING_ROW_LABELS, bioCounter } from "../../core/profile";
import { PRESENCE_ICON, PRESENCE_LABELS, presenceOf, presenceText } from "../../core/user-presence";
import { type VEl, type VNode, fill, h } from "../../core/vnode";
import type { BlockSpec, RenderContext } from "../render";
import { oneOf, safeUrl, withAttrs } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { AVATAR_SIZES, IMAGE, PRESENCE, type Props, avatar, clamp, persona, shape } from "./pieces";
import {
  BLOCK,
  CONTROL,
  INLINE,
  MENU_ITEMS,
  PHRASING,
  PHRASING_STATIC,
  cardTone,
  el,
  enumOf,
  example,
  icon,
  link,
  listOf,
  menuEntries,
  popover,
  record,
  rows,
  s,
  text,
  withEntryIds,
  zicon,
} from "./shared";

const STATUS: JsonSchema = { type: "string", enum: PRESENCE, "x-control": "select", description: "Si está disponible." };
const PERSON_FIELDS = {
  name: text("Nombre."),
  handle: text("Usuario, sin la arroba."),
  avatar: { ...IMAGE, description: "Foto. Sin ella, las iniciales." },
  cover: { ...IMAGE, description: "Imagen de portada." },
  role: text("A qué se dedica."),
  bio: text("Una o dos frases sobre la persona."),
  presence: STATUS,
};
const STATS = listOf({ label: text("Qué cuenta."), value: text("La cifra, ya escrita.") }, ["label", "value"], "Cifras de la persona.");
const at = (handle: unknown) => `@${(s(handle) ?? "").replace(/^@/, "")}`;
const href = (v: unknown) => safeUrl(v);

/** El punto de disponibilidad con su texto, a la vista o solo para lectores de pantalla. */
const presence = (v: unknown, o: { own?: string; size?: string; shown?: boolean; lang?: string } = {}) => {
  const status = presenceOf(v as string);
  const size = o.size ?? "md";
  const glyph = PRESENCE_ICON[status];
  return h(
    "span",
    { class: o.own ? `z-presence-badge ${o.own}` : "z-presence-badge", "data-status": status, "data-size": size },
    h(
      "span",
      { class: "z-presence", "data-status": status, "data-size": size, "aria-hidden": "true" },
      glyph ? zicon(glyph, size === "lg" ? 10 : 8) : null,
    ),
    h(
      "span",
      { class: o.shown ? "z-presence-badge__label" : "z-sr-only" },
      presenceText(status, { labels: localize("presence", PRESENCE_LABELS, o.lang) }),
    ),
  );
};
const face = (user: Props, size: JsonValue) =>
  avatar({ size, name: s(user.name) ?? "", ...(s(user.avatar) ? { src: s(user.avatar) as string } : {}), alt: "" });

const portrait = ({ props, slot, has }: RenderContext, user: Props, variant: string, title: VEl) => {
  const photo = safeUrl(user.cover, "image") ?? safeUrl(user.avatar, "image");
  const neon = variant === "neon";
  const line = neon ? s(user.bio) : s(user.role);
  return h(
    "article",
    { class: "z-user-card", "data-variant": variant, "data-tone": cardTone(props.tone), "aria-label": s(user.name) },
    h(
      "div",
      { class: "z-user-card__photo", "aria-hidden": "true" },
      photo ? h("img", { src: photo, alt: "" }) : face({ name: user.name ?? "" }, "xl"),
    ),
    has("status") || (neon && s(user.role))
      ? h(
          "div",
          { class: "z-user-card__status" },
          ...(neon && s(user.role) ? [h("span", { class: "z-user-card__role" }, zicon("check-badge", 14), s(user.role))] : slot("status")),
        )
      : null,
    h(
      "div",
      { class: "z-user-card__overlay" },
      h("div", { class: "z-user-card__names" }, title, line ? h("span", { class: "z-user-card__tagline" }, line) : null),
      has("action") ? h("span", { class: "z-user-card__action" }, ...slot("action")) : null,
    ),
  );
};

const radios = (id: string, label: string, current: string | undefined, items: { value: string; label: string }[]) =>
  h(
    "div",
    { class: "z-menu__group", role: "group", "aria-labelledby": id },
    h("div", { class: "z-menu__label", id }, label),
    ...items.map((item) =>
      h(
        "button",
        {
          type: "button",
          role: "menuitemradio",
          "aria-checked": String(item.value === current),
          class: "z-menu__item",
          tabindex: "-1",
          value: item.value,
        },
        h("span", { class: "z-menu__icon z-menu__check", "data-kind": "radio", "aria-hidden": "true" }),
        h("span", { class: "z-menu__text" }, item.label),
      ),
    ),
  );
const line = () => h("div", { class: "z-menu__separator", role: "separator" });

const EDITOR_TEXT = {
  title: "Profile",
  name: "Name",
  handle: "Username",
  handleHint: "Your profile lives at /@username.",
  email: "Email",
  website: "Website",
  location: "Location",
  bio: "Bio",
  bioHint: "A line or two about you.",
  photo: "Photo",
  changePhoto: "Change photo",
  photoHint: "JPG or PNG, square works best.",
  save: "Save changes",
  cancel: "Cancel",
};
const EDITOR_SAYS: Record<keyof typeof EDITOR_TEXT, string> = {
  title: "Título del formulario.",
  name: "Campo del nombre.",
  handle: "Campo del usuario.",
  handleHint: "Ayuda del usuario.",
  email: "Campo del correo.",
  website: "Campo de la web.",
  location: "Campo de la ubicación.",
  bio: "Campo de la biografía.",
  bioHint: "Ayuda de la biografía.",
  photo: "Rótulo de la foto.",
  changePhoto: "Botón que cambia la foto.",
  photoHint: "Qué fotos valen.",
  save: "Botón que guarda.",
  cancel: "Botón que deshace.",
};
const INPUTS = [
  { key: "name", type: "text", fill: "name", required: true },
  { key: "handle", type: "text", fill: "username", required: true },
  { key: "email", type: "email", fill: "email" },
  { key: "website", type: "url", fill: "url" },
  { key: "location", type: "text", fill: "address-level2" },
] as const;

export const PEOPLE_BLOCKS: BlockSpec[] = [
  {
    type: "Persona",
    package: "zui",
    icon: "user-circle",
    categories: BLOCK,
    wasPreset: true,
    required: ["name"],
    slots: { secondary: PHRASING_STATIC, tertiary: PHRASING_STATIC, trailing: PHRASING },
    props: {
      name: text("Nombre."),
      avatar: { ...IMAGE, description: "Foto. Sin ella, las iniciales." },
      presence: STATUS,
      showPresence: true,
      size: enumOf([...AVATAR_SIZES], "md", "Tamaño."),
      orientation: true,
      href: link("Página de la persona."),
    },
    render: ({ props, slot, lang }) =>
      persona(props, { secondary: slot("secondary"), tertiary: slot("tertiary"), trailing: slot("trailing") }, lang),
    presets: [
      example(
        "con-presencia",
        "Con presencia",
        el("Persona", { name: "Ana López", presence: "online", showPresence: true }, undefined, { secondary: "Product designer" }),
      ),
    ],
  },
  {
    type: "PresenceBadge",
    package: "zui",
    icon: "check-circle",
    categories: INLINE,
    wasPreset: true,
    required: ["status"],
    props: { status: STATUS, showLabel: true, size: true },
    render: ({ props, lang }) =>
      presence(props.status, { size: oneOf(props.size, ["sm", "md", "lg"], "md"), shown: props.showLabel === true, lang }),
    presets: [example("disponible", "Disponible", el("PresenceBadge", { status: "online", showLabel: true }))],
  },
  {
    type: "UserCard",
    package: "zui",
    icon: "user",
    categories: BLOCK,
    wasPreset: true,
    required: ["user"],
    slots: { actions: PHRASING, status: PHRASING_STATIC, action: PHRASING },
    props: {
      user: shape(PERSON_FIELDS, ["name"], "La persona."),
      stats: STATS,
      variant: true,
      tone: { type: "string", enum: ["accent", "info", "success", "warning", "danger"], "x-control": "select", description: "Tono." },
      headingLevel: true,
      href: link("Página de la persona."),
    },
    render: (ctx) => {
      const { props, slot, has, lang } = ctx;
      const user = record(props.user);
      const variant = oneOf(props.variant, ["cover", "compact", "profile", "neon", "portrait"], "cover");
      const media = variant === "portrait" || variant === "neon";
      const to = href(props.href);
      const name = s(user.name) ?? "";
      const title = h(
        `h${oneOf(props.headingLevel, [2, 3, 4], 3)}`,
        { class: "z-user-card__name" },
        to ? h("a", { class: media ? "z-card__link" : undefined, href: to }, name) : name,
      );
      if (media) return portrait(ctx, user, variant, title);
      const profile = variant === "profile";
      const photo = safeUrl(user.avatar, "image");
      const cover = safeUrl(user.cover, "image");
      const stats = rows(props.stats);
      return h(
        "article",
        {
          class: profile ? "z-user-card" : "z-user-card z-liquid",
          "data-variant": variant,
          "data-tone": cardTone(props.tone),
          "aria-label": name,
        },
        variant === "cover"
          ? h(
              "div",
              { class: "z-user-card__cover", "aria-hidden": "true" },
              cover ? h("img", { class: "z-user-card__cover-image", src: cover, alt: "" }) : null,
            )
          : null,
        h(
          "div",
          { class: "z-user-card__identity" },
          profile && photo
            ? h("img", { class: "z-user-card__portrait", src: photo, alt: "" })
            : h(
                "span",
                { class: "z-user-card__avatar" },
                face(user, variant === "compact" ? "lg" : "xl"),
                s(user.presence) ? presence(user.presence, { own: "z-user-card__presence", size: "lg", lang }) : null,
              ),
          h(
            "div",
            { class: "z-user-card__names" },
            title,
            s(user.handle) ? h("span", { class: "z-user-card__handle" }, at(user.handle)) : null,
            profile && s(user.role) ? h("span", { class: "z-user-card__tagline" }, s(user.role)) : null,
          ),
          !profile && s(user.role) ? h("span", { class: "z-user-card__role" }, s(user.role)) : null,
          has("status") && !profile ? h("span", { class: "z-user-card__status" }, ...slot("status")) : null,
          has("action") ? h("span", { class: "z-user-card__action" }, ...slot("action")) : null,
        ),
        s(user.bio) ? h("p", { class: "z-user-card__bio" }, s(user.bio)) : null,
        stats.length
          ? h(
              "dl",
              {
                class: "z-stat-group z-user-card__stats",
                "data-variant": profile ? "tiles" : "plain",
                "data-align": profile ? "center" : "start",
              },
              ...stats.map((stat) =>
                h(
                  "div",
                  { class: "z-stat-group__item z-user-card__stat" },
                  h("dt", { class: "z-stat-group__label" }, s(stat.label)),
                  h("dd", { class: "z-stat-group__value" }, String(stat.value ?? "")),
                ),
              ),
            )
          : null,
        has("actions") ? h("div", { class: "z-user-card__actions" }, ...slot("actions")) : null,
      );
    },
    presets: [example("minima", "Mínima", el("UserCard", { variant: "compact", user: { name: "Ana López", role: "Design" } }))],
  },
  {
    type: "ProfileHeader",
    package: "zui",
    icon: "identification",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    required: ["user"],
    slots: {
      actions: PHRASING,
      badges: { types: ["Badge"] },
      tabs: { types: ["Tabs"], max: 1 },
      coverAction: PHRASING,
      avatarAction: PHRASING,
    },
    props: {
      user: shape({ ...PERSON_FIELDS, coverAlt: text("Qué se ve en la portada.") }, ["name"], "La persona."),
      stats: STATS,
      meta: listOf(
        { icon: icon("Icono del dato."), label: text("El dato: dónde vive, desde cuándo está."), href: link() },
        ["icon", "label"],
        "Datos sueltos, con su icono.",
      ),
      headingLevel: true,
    },
    render: ({ props, slot, has, lang }) => {
      const user = record(props.user);
      const cover = safeUrl(user.cover, "image");
      const meta = rows(props.meta);
      const stats = rows(props.stats);
      return h(
        "header",
        { class: "z-profile-header" },
        h(
          "div",
          { class: "z-profile-header__cover" },
          cover ? h("img", { class: "z-profile-header__cover-image", src: cover, alt: s(user.coverAlt) ?? "" }) : null,
          has("coverAction") ? h("div", { class: "z-profile-header__cover-action" }, ...slot("coverAction")) : null,
        ),
        h(
          "div",
          { class: "z-profile-header__main z-liquid" },
          h(
            "div",
            { class: "z-profile-header__top" },
            h(
              "span",
              { class: "z-profile-header__avatar" },
              face(user, "xl"),
              s(user.presence) ? presence(user.presence, { own: "z-profile-header__presence", size: "lg", lang }) : null,
              has("avatarAction") ? h("span", { class: "z-profile-header__avatar-action" }, ...slot("avatarAction")) : null,
            ),
            has("actions") ? h("div", { class: "z-profile-header__actions" }, ...slot("actions")) : null,
          ),
          h(
            "div",
            { class: "z-profile-header__identity" },
            h(
              "div",
              { class: "z-profile-header__title" },
              h(`h${oneOf(props.headingLevel, [1, 2, 3], 1)}`, { class: "z-profile-header__name" }, s(user.name)),
              has("badges") ? h("span", { class: "z-profile-header__badges" }, ...slot("badges")) : null,
            ),
            h(
              "p",
              { class: "z-profile-header__subtitle" },
              s(user.handle) ? h("span", { class: "z-profile-header__handle" }, at(user.handle)) : null,
              s(user.handle) && s(user.role) ? h("span", { "aria-hidden": "true" }, " · ") : null,
              s(user.role) ? h("span", { class: "z-profile-header__role" }, s(user.role)) : null,
            ),
            s(user.bio) ? h("p", { class: "z-profile-header__bio" }, s(user.bio)) : null,
          ),
          meta.length
            ? h(
                "ul",
                { class: "z-profile-header__meta" },
                ...meta.map((m) =>
                  h(
                    "li",
                    { class: "z-profile-header__meta-item" },
                    zicon(s(m.icon) ?? "link", 14),
                    href(m.href) ? h("a", { href: href(m.href) }, s(m.label)) : h("span", {}, s(m.label)),
                  ),
                ),
              )
            : null,
          stats.length
            ? h(
                "dl",
                { class: "z-profile-header__stats" },
                ...stats.map((stat) =>
                  h("div", { class: "z-profile-header__stat" }, h("dt", {}, s(stat.label)), h("dd", {}, String(stat.value ?? ""))),
                ),
              )
            : null,
          has("tabs") ? h("div", { class: "z-profile-header__tabs" }, ...slot("tabs")) : null,
        ),
      );
    },
    presets: [
      example(
        "sencillo",
        "Sencillo",
        el("ProfileHeader", { user: { name: "Ana López", handle: "ana", role: "Principal designer" }, headingLevel: 2 }, undefined, {
          actions: [el("Button", { variant: "primary", icon: "user-plus" }, "Follow")],
        }),
      ),
    ],
  },
  {
    type: "ProfileEditor",
    package: "zui",
    icon: "pencil-square",
    categories: BLOCK,
    wasPreset: true,
    // Lo que hay que guardar lo recoge la aplicación; la página valida y avisa con `zui/dom`.
    markup: true,
    children: { accepts: ["flow"] },
    props: {
      defaultValues: shape(
        {
          name: text("Nombre."),
          handle: text("Usuario."),
          email: text("Correo."),
          website: text("Web."),
          location: text("Ubicación."),
          bio: text("Biografía."),
          avatar: { ...IMAGE, description: "Foto." },
        },
        [],
        "Con lo que empieza el formulario.",
      ),
      bioMax: { type: "integer", minimum: 1, "x-control": "number" },
      text: shape(
        Object.fromEntries(Object.entries(EDITOR_SAYS).map(([key, says]) => [key, text(says)])),
        [],
        "Textos propios del formulario.",
      ),
    },
    render: ({ props, children, id, lang }) => {
      const t = { ...EDITOR_TEXT, ...(record(props.text) as Partial<typeof EDITOR_TEXT>) };
      const v = record(props.defaultValues);
      const max = clamp(props.bioMax, 1, 10000, BIO_MAX);
      const hint = (key: string) => `${id}-${key}-hint`;
      const field = (key: "name" | "handle" | "email" | "website" | "location" | "bio", control: VEl, help: VNode[] = []) =>
        h(
          "div",
          { class: "z-field z-profile-editor__field", "data-layout": "stacked", "data-field": key },
          h("label", { class: "z-field__label", for: `${id}-${key}` }, t[key]),
          h(
            "div",
            { class: "z-field__body" },
            control,
            help.length ? h("p", { class: "z-field__hint z-profile-editor__hint", id: hint(key) }, ...help) : null,
          ),
        );
      return h(
        "form",
        {
          class: "z-profile-editor",
          novalidate: true,
          "aria-labelledby": `${id}-title`,
          "data-bio-max": max === BIO_MAX ? undefined : String(max),
        },
        h("h2", { class: "z-profile-editor__title", id: `${id}-title` }, t.title),
        h(
          "div",
          { class: "z-profile-editor__photo" },
          face(v, "xl"),
          h(
            "div",
            { class: "z-profile-editor__photo-actions" },
            h("span", { class: "z-profile-editor__photo-label", id: `${id}-photo` }, t.photo),
            h(
              "div",
              { class: "z-profile-editor__photo-buttons" },
              h(
                "button",
                {
                  type: "button",
                  class: "z-btn z-btn--secondary",
                  "data-size": "sm",
                  "data-photo-pick": "",
                  "aria-describedby": `${id}-photo-hint`,
                },
                zicon("camera", 14),
                t.changePhoto,
              ),
            ),
            h("p", { class: "z-field__hint", id: `${id}-photo-hint` }, t.photoHint),
            h("input", {
              class: "z-profile-editor__file",
              type: "file",
              accept: "image/png, image/jpeg, image/webp",
              tabindex: "-1",
              "aria-hidden": "true",
              name: "avatar",
            }),
          ),
        ),
        h(
          "div",
          { class: "z-profile-editor__grid" },
          ...INPUTS.map(({ key, type, fill: auto, ...more }) =>
            field(
              key,
              h(
                "span",
                { class: "z-input", "data-size": "md" },
                key === "handle" ? h("span", { class: "z-input__icon z-profile-editor__at", "aria-hidden": "true" }, "@") : null,
                h("input", {
                  class: "z-input__control",
                  id: `${id}-${key}`,
                  type,
                  autocomplete: auto,
                  required: "required" in more,
                  pattern: key === "handle" ? HANDLE_PATTERN : undefined,
                  spellcheck: ["handle", "email", "website"].includes(key) ? "false" : undefined,
                  autocapitalize: ["handle", "email", "website"].includes(key) ? "off" : undefined,
                  "aria-describedby": key === "handle" ? hint(key) : undefined,
                  name: key,
                  value: s(v[key]) ?? "",
                }),
              ),
              key === "handle" ? [t.handleHint] : [],
            ),
          ),
        ),
        field(
          "bio",
          h(
            "textarea",
            {
              class: "z-textarea",
              "data-size": "md",
              "data-resize": "vertical",
              id: `${id}-bio`,
              rows: "3",
              "aria-describedby": hint("bio"),
              name: "bio",
            },
            s(v.bio) ?? "",
          ),
          [
            t.bioHint,
            h(
              "span",
              { class: "z-profile-editor__counter" },
              " ",
              bioCounter(s(v.bio) ?? "", max, localize("profile", PROFILE_LABELS, lang)),
            ),
          ],
        ),
        ...children,
        h(
          "div",
          { class: "z-profile-editor__actions" },
          h("span", { class: "z-profile-editor__status", role: "status" }),
          h("button", { type: "reset", class: "z-btn z-btn--ghost", "data-size": "md" }, t.cancel),
          h("button", { type: "submit", class: "z-btn z-btn--primary", "data-size": "md" }, t.save),
        ),
      );
    },
  },
  {
    type: "AccountMenu",
    package: "zui",
    icon: "user-circle",
    categories: CONTROL,
    wasPreset: true,
    required: ["user"],
    // Cambiar de cuenta, de tema o salir lo hace la aplicación: aquí se ve y se abre.
    markup: true,
    toProps: withEntryIds,
    props: {
      user: shape(
        {
          id: text("Identificador."),
          name: text("Nombre."),
          email: text("Correo."),
          avatar: { ...IMAGE, description: "Foto." },
          presence: STATUS,
        },
        ["name"],
        "Quien ha entrado.",
      ),
      accounts: listOf(
        { id: text("Identificador."), name: text("Nombre."), email: text("Correo.") },
        ["name"],
        "Cuentas entre las que se cambia. Con una sola no se enseñan.",
      ),
      currentAccount: text("Identificador de la cuenta en uso."),
      items: MENU_ITEMS,
      theme: {
        type: "string",
        enum: ["light", "dark", "system"],
        "x-control": "select",
        description: "Tema elegido. Sin él no se ofrece cambiarlo.",
      },
      variant: true,
      side: true,
      align: true,
      labels: shape(
        {
          trigger: text("Nombre del botón. `{name}`, el de la persona."),
          accounts: text("Sobre las cuentas."),
          theme: text("Sobre el tema."),
          light: text("Tema claro."),
          dark: text("Tema oscuro."),
          system: text("Tema del sistema."),
          signOut: text("Salir."),
        },
        [],
        "Textos propios del menú.",
      ),
    },
    render: ({ props, id, lang }) => {
      const l = { ...localize("accountMenu", ACCOUNT_MENU_LABELS, lang), ...(record(props.labels) as Partial<typeof ACCOUNT_MENU_LABELS>) };
      const user = record(props.user);
      const name = s(user.name) ?? "";
      const full = props.variant === "full";
      const accounts = rows(props.accounts);
      const entries = menuEntries(props.items);
      const label = fill(l.trigger, { name });
      const side = oneOf(props.side, ["top", "right", "bottom", "left"], "bottom");
      const align = oneOf(props.align, ["start", "center", "end"], "end");
      const menu = popover(
        `${id}-menu`,
        label,
        "md",
        h(
          "div",
          { class: "z-menu__label" },
          withAttrs(
            persona(
              { size: "sm", name, avatar: user.avatar ?? "", presence: user.presence ?? "" },
              { secondary: s(user.email) ? [s(user.email) as string] : [] },
              lang,
            ),
            { class: "z-persona z-account-menu__persona" },
          ),
        ),
        ...(accounts.length > 1
          ? [
              line(),
              radios(
                `${id}-switch`,
                l.accounts,
                s(props.currentAccount) ?? s(user.id) ?? s(accounts[0]?.id) ?? s(accounts[0]?.name),
                accounts.map((a) => ({
                  value: s(a.id) ?? s(a.name) ?? "",
                  label: s(a.email) ? `${s(a.name) ?? ""} · ${s(a.email)}` : (s(a.name) ?? ""),
                })),
              ),
            ]
          : []),
        ...(entries.length ? [line(), ...entries] : []),
        ...(s(props.theme)
          ? [
              line(),
              radios(
                `${id}-theme`,
                l.theme,
                s(props.theme),
                (["light", "dark", "system"] as const).map((value) => ({ value, label: l[value] })),
              ),
            ]
          : []),
        line(),
        h(
          "button",
          { type: "button", role: "menuitem", class: "z-menu__item", tabindex: "-1" },
          h("span", { class: "z-menu__icon" }, zicon("arrow-right-start-on-rectangle", 14)),
          h("span", { class: "z-menu__text" }, l.signOut),
        ),
      );
      const shown = h(
        "span",
        { class: "z-account-menu__text", "aria-hidden": "true" },
        h("span", { class: "z-account-menu__name" }, name),
        s(user.email) ? h("span", { class: "z-account-menu__email" }, s(user.email)) : null,
      );
      return h(
        "span",
        {},
        h(
          "button",
          {
            type: "button",
            class: "z-account-menu",
            "data-variant": full ? "full" : "avatar",
            "aria-haspopup": "menu",
            "aria-expanded": "false",
            "data-z-open": `#${id}-menu`,
            "data-z-placement": align === "center" ? side : `${side}-${align}`,
          },
          h("span", { class: "z-sr-only" }, label),
          avatar(
            {
              size: full ? "sm" : "md",
              name,
              alt: "",
              ...(s(user.avatar) ? { src: s(user.avatar) as string } : {}),
              ...(s(user.presence) ? { status: user.presence as string } : {}),
            },
            lang,
          ),
          full ? shown : null,
          full ? zicon("chevron-up-down", 14) : null,
        ),
        withAttrs(menu, { class: "z-liquid z-menu z-account-menu__menu" }),
      );
    },
    presets: [
      example(
        "con-tema",
        "Con tema",
        el("AccountMenu", {
          user: { name: "Ana López", email: "ana@example.com" },
          items: [
            { label: "Profile", icon: "user" },
            { label: "Settings", icon: "cog" },
          ],
          theme: "system",
        }),
      ),
    ],
  },
  {
    type: "SettingsSection",
    package: "zui",
    icon: "adjustments-horizontal",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    required: ["title"],
    children: { types: ["SettingRow"] },
    slots: { description: PHRASING, footer: PHRASING },
    props: {
      title: text("Título de la sección."),
      tone: true,
      headingLevel: true,
    },
    toProps: (props, id) => ({ id, ...props }),
    render: ({ props, children, slot, has, id }) =>
      h(
        "section",
        {
          id,
          class: "z-settings-section",
          "data-tone": props.tone === "danger" ? "danger" : undefined,
          "aria-labelledby": `${id}-title`,
        },
        h(
          "div",
          { class: "z-settings-section__head" },
          h(`h${oneOf(props.headingLevel, [2, 3], 2)}`, { class: "z-settings-section__title", id: `${id}-title` }, s(props.title)),
          has("description") ? h("p", { class: "z-settings-section__description" }, ...slot("description")) : null,
        ),
        h("div", { class: "z-settings-section__body z-solid" }, ...children),
        has("footer") ? h("div", { class: "z-settings-section__footer" }, ...slot("footer")) : null,
      ),
    presets: [
      example(
        "avisos",
        "Avisos",
        el(
          "SettingsSection",
          { title: "Notifications" },
          [
            el("SettingRow", {}, undefined, {
              label: "Mentions",
              description: "When someone mentions you in a comment.",
              control: [el("Switch", { ariaLabel: "Mentions", defaultChecked: true })],
            }),
          ],
          { description: "Choose what reaches your inbox." },
        ),
      ),
    ],
  },
  {
    type: "SettingRow",
    package: "zui",
    icon: "bars-3",
    categories: [],
    parents: ["SettingsSection"],
    slots: {
      label: { ...PHRASING_STATIC, required: true },
      description: PHRASING,
      control: { accepts: ["phrasing"], max: 1, required: true },
    },
    props: {
      status: {
        type: "string",
        enum: ["saving", "saved", "error"],
        "x-control": "select",
        description: "Cómo va lo último que se cambió.",
      },
      error: text("Qué ha fallado."),
      danger: { type: "boolean", default: false, "x-control": "switch", description: "Ajuste que borra o no se puede deshacer." },
      stacked: { type: "boolean", default: false, "x-control": "switch", description: "El control, debajo del texto." },
    },
    toProps: (props, id) => ({ id, ...props }),
    render: ({ props, slot, has, id, lang }) => {
      const l = localize("settingRow", SETTING_ROW_LABELS, lang);
      const status = oneOf(props.status, ["saving", "saved", "error"], "");
      const description = has("description") ? `${id}-description` : undefined;
      return h(
        "div",
        {
          id,
          class: "z-setting-row",
          "data-danger": props.danger === true ? "" : undefined,
          "data-stacked": props.stacked === true ? "" : undefined,
        },
        h(
          "div",
          { class: "z-setting-row__text" },
          h("span", { class: "z-setting-row__label" }, ...slot("label")),
          description ? h("p", { class: "z-setting-row__description", id: description }, ...slot("description")) : null,
        ),
        h(
          "div",
          { class: "z-setting-row__control" },
          ...slot("control"),
          h(
            "span",
            { class: "z-setting-row__status", role: "status", "data-status": status || undefined },
            status === "saved" ? zicon("check", 14) : status === "error" ? zicon("exclamation-circle", 14) : null,
            status === "error" ? (s(props.error) ?? l.error) : status ? l[status as "saving" | "saved"] : null,
          ),
        ),
      );
    },
    presets: [
      example(
        "interruptor",
        "Interruptor",
        el("SettingRow", {}, undefined, {
          label: "Weekly summary",
          description: "Every Monday morning.",
          control: [el("Switch", { ariaLabel: "Weekly summary" })],
        }),
      ),
    ],
  },
];
