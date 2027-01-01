import type { HTMLAttributes, ReactNode, Ref } from "react";
import { particleRingTree } from "../../core/particle-ring";
import { cx } from "../../cx";
import { withRef } from "../../react-compat";
import { toReact } from "../vnode";
import type { EffectTone } from "./BorderBeam";

export interface ParticleRingProps extends HTMLAttributes<HTMLDivElement> {
  tone?: EffectTone;
  size?: "sm" | "md" | "lg";
  /** La corona gira. Sin él, queda quieta. */
  active?: boolean;
  /** Lo que va en el centro: una cifra con su unidad, un icono. */
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

const RING = particleRingTree();

/** Corona de partículas alrededor de una cifra (una medición en curso, una grabación). Los puntos son decorativos. */
export const ParticleRing = withRef(function ParticleRing({
  tone = "accent",
  size = "md",
  active = true,
  className,
  children,
  ref,
  ...rest
}: ParticleRingProps) {
  return (
    <div
      {...rest}
      ref={ref}
      className={cx("z-particle-ring", className)}
      data-tone={tone}
      data-size={size}
      data-active={active ? "" : undefined}
    >
      {toReact(RING)}
      <div className="z-particle-ring__content">{children}</div>
    </div>
  );
});
