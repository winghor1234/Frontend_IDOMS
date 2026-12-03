export const en = {
  modules: {
    reminders: {
      title: 'Reminders',
      hint: 'Sent automatically: before the due date (30/15/7 days per section 5), on the due date and 1 day late — once per point',
      runNow: 'Check and send now',
      ranResult: 'Sent {{sent}} · skipped {{skipped}} · failed {{failed}}',
      ranNothing: 'No reminder is due yet, or this point was already sent',
      empty: 'No reminders yet',
      before: '{{count}} days before',
      onDue: 'Due date',
      late: '{{count}} day(s) late',
      staff: 'Tracking staff',
      channel: {
        EMAIL: 'Email',
        SMS: 'SMS',
        WHATSAPP: 'WhatsApp',
        APP: 'In-app',
      },
      status: {
        QUEUED: 'Sending',
        SENT: 'Sent',
        FAILED: 'Failed',
        SKIPPED: 'Skipped',
      },
    },
  },
}
