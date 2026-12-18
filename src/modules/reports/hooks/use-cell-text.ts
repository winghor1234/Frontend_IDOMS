import { useTranslation } from 'react-i18next'

import { type Cell, millions } from '../model/report.rules'

/** A table / KPI value as text: money in millions, percents, "3 ຄັ້ງ", compliance words … */
export function useCellText() {
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.reports' })
  return (c: Cell, opts: { unit?: boolean } = {}): string => {
    switch (c.t) {
      case 'money':
        return opts.unit
          ? k('cell.million', { n: millions(c.v) })
          : millions(c.v)
      case 'pct':
        return c.v === null ? '—' : `${c.v}%`
      case 'times':
        return k('cell.times', { n: c.v })
      case 'days':
        return k('cell.days', { n: c.v })
      case 'num':
        return c.v.toLocaleString('en-US')
      case 'text':
        return c.v ?? '—'
      case 'comp':
        return k(`compliance.${c.v}`)
      case 'level':
        return c.v ? k('cell.escalate') : k('cell.collecting')
      case 'count':
        return k(`cell.${c.key}`, { n: c.v })
    }
  }
}
