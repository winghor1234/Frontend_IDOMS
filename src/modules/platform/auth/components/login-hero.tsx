import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/**
 * The right half of the sign-in page — the prototype's `.aside`: a soft teal gradient, a
 * two-line headline and the four steps the system covers, each with a ringed tick.
 */
export function LoginHero() {
  const { t } = useTranslation()
  const items = [
    t('modules.projects.login.f1'),
    t('modules.projects.login.f2'),
    t('modules.projects.login.f3'),
    t('modules.projects.login.f4'),
  ]
  return (
    <section className="hidden flex-col justify-center border-border border-l bg-linear-to-br from-(--brand-soft) via-background to-background p-10 lg:flex lg:p-14 xl:p-18">
      <h2 className="mb-5 font-bold text-[26px] leading-normal">
        {t('modules.projects.login.title1')}
        <br />
        {t('modules.projects.login.title2')}
      </h2>
      <ul className="m-0 grid list-none gap-3.5 p-0">
        {items.map((text) => (
          <li key={text} className="flex items-start gap-3">
            <i className="grid size-6 flex-none place-items-center rounded-full border border-primary bg-(--brand-soft) text-primary not-italic">
              <Check className="size-3.5" />
            </i>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
