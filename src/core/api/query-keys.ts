export const moduleKey = <const T extends string>(name: T) =>
  [name, 'modules'] as const

const branchesRoot = ['branches'] as const

export const queryKeys = {
  me: () => ['me'] as const,
  organizations: () => ['organizations'] as const,
  organization: (id: string) => ['organizations', id] as const,
  users: (orgId: string) => ['users', orgId] as const,
  user: (orgId: string, id: string) => ['users', orgId, id] as const,
  roles: () => ['roles'] as const,
  role: (id: string) => ['roles', id] as const,
  permissions: () => ['roles', 'permissions'] as const,
  /** The whole branches subtree, for every org — what a Trash restore invalidates. */
  branchesAll: () => branchesRoot,
  branches: (orgId: string) => [...branchesRoot, orgId] as const,
  branch: (orgId: string, id: string) => [...branchesRoot, orgId, id] as const,
  settings: (orgId: string) => ['settings', orgId] as const,
  files: (orgId: string) => ['files', orgId] as const,
  notifications: (userId: string) => ['notifications', userId] as const,
  auditLogs: (orgId: string) => ['auditLogs', orgId] as const,
} as const
