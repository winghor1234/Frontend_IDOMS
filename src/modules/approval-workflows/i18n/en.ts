export const en = {
  modules: {
    approvalWorkflows: {
      title: 'Approval workflows',
      description:
        'Set who each request type goes through and how many days each step has. Requests already in progress keep their version.',
      badge: {
        draft: 'Draft v{{next}} · in use v{{current}}',
        draftFirst: 'Draft v{{next}} · built-in chain in use',
        published: 'Published v{{version}}',
        builtin: 'Built-in chain',
      },
      discard: 'Discard draft',
      save: 'Save draft',
      publish: 'Publish',
      readOnly: 'Read only. Only the administrator can change workflows.',
      typesLabel: 'Request type',
      builtinNote:
        'Never published — requests use the built-in chain (Inspection → Head) by role permission. Assign people to every stage and publish to use this workflow.',
      pendingNote:
        '{{count}} requests are in progress — each keeps the version it started on.',
      unassigned:
        '{{count}} stages have nobody assigned — publish is blocked until they do.',
      summary: '{{count}} stages · {{days}} days in total',
      days: '{{count}} days',
      noRole: 'Any role',
      notAssigned: 'Not assigned',
      addStage: 'Add stage',
      newStage: 'New stage',
      stageTitle: 'Stage {{n}} · {{name}}',
      moveUp: 'Move earlier',
      moveDown: 'Move later',
      remove: 'Remove stage',
      removed:
        'Removed “{{name}}” from the draft — use “Discard draft” to bring it back',
      tabs: {
        general: 'General',
        people: 'People',
        rules: 'Decision',
      },
      field: {
        name: 'Stage name',
        kind: 'Stage kind',
        days: 'Time limit (days)',
        daysHint:
          'Counted from the day the request reaches this stage (1–30 days)',
        role: 'Role',
        people: 'Responsible people',
        peopleHint:
          'Any one of them can decide. The submitter can never decide their own request, even if listed',
        noPeople: 'Nobody has this role',
      },
      rules: {
        allowReturn: 'Allow sending back for correction',
        allowReturnAck: 'An acknowledgement cannot be sent back',
        requireComment: 'Comment required to approve',
        reasonAlways: 'Reason required to send back (every stage)',
      },
      kind: {
        REVIEW: 'Review',
        APPROVE: 'Approve',
        ACKNOWLEDGE: 'Acknowledge',
      },
      builtinStep: {
        PROPOSER: 'Submit',
        REVIEWER: 'Review (Inspection)',
        APPROVER: 'Approve (Head)',
      },
      problem: {
        no_name: 'Every stage needs a name',
        bad_days: 'The time limit must be 1–30 days',
        unassigned: 'Assign people before publishing',
        same_person:
          'Two stages hang on the same single person — one person cannot decide two steps',
      },
      publishDlg: {
        title: 'Publish v{{version}}?',
        text: 'New requests will use this version. Requests in progress do not change.',
        type: 'Type',
        stages: 'Stages',
        days: 'Total time',
        daysValue: '{{count}} days',
        cancel: 'Cancel',
        confirm: 'Publish',
      },
      toast: {
        saved: 'Draft saved',
        discarded: 'Draft discarded',
        published: 'Published v{{version}}',
      },
    },
  },
}
