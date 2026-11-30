/** A role as the member form's picker and live preview need it. */
export type RoleOption = {
  id: string
  name: string
  description?: string | null
  isSystem?: boolean
  memberCount?: number
  permissionCount?: number
}

export type BranchOption = { value: string; label: string }
