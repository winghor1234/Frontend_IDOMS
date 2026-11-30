import { Construction } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type Section = 'obligations' | 'finance' | 'certificates' | 'reports'

/**
 * Placeholder for menu entries of the prototype that later phases build (ລາຍການພັນທະ, ການເງິນ,
 * ໃບຢັ້ງຢືນ, ລາຍງານ) — honest about it rather than showing invented data.
 */
export function ComingSoonPage({ section }: { section: Section }) {
  const { t } = useTranslation()
  return (
    <div className="mx-auto w-full max-w-[1080px]">
      <h1 className="m-0 font-bold text-2xl leading-snug">
        {t(`sidebar.moduleNav.${section}`)}
      </h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        {t(`modules.projects.soon.${section}`)}
      </p>
      <div className="rounded-xl border p-10 text-center">
        <span className="mx-auto mb-3 grid size-13 place-items-center rounded-full bg-(--brand-soft) text-primary">
          <Construction className="size-6" />
        </span>
        <h2 className="mb-1 font-bold text-base">
          {t('modules.projects.soon.title')}
        </h2>
        <p className="m-0 text-muted-foreground">
          {t('modules.projects.soon.description')}
        </p>
      </div>
    </div>
  )
}
