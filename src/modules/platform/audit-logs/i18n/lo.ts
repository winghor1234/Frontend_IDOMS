// TODO(i18n): 13 key(s) below are English placeholders pending lo translation:
//   auditLogs.title
//   auditLogs.subtitle
//   auditLogs.searchPlaceholder
//   auditLogs.filterAction
//   auditLogs.filterEntity
//   auditLogs.filterActor
//   auditLogs.allActions
//   auditLogs.allEntities
//   auditLogs.allActors
//   auditLogs.emptyTitle
//   auditLogs.emptyHint
//   auditLogs.noMatchesTitle
//   auditLogs.noMatchesHint
import type { AuditLogsI18nBundle } from './en'

export const lo: AuditLogsI18nBundle = {
  auditLogs: {
    title: 'Audit logs',
    subtitle: 'Every administrative action recorded for this workspace.',
    searchPlaceholder: 'Search action, entity, or ID…',
    filterAction: 'Action',
    filterEntity: 'Entity',
    filterActor: 'Actor',
    allActions: 'All actions',
    allEntities: 'All entities',
    allActors: 'All actors',
    emptyTitle: 'No audit events yet',
    emptyHint: 'Once members start making changes, they will show up here.',
    noMatchesTitle: 'No events match these filters',
    noMatchesHint: 'Try clearing a filter or broadening your search.',
  },
}
