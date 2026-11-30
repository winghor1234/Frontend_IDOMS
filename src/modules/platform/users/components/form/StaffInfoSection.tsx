import { IdCard } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FormInput, FormTextarea } from '@/shared/components/form'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/components/ui/accordion'

import { Optional } from './Optional'

/** The collapsible HR/staff identity block: staff ID, position and a free-text note. */
export function StaffInfoSection() {
  const { t } = useTranslation()
  return (
    <Accordion
      type="single"
      collapsible
      defaultValue="prefs"
      className="surface px-5"
    >
      <AccordionItem value="prefs" className="border-none">
        <AccordionTrigger className="py-4 hover:no-underline">
          <span className="flex items-center gap-2">
            <span className="icon-tile size-7">
              <IdCard className="size-3.5" />
            </span>
            <span className="text-left">
              <span className="block font-medium text-sm">
                {t('users.form.staffInfo')} <Optional />
              </span>
              <span className="block font-normal text-muted-foreground text-xs">
                {t('users.form.staffInfoDesc')}
              </span>
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="space-y-4 pb-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              name="staff_id"
              label={t('users.form.staffId')}
              icon={<IdCard />}
              placeholder={t('users.form.staffIdPlaceholder')}
              hint={t('users.form.staffIdHint')}
            />
            <FormInput
              name="staff_title"
              label={t('users.form.staffTitle')}
              placeholder={t('users.form.staffTitlePlaceholder')}
            />
          </div>

          <FormTextarea
            name="staff_note"
            rows={2}
            label={
              <>
                {t('users.form.notes')} <Optional />
              </>
            }
            placeholder={t('users.form.notesPlaceholder')}
          />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
