import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

const STEPS = ['register', 'approve', 'chase', 'close'] as const

/**
 * Design `Auth`: the deep-teal aside (brand, headline, the four work steps) beside a centred
 * 420px box. On small screens the aside shrinks to the brand + headline above the form.
 * Fixed over the guest layout's centred canvas, like the sign-in page always was.
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 grid overflow-y-auto bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <AuthAside />
      <main className="flex items-center justify-center px-5 py-10">
        <div className="flex w-full max-w-105 flex-col gap-4">{children}</div>
      </main>
    </div>
  )
}

function AuthAside() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'authFrame' })
  return (
    <aside className="flex flex-col gap-3 bg-brand-deep px-5 py-6 text-white lg:justify-between lg:gap-10 lg:p-12">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-white font-bold text-brand-deep">
          {k('mark')}
        </span>
        <span className="flex flex-col">
          <span className="font-semibold">{t('sidebar.brand')}</span>
          <span className="text-[#BFE0D8] text-sm">{k('org')}</span>
        </span>
      </div>
      <h1 className="max-w-95 font-bold text-[22px] leading-[1.6] lg:text-[28px]">
        {k('headline')}
      </h1>
      <ol className="m-0 hidden list-none flex-col p-0 lg:flex">
        {STEPS.map((step, i) => (
          <li
            key={step}
            className="relative flex items-start gap-3.5 pb-5.5 not-last:before:absolute not-last:before:top-8 not-last:before:bottom-0 not-last:before:left-[15px] not-last:before:w-0.5 not-last:before:bg-[#2F7C6F]"
          >
            <b className="grid size-8 flex-none place-items-center rounded-full border-2 border-[#8FCABD]">
              {i + 1}
            </b>
            <span className="flex flex-col">
              <span className="font-semibold">{k(`${step}.title`)}</span>
              <span className="text-[#BFE0D8] text-sm">
                {k(`${step}.text`)}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </aside>
  )
}

/** The page heading inside the box: title + one line under it. */
export function AuthHeading({
  title,
  desc,
}: {
  title: ReactNode
  desc: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-bold text-2xl">{title}</h2>
      <p className="text-muted-foreground text-sm">{desc}</p>
    </div>
  )
}
