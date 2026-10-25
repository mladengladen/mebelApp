import type { StatusTone } from '../../../../components/ui/StatusPill'

/** Order status keys as the API sends them (see orders:statuses in the locale files). */
export const ORDER_STATUS = { InProcess: 1, Processed: 2, Completed: 3, Canceled: 4 } as const

export const ORDER_STATUS_TONE: Record<number, StatusTone> = {
  1: 'progress',
  2: 'progress',
  3: 'success',
  4: 'neutral',
}

/** Return request status keys (numbers from the API) to their locale keys. */
export const RETURN_STATUS_KEY: Record<number, string> = {
  1: 'Pending',
  2: 'Approved',
  3: 'Rejected',
  4: 'Completed',
}

export const RETURN_STATUS_TONE: Record<number, StatusTone> = {
  1: 'progress',
  2: 'success',
  3: 'danger',
  4: 'success',
}

export const DELIVERY_METHOD = { Pickup: 1, Delivery: 2 } as const
