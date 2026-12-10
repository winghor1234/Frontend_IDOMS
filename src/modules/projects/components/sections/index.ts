import type { SectionKey } from '../../model/types'
import { BasicSection } from './basic'
import { ContactSection } from './contact'
import { DocumentsSection } from './documents'
import { LegalSection } from './legal'
import { LocationSection } from './location'
import { NotifySection } from './notify'
import { PaymentSection } from './payment'
import type { SectionProps } from './shared'

/** The form of each profile section, in the editor's order. */
export const SECTION_FORMS: Record<
  SectionKey,
  (props: SectionProps) => React.ReactNode
> = {
  basic: BasicSection,
  location: LocationSection,
  contact: ContactSection,
  legal: LegalSection,
  payment: PaymentSection,
  notify: NotifySection,
  documents: DocumentsSection,
}
