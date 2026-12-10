import { InfiniteCombobox } from '@/shared/components/ui/infinite-combobox'
import { projectsApi } from '../api/client'

const PAGE = 20

interface Option {
  id: string
  label: string
}

const optionOf = (p: {
  id: string
  code: string
  company: { name: string; tin: string }
}): Option => ({
  id: p.id,
  label: `${p.company.name} · ${p.code} · TIN ${p.company.tin}`,
})

/** Search an ACTIVE business (name, TIN or code) — e.g. the one an obligation is for. */
export function ProjectPicker({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value: string
  onChange: (projectId: string) => void
  placeholder: string
  disabled?: boolean
}) {
  return (
    <InfiniteCombobox<Option>
      queryKey={['projects', 'picker', 'ACTIVE']}
      queryFn={async ({ search, pageParam }) => {
        const res = await projectsApi.list({
          status: 'ACTIVE',
          q: search.trim() || undefined,
          limit: PAGE,
          offset: (pageParam - 1) * PAGE,
        })
        return {
          items: res.items.map(optionOf),
          nextPage: pageParam * PAGE < res.total ? pageParam + 1 : null,
        }
      }}
      preloadQueryFn={async (id) => optionOf(await projectsApi.get(id))}
      getLabel={(o) => o.label}
      getValue={(o) => o.id}
      value={value}
      onValueChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
    />
  )
}
