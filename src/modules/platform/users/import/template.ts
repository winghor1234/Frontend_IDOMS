import { downloadTemplate, type TemplateSpec } from '@/shared/import'

/**
 * Template spec — headers match the parser's expected columns ([[parseWorkbook]]).
 *
 * Exported so the failed-rows export can re-emit the operator's failures in exactly this shape;
 * building it from anything else would drift out of sync and fail the re-upload on unknown headers.
 */
export const USER_TEMPLATE_SPEC: TemplateSpec = {
  sheetName: 'Users',
  fileName: 'users-template.xlsx',
  columns: [
    {
      key: 'email',
      header: 'email',
      required: true,
      note: 'The person’s email address. This is the key: a new address is invited, an address that is already a member of this organization is UPDATED with the cells you fill in.',
    },
    {
      key: 'name',
      header: 'name',
      note: 'Full name (up to 120 characters). On a new member it is ignored if the address already has a NAFRI account from another organization — that account keeps its own name. On an existing member a different name renames them.',
    },
    {
      key: 'role',
      header: 'role',
      required: true,
      note: 'Role NAME, e.g. "Manager" or "Member". Must match one of your roles exactly. Your own roles win over a built-in role of the same name. Required for a new member; blank keeps an existing member’s role. The owner’s role and your own cannot be changed here.',
    },
    {
      key: 'staff_id',
      header: 'staff_id',
      note: 'Your own staff number, if you use one (up to 120 characters). Format this column as TEXT so a leading zero is not lost.',
    },
    {
      key: 'staff_title',
      header: 'staff_title',
      note: 'Job title shown on the staff record, e.g. "Coordinator" (up to 120 characters).',
    },
    {
      key: 'staff_note',
      header: 'staff_note',
      note: 'Free note on the staff record (up to 500 characters).',
    },
    {
      key: 'barcode',
      header: 'barcode',
      note: 'The staff badge barcode a clock-in scanner reads (up to 64 characters). Leave blank to keep the existing one, or to have one generated for a new member. Changing it needs the staff barcode permission.',
    },
  ],
  exampleRows: [
    {
      email: 'noy@example.la',
      name: 'Noy Souk',
      role: 'Member',
      staff_id: 'S-014',
      staff_title: 'Coordinator',
      staff_note: 'Weekends only',
      barcode: '',
    },
    {
      email: 'kham@example.la',
      name: 'Kham Vong',
      role: 'Manager',
      staff_id: '',
      staff_title: 'Team lead',
      staff_note: '',
      barcode: '',
    },
  ],
  instructions: [
    'Fill in one person per row beneath the header. Do not rename or reorder the header row.',
    'email is the key. A new address is invited; an address that is already a member of this organization is updated with the cells you fill in — a blank cell keeps what is already saved. Rows sharing an address with an earlier row are rejected as duplicates.',
    'role is matched by NAME against what already exists in your organization; an unknown name fails that row. Create the role first, then import.',
    'Every NEW person is created as PENDING. By default no email is sent — you choose whether to send the invitations on the review step, and you can always send them later from the Users list.',
    'Each new person uses one seat toward the user limit as soon as they are created, whether or not you send their invitation. If the file needs more seats than are left, the rows past the limit are flagged before anything is saved. Updating an existing member uses no seat.',
  ],
}

/** Generate the users `.xlsx` template in the browser and download it. */
export function downloadUserTemplate(): Promise<void> {
  return downloadTemplate(USER_TEMPLATE_SPEC)
}
