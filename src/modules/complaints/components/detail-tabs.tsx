import { Link } from '@tanstack/react-router'
import {
  ClipboardCheck,
  Clock,
  type LucideIcon,
  Paperclip,
  Plus,
  Search,
  Send,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FilePickButton } from '@/modules/common/components/file-pick-button'
import { useOpenFile } from '@/modules/common/hooks/use-open-file'
import { dmy } from '@/modules/common/model/constants'
import { Button } from '@/shared/components/ui/button'
import type { ComplaintDetail } from '../model/types'

const when = (iso: string) => new Date(iso).toLocaleString('en-GB')

function Empty({
  icon: Icon,
  title,
  text,
}: {
  icon: LucideIcon
  title: string
  text: string
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <span className="grid size-11 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <b>{title}</b>
      <p className="m-0 text-muted-foreground text-sm">{text}</p>
    </div>
  )
}

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="m-0 grid grid-cols-[10rem_1fr] gap-x-3 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="m-0">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** "ລາຍລະອຽດ": what was reported, where, when, how and what the complainant asks for. */
export function InfoTab({ c }: { c: ComplaintDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  return (
    <div className="space-y-4 p-4">
      <h3 className="m-0 font-semibold">{k('detail.content')}</h3>
      <p className="m-0 whitespace-pre-line">{c.description}</p>
      <Facts
        rows={[
          [k('detail.place'), c.place ?? '—'],
          [k('detail.incident'), c.incident_date ? dmy(c.incident_date) : '—'],
          [k('detail.channelLabel'), k(`channel.${c.channel}`)],
          [k('detail.request'), c.request ?? '—'],
        ]}
      />
    </div>
  )
}

/** "ການສືບສວນ": the investigation log, newest first. */
export function EntriesTab({
  c,
  canAdd,
  onAdd,
}: {
  c: ComplaintDetail
  canAdd: boolean
  onAdd: () => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  return (
    <div className="space-y-4 p-4">
      {c.entries.length === 0 ? (
        <Empty
          icon={Search}
          title={k('detail.noEntries')}
          text={k('detail.noEntriesHint')}
        />
      ) : (
        <ol className="m-0 list-none space-y-4 p-0">
          {c.entries.map((e) => (
            <li key={e.id} className="border-primary/40 border-l-2 pl-3">
              <b className="block">{k(`activity.${e.activity}`)}</b>
              <p className="m-0 whitespace-pre-line">{e.note}</p>
              <small className="text-muted-foreground">
                {dmy(e.date)}
                {e.created_by && ` · ${e.created_by.name}`}
              </small>
            </li>
          ))}
        </ol>
      )}
      {canAdd && (
        <Button variant="outline" onClick={onAdd}>
          <Plus className="mr-2 size-4" />
          {k('detail.moreEntry')}
        </Button>
      )}
    </div>
  )
}

/** "ໄຟລ໌ແນບ": the complainant's and the investigation's files. */
export function FilesTab({
  c,
  canAttach,
  busy,
  onFiles,
}: {
  c: ComplaintDetail
  canAttach: boolean
  busy: boolean
  onFiles: (files: File[]) => void
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const open = useOpenFile()
  return (
    <div className="space-y-3 p-4">
      {c.files.length === 0 && (
        <p className="m-0 text-muted-foreground text-sm">
          {k('detail.noFiles')}
        </p>
      )}
      {c.files.map((f) => (
        <div
          key={f.id}
          className="flex items-center gap-3 rounded-md border px-3 py-2"
        >
          <Paperclip aria-hidden className="size-4 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <b className="block truncate text-sm">{f.name ?? f.file_id}</b>
            <small className="text-muted-foreground">
              {f.size ? `${Math.max(1, Math.round(f.size / 1024))} KB · ` : ''}
              {dmy(f.created_at.slice(0, 10))}
              {f.created_by && ` · ${f.created_by.name}`}
            </small>
          </span>
          <Button size="sm" variant="outline" onClick={() => open(f.file_id)}>
            {k('detail.view')}
          </Button>
        </div>
      ))}
      {canAttach && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed p-3 text-muted-foreground text-sm">
          <span className="flex-1">{k('detail.filesHint')}</span>
          <FilePickButton
            label={k('detail.pickFile')}
            busyLabel={k('detail.pickFile')}
            busy={busy}
            onFiles={onFiles}
          />
        </div>
      )}
    </div>
  )
}

/** "ການແກ້ໄຂ": the outcome, or the reject reason, with follow-up links. */
export function ResolutionTab({ c }: { c: ComplaintDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const r = c.resolution
  if (!r)
    return (
      <Empty
        icon={Clock}
        title={k('detail.noRes')}
        text={k('detail.noResHint')}
      />
    )
  const rejected = r.outcome === 'REJECTED'
  return (
    <div className="space-y-4 p-4">
      <Facts
        rows={[
          [k('detail.resOutcome'), k(`outcome.${r.outcome}`)],
          [
            k(rejected ? 'detail.resReason' : 'detail.resSummary'),
            r.summary ?? '—',
          ],
          ...(rejected
            ? []
            : ([
                [k('detail.resActions'), r.actions ?? '—'],
                [k('detail.resDue'), r.action_due ? dmy(r.action_due) : '—'],
              ] as [string, React.ReactNode][])),
          [
            k('detail.resBy'),
            `${r.decided_by?.name ?? '—'} · ${dmy(r.decided_at.slice(0, 10))}`,
          ],
        ]}
      />
      {!rejected && c.business && (
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link
              to="/audits/new"
              search={{
                project: c.business.project_id,
                label: c.business.name,
                type: 'COMPLAINT',
              }}
            >
              <ClipboardCheck className="mr-2 size-4" />
              {k('detail.followAudit')}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/messaging/new">
              <Send className="mr-2 size-4" />
              {k('detail.notifyResult')}
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}

/** "ປະຫວັດ": every step from the activity log, newest first. */
export function HistoryTab({ c }: { c: ComplaintDetail }) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.complaints',
  })
  const text = (e: ComplaintDetail['history'][number]) => {
    const key = e.summary_key?.replace(/^complaint\./, '') ?? 'other'
    const p = e.params
    const outcome =
      typeof p.outcome === 'string' ? k(`outcome.${p.outcome}`) : ''
    const line = k(`history.${key}`, {
      ...p,
      outcome,
      defaultValue: k('history.other'),
    })
    const extra = typeof p.note === 'string' && p.note ? ` — ${p.note}` : ''
    return line + extra
  }
  return (
    <ol className="m-0 list-none space-y-3 p-4">
      {c.history.map((e) => (
        <li key={e.id} className="border-primary/40 border-l-2 pl-3">
          <b className="block text-sm">{text(e)}</b>
          <small className="text-muted-foreground">
            {when(e.at)}
            {e.actor && ` · ${e.actor}`}
          </small>
        </li>
      ))}
    </ol>
  )
}
