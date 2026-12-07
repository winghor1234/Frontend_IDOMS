export const en = {
  modules: {
    approvals: {
      title: 'Approvals',
      description: '{{count}} items waiting for a decision',
      pending: 'Pending',
      history: 'Decision history',
      empty: 'Nothing waiting',
      emptyHistory: 'None yet',
      notFound: 'Nothing found — try another search',
      search: 'Search name, number or type',
      sort: {
        date: 'Date',
        title: 'Name',
        type: 'Type',
      },
      view: 'View project',
      step: 'Step {{step}}/{{total}}',
      role: {
        PROPOSER: 'Proposer',
        REVIEWER: 'Reviewer',
        APPROVER: 'Approver',
      },
      dept: {
        TRACKING: 'Tracking',
        INSPECTION: 'Inspection',
        FINANCE: 'Finance',
      },
      decision: {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        RETURNED: 'Returned',
        REJECTED: 'Rejected',
        CANCELLED: 'Cancelled',
        waiting: 'Waiting',
      },
      type: {
        PROJECT_REGISTER: 'Registration',
        OBLIGATION_ISSUE: 'Obligation',
        ESCALATION: 'Escalation',
        OBJECTION: 'Waiver request',
        PAYMENT_VERIFY: 'Payment',
        CERTIFICATE: 'Certificate',
      },
      approve: 'Approve',
      blocked: {
        ownRequest:
          'You submitted this — someone else (Inspection) must approve it',
        otherStep:
          'You already decided another step of this request — this one needs someone else',
        noPermission: 'Waiting for someone with the right permission to decide',
      },
      return: 'Return for correction',
      reason: 'Reason (required to return)',
      reasonRequired: 'Enter a reason',
      approved: 'Approved',
      returned: 'Returned for correction',
      submittedAt: 'Submitted {{date}}',
    },
  },
}
