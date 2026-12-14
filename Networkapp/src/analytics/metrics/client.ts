import {Logger} from '#/logger'

const logger = Logger.create(Logger.Context.Metric, {})

/**
 * Metrics are not sent anywhere. Events are written to the local debug log
 * only (enable with `EXPO_PUBLIC_LOG_DEBUG=metric`), which keeps the typed
 * `ax.metric()` call sites intact without a tracking backend.
 */
export class MetricsClient<M extends Record<string, any>> {
  track<E extends keyof M>(
    event: E,
    payload: M[E],
    metadata: Record<string, any> = {},
  ) {
    logger.debug(`event: ${String(event)}`, {payload, metadata})
  }
}
