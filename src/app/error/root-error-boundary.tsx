import type { ReactNode } from 'react'
import React from 'react'
import { Button } from '@/shared/components/ui/button'

type RootErrorBoundaryState = { readonly error: Error | null }

export class RootErrorBoundary extends React.Component<
  { readonly children: ReactNode },
  RootErrorBoundaryState
> {
  state: RootErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.error('[root-error-boundary]', error)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The app crashed while rendering. Try reloading the page.
        </p>
        <div className="mt-6 flex items-center gap-2">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Button
            variant="outline"
            onClick={() => this.setState({ error: null })}
          >
            Try again
          </Button>
        </div>
      </div>
    )
  }
}
