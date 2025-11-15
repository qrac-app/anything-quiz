import { useMemo } from 'react'
import { ClerkProvider, useAuth } from '@clerk/clerk-react'
import { ConvexProviderWithClerk } from 'convex/react-clerk'
import { ConvexReactClient } from 'convex/react'
import type { ReactNode } from 'react'

export function ConvexClerkProvider({ children }: { children: ReactNode }) {
  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  const convexUrl = import.meta.env.VITE_CONVEX_URL

  // Initialize Convex client inside component to avoid SSR issues
  const convex = useMemo(() => {
    if (!convexUrl) {
      console.error('VITE_CONVEX_URL is not defined')
      // Return a dummy client if URL is missing to prevent crashes
      return new ConvexReactClient('https://dummy.convex.cloud')
    }
    return new ConvexReactClient(convexUrl as string)
  }, [convexUrl])

  if (!publishableKey) {
    console.error('VITE_CLERK_PUBLISHABLE_KEY is not defined')
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        {children}
      </ConvexProviderWithClerk>
    </ClerkProvider>
  )
}
