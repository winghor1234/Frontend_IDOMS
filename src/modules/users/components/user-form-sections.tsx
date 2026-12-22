import { KeyRound, Lock, Mail, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/core/utils/cn'
import { BranchPicker } from '@/modules/branches/components/branch-picker'
import {
  Field,
  FormGrid,
  SimpleSelect,
} from '@/modules/common/components/field'
import type { Role } from '@/modules/roles/model/types'
import { Input } from '@/shared/components/ui/input'
import { UNITS, type Unit } from '../model/types'
import { badEmail, MIN_PASSWORD, type UserDraft } from '../model/users.rules'
import { RoleChips } from './role-dialog'

type Set = (patch: Partial<UserDraft>) => void
const NONE = 'none'

function Section({
  icon: Icon,
  title,
  sub,
  children,
}: {
  icon: typeof User
  title: string
  sub: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <span className="grid size-9 place-items-center rounded-lg bg-muted">
          <Icon aria-hidden className="size-4" />
        </span>
        <span>
          <h2 className="m-0 font-bold text-base">{title}</h2>
          <span className="text-muted-foreground text-xs">{sub}</span>
        </span>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </section>
  )
}

export function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <span role="alert" className="text-(--tone-bad) text-xs">
      {children}
    </span>
  )
}

/** "ເຂົາເຈົ້າແມ່ນໃຜ?" — name, sign-in name, contact, work unit. */
export function WhoSection({
  d,
  set,
  tried,
  username,
  lockIdentity,
  savedBranch,
}: {
  d: UserDraft
  set: Set
  tried: boolean
  username: 'taken' | 'free' | null
  lockIdentity: boolean
  /** The member's saved branch (kept in the picker even when switched off). */
  savedBranch?: { id: string; name: string } | null
}) {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.form',
  })
  const { t: u } = useTranslation(undefined, {
    keyPrefix: 'modules.users.unit',
  })
  const noContact = tried && !d.email.trim() && !d.phone.trim()
  return (
    <Section icon={User} title={k('who')} sub={k('whoSub')}>
      <FormGrid>
        <Field label={`${k('name')} *`} htmlFor="u-name">
          <Input
            id="u-name"
            value={d.name}
            maxLength={120}
            aria-invalid={tried && !d.name.trim()}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label={`${k('username')} *`} htmlFor="u-username">
          <Input
            id="u-username"
            value={d.username}
            disabled={lockIdentity}
            placeholder={k('usernamePlaceholder')}
            aria-invalid={username === 'taken' || (tried && !d.username.trim())}
            onChange={(e) =>
              set({ username: e.target.value.toLowerCase().replace(/\s/g, '') })
            }
          />
          {username === 'taken' && (
            <FieldError>{k('usernameTaken')}</FieldError>
          )}
          {username === 'free' && (
            <span className="text-(--tone-ok) text-xs">
              {k('usernameFree')}
            </span>
          )}
        </Field>
        <Field label={k('email')} htmlFor="u-email">
          <Input
            id="u-email"
            type="email"
            value={d.email}
            disabled={lockIdentity}
            aria-invalid={badEmail(d.email) || noContact}
            onChange={(e) => set({ email: e.target.value })}
          />
          {badEmail(d.email) && <FieldError>{k('emailFormat')}</FieldError>}
        </Field>
        <Field label={k('phone')} htmlFor="u-phone">
          <Input
            id="u-phone"
            type="tel"
            value={d.phone}
            maxLength={40}
            placeholder="020 5555 5555"
            aria-invalid={noContact}
            onChange={(e) => set({ phone: e.target.value })}
          />
        </Field>
        <Field label={k('unit')} htmlFor="u-unit">
          <SimpleSelect
            id="u-unit"
            value={d.unit || NONE}
            onChange={(v) => set({ unit: v === NONE ? '' : (v as Unit) })}
            options={[
              { value: NONE, label: '—' },
              ...UNITS.map((x) => ({ value: x, label: u(x) })),
            ]}
          />
        </Field>
        <Field label={k('branch')} htmlFor="u-branch">
          <BranchPicker
            id="u-branch"
            value={d.branch_id}
            none={t('modules.users.allBranches')}
            current={savedBranch}
            onChange={(branch_id) => set({ branch_id })}
          />
        </Field>
      </FormGrid>
      {lockIdentity && (
        <p className="m-0 text-muted-foreground text-xs">
          {k('identityLocked')}
        </p>
      )}
    </Section>
  )
}

/** "ເຮັດຫຍັງໄດ້?" — the role (one per account). */
export function RoleSection({
  d,
  set,
  roles,
  tried,
  locked,
}: {
  d: UserDraft
  set: Set
  roles: Role[]
  tried: boolean
  locked: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.form',
  })
  return (
    <Section icon={KeyRound} title={k('what')} sub={k('whatSub')}>
      <span className="block font-medium text-sm">{k('role')} *</span>
      {locked ? (
        <p className="m-0 text-muted-foreground text-sm">{k('roleLocked')}</p>
      ) : (
        <RoleChips
          roles={roles}
          value={d.role_id}
          onChange={(id) => set({ role_id: id })}
          label={k('role')}
        />
      )}
      {tried && !d.role_id && <FieldError>{k('needRole')}</FieldError>}
    </Section>
  )
}

/** "ການເຂົ້າລະບົບຄັ້ງທຳອິດ" — a setup link (recommended) or a temporary password. */
export function FirstSignInSection({
  d,
  set,
  tried,
}: {
  d: UserDraft
  set: Set
  tried: boolean
}) {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.users.form',
  })
  const mismatch = Boolean(d.password2) && d.password !== d.password2
  const card = (
    method: UserDraft['method'],
    Icon: typeof Mail,
    title: string,
    sub: string
  ) => (
    <button
      type="button"
      aria-pressed={d.method === method}
      onClick={() => set({ method, password: '', password2: '' })}
      className={cn(
        'flex flex-1 items-start gap-3 rounded-lg border p-3 text-left',
        'aria-pressed:border-primary aria-pressed:bg-primary/5'
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-5" />
      <span>
        <b className="block text-sm">{title}</b>
        <span className="text-muted-foreground text-xs">{sub}</span>
      </span>
    </button>
  )
  return (
    <Section icon={Lock} title={k('firstSignIn')} sub={k('firstSignInSub')}>
      <div className="flex flex-wrap gap-3">
        {card('link', Mail, k('linkTitle'), k('linkSub'))}
        {card('password', KeyRound, k('pwTitle'), k('pwSub'))}
      </div>
      {d.method === 'link' && tried && !d.email.trim() && (
        <FieldError>{k('linkNeedsEmail')}</FieldError>
      )}
      {d.method === 'password' && (
        <FormGrid>
          <Field label={`${k('tempPassword')} *`} htmlFor="u-pw">
            <Input
              id="u-pw"
              type="password"
              autoComplete="new-password"
              value={d.password}
              aria-invalid={tried && d.password.length < MIN_PASSWORD}
              onChange={(e) => set({ password: e.target.value })}
            />
            <span className="text-muted-foreground text-xs">
              {k('pwHint', { n: MIN_PASSWORD })}
            </span>
          </Field>
          <Field label={`${k('confirmPassword')} *`} htmlFor="u-pw2">
            <Input
              id="u-pw2"
              type="password"
              autoComplete="new-password"
              value={d.password2}
              aria-invalid={mismatch || (tried && !d.password2)}
              onChange={(e) => set({ password2: e.target.value })}
            />
            {mismatch && <FieldError>{k('pwMismatch')}</FieldError>}
          </Field>
        </FormGrid>
      )}
    </Section>
  )
}
