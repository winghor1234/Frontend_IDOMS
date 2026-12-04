import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { STAGE_COLOR } from '@/modules/obligations/components/obligation-status-chip'

/** One "to do" line: an obligation, an approval request, a payment or a certificate. */
export interface TodoItem {
  key: string
  title: string
  sub: string
  chip: ReactNode
  date: string
  stage: number
  link: { obligationId: string } | { certificateId: string }
}

const ROW =
  'mb-2.5 grid grid-cols-[36px_1fr] items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 shadow-(--e2) transition hover:border-primary md:grid-cols-[36px_1fr_auto_110px]'

/** The prototype's `.trow`: stage avatar, who, chip, date. */
export function TodoRow({ r }: { r: TodoItem }) {
  const color = STAGE_COLOR[r.stage] ?? STAGE_COLOR[1]
  const body = (
    <>
      <span
        className="grid size-9 place-items-center rounded-full font-bold"
        style={{ background: `color-mix(in srgb, ${color} 14%, #fff)`, color }}
      >
        {r.stage + 1}
      </span>
      <div>
        {r.title}
        <small className="block text-muted-foreground text-sm">{r.sub}</small>
      </div>
      <div className="justify-self-start">{r.chip}</div>
      <div className="text-sm">{r.date}</div>
    </>
  )
  return 'certificateId' in r.link ? (
    <Link
      to="/certificates/$certificateId"
      params={{ certificateId: r.link.certificateId }}
      className={ROW}
    >
      {body}
    </Link>
  ) : (
    <Link
      to="/obligations/$obligationId"
      params={{ obligationId: r.link.obligationId }}
      className={ROW}
    >
      {body}
    </Link>
  )
}
