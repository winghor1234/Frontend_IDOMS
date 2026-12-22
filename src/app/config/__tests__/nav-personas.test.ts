import { describe, expect, it } from 'vitest'

import { ROUTES } from '@/core/constants/routes'
import { hasDuty, type Persona } from '@/modules/common/model/persona'
import { navGroups } from '../sidebar-config'

/** Design `Sidebar.dc.html` ROLE_ITEMS, translated to our routes (pages we have). */
const R = ROUTES
const DESIGN: Record<Exclude<Persona, 'admin'>, string[]> = {
  officer: [
    R.DASHBOARD,
    R.DASHBOARD_TASKS,
    R.PROJECTS,
    R.PROJECTS_REGISTER,
    R.OBLIGATIONS,
    R.OBLIGATIONS_TRACK,
    R.PERIODS,
    R.EXTENSIONS,
    R.APPROVALS_HISTORY,
    R.MESSAGING,
    R.MESSAGING_HISTORY,
    R.MESSAGING_TEMPLATES,
    R.IMPORTS,
    R.IMPORTS_HISTORY,
    R.COMPLAINTS,
    R.COMPLAINTS_LIST,
    R.COMPLAINTS_REPORT,
    R.REPORTS,
    R.REPORTS_VIEW,
    R.REPORTS_EXPORTS,
  ],
  approver: [
    R.DASHBOARD,
    R.DASHBOARD_TASKS,
    R.PROJECTS,
    R.OBLIGATIONS,
    R.OBLIGATIONS_TRACK,
    R.PERIODS,
    R.EXTENSIONS,
    R.APPROVALS,
    R.APPROVALS_HISTORY,
    R.FINANCE,
    R.CERTIFICATES,
    R.AUDITS,
    R.AUDITS_LIST,
    R.COMPLAINTS,
    R.COMPLAINTS_LIST,
    R.COMPLAINTS_REPORT,
    R.REPORTS,
    R.REPORTS_VIEW,
    R.REPORTS_EXPORTS,
    R.APPROVAL_WORKFLOWS,
  ],
  finance: [
    R.DASHBOARD,
    R.DASHBOARD_TASKS,
    R.PROJECTS,
    R.OBLIGATIONS,
    R.PERIODS,
    R.FINANCE,
    R.FINANCE_PAYMENTS,
    R.FINANCE_RECEIPTS,
    R.CERTIFICATES,
    R.IMPORTS,
    R.IMPORTS_HISTORY,
    R.REPORTS,
    R.REPORTS_VIEW,
    R.REPORTS_EXPORTS,
  ],
  auditor: [
    R.DASHBOARD,
    R.DASHBOARD_TASKS,
    R.PROJECTS,
    R.OBLIGATIONS,
    R.AUDITS,
    R.AUDITS_LIST,
    R.AUDITS_CRITERIA,
    R.COMPLAINTS,
    R.COMPLAINTS_LIST,
    R.COMPLAINTS_REPORT,
    R.REPORTS,
    R.REPORTS_VIEW,
    R.REPORTS_EXPORTS,
  ],
  complaint: [
    R.DASHBOARD,
    R.DASHBOARD_TASKS,
    R.PROJECTS,
    R.COMPLAINTS,
    R.COMPLAINTS_LIST,
    R.COMPLAINTS_REPORT,
    R.MESSAGING,
    R.MESSAGING_HISTORY,
    R.REPORTS,
    R.REPORTS_VIEW,
    R.REPORTS_EXPORTS,
  ],
  exec: [
    R.DASHBOARD,
    R.PROJECTS,
    R.OBLIGATIONS,
    R.FINANCE,
    R.AUDITS,
    R.AUDITS_LIST,
    R.COMPLAINTS,
    R.COMPLAINTS_LIST,
    R.COMPLAINTS_REPORT,
    R.REPORTS,
    R.REPORTS_VIEW,
    R.REPORTS_EXPORTS,
  ],
}

const links = navGroups.flatMap((g) => g.items)
const shown = (persona: Persona) =>
  links.filter((l) => hasDuty(l.personas, persona)).map((l) => l.path)

describe('sidebar personas (design Sidebar)', () => {
  for (const [persona, paths] of Object.entries(DESIGN)) {
    it(`${persona} sees the design's menu`, () => {
      expect(shown(persona as Persona).sort()).toEqual([...paths].sort())
    })
  }

  it('shows the admin every link', () => {
    expect(shown('admin')).toHaveLength(links.length)
  })
})
