export const en = {
  modules: {
    reminders: {
      title: 'Reminders',
      hint: 'Sent automatically per the reminder settings (before and after the due date), within section 6 days — once per point',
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
