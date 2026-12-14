import {Features} from '#/analytics/features/types'

export {Features} from '#/analytics/features/types'

/**
 * Feature gates are evaluated locally. There is no remote flag service: a gate
 * is off (and a value gate returns its caller-supplied default) unless it is
 * listed here.
 *
 * Mind the naming: `*Enable` gates turn a feature on when `true`, `*Disable`
 * gates turn a feature off when `true`.
 */
const OVERRIDES: Partial<Record<Features, unknown>> = {}

/**
 * Widens literal types, so `getFeatureValue(feature, false)` returns
 * `boolean` rather than `false`.
 */
export type WidenPrimitives<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T

export const features = {
  isOn(feature: Features): boolean {
    return OVERRIDES[feature] === true
  },
  getFeatureValue<T>(feature: Features, defaultValue: T): WidenPrimitives<T> {
    return (
      feature in OVERRIDES ? OVERRIDES[feature] : defaultValue
    ) as WidenPrimitives<T>
  },
}

export type FeatureFetchStrategy = 'prefer-low-latency' | 'prefer-fresh-gates'

/**
 * Gates are static, so there is nothing to wait for. These remain so startup
 * and session code can keep awaiting gates before rendering.
 */
export const init: Promise<void> = Promise.resolve()

export function refresh(_options: {
  strategy: FeatureFetchStrategy
}): Promise<void> {
  return Promise.resolve()
}
