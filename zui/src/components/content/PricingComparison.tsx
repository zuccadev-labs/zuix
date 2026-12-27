import type { ReactNode } from "react";
import { Icon } from "@zuccadev-labs/zuix-zicon/core";
import { formatMoney } from "../../core/money";
import { cx } from "../../cx";
import { Table, type TableProps } from "../data/Table";

export interface PricingComparisonPlan {
  /** Clave del plan en `values` de cada fila. */
  id: string;
  name: ReactNode;
  price?: { amount: number; currency: string; locale?: string; period?: ReactNode };
  /** Llamada a la acción (Button). */
  action?: ReactNode;
  /** Plan destacado: su columna lleva el fondo del acento. */
  featured?: boolean;
  /** Insignia del destacado («Most popular»). */
  badge?: ReactNode;
}

export interface PricingComparisonFeature {
  label: ReactNode;
  /** Aclaración bajo el nombre. */
  hint?: ReactNode;
  /** Por `id` de plan: `true` (incluida), `false` o ausente (no incluida), o el valor que se lee («10 GB»). */
  values: Readonly<Record<string, ReactNode>>;
}

export interface PricingComparisonGroup {
  /** Título de la sección. */
  title?: ReactNode;
  features: readonly PricingComparisonFeature[];
}

export interface PricingComparisonLabels {
  /** Texto para lectores de una característica incluida. */
  included: string;
  /** Texto para lectores de una característica no incluida. */
  excluded: string;
  /** Texto para lectores de la cabecera de la primera columna. */
  feature: string;
}

export interface PricingComparisonProps extends Omit<TableProps, "children" | "caption" | "fixed" | "striped"> {
  /** Título de la tabla. */
  caption: ReactNode;
  plans: readonly PricingComparisonPlan[];
  /** Características por secciones. */
  groups: readonly PricingComparisonGroup[];
  labels?: Partial<PricingComparisonLabels>;
}

const LABELS: PricingComparisonLabels = { included: "Included", excluded: "Not included", feature: "Feature" };

/** Comparación de planes en una tabla: un plan por columna y una característica por fila, con check, raya o su valor. */
export function PricingComparison({ plans, groups, labels: labelsProp, className, wrapperClassName, ...rest }: PricingComparisonProps) {
  const labels = { ...LABELS, ...labelsProp };
  return (
    <Table
      {...rest}
      className={cx("z-pricing-comparison", className)}
      wrapperClassName={cx("z-pricing-comparison__wrap", wrapperClassName)}
    >
      <thead>
        <tr>
          <th scope="col" className="z-pricing-comparison__corner">
            <span className="z-sr-only">{labels.feature}</span>
          </th>
          {plans.map((plan) => (
            <th key={plan.id} scope="col" className="z-pricing-comparison__plan" data-featured={plan.featured || undefined}>
              <span className="z-pricing-comparison__name">
                {plan.name}
                {plan.featured && plan.badge ? <span className="z-pricing-comparison__badge">{plan.badge}</span> : null}
              </span>
              {plan.price ? (
                <span className="z-pricing-comparison__price">
                  <span className="z-pricing-comparison__amount">
                    {formatMoney(plan.price.amount, { currency: plan.price.currency, locale: plan.price.locale, trimZeros: true })}
                  </span>
                  {plan.price.period ? <span className="z-pricing-comparison__period"> {plan.price.period}</span> : null}
                </span>
              ) : null}
              {plan.action ? <span className="z-pricing-comparison__action">{plan.action}</span> : null}
            </th>
          ))}
        </tr>
      </thead>
      {groups.map((group, g) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: la lista es estática y no se reordena.
        <tbody key={g}>
          {group.title ? (
            <tr>
              <th scope="rowgroup" colSpan={plans.length + 1} className="z-pricing-comparison__group">
                <span className="z-pricing-comparison__title">{group.title}</span>
              </th>
            </tr>
          ) : null}
          {group.features.map((feature, f) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: la lista es estática y no se reordena.
            <tr key={f}>
              <th scope="row" className="z-pricing-comparison__feature">
                {feature.label}
                {feature.hint ? <span className="z-pricing-comparison__hint">{feature.hint}</span> : null}
              </th>
              {plans.map((plan) => {
                const value = feature.values[plan.id] ?? false;
                return (
                  <td key={plan.id} data-featured={plan.featured || undefined} data-included={value === false ? undefined : ""}>
                    {typeof value === "boolean" ? (
                      <>
                        <Icon name={value ? "check" : "minus"} size={18} />
                        <span className="z-sr-only">{value ? labels.included : labels.excluded}</span>
                      </>
                    ) : (
                      value
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      ))}
    </Table>
  );
}
