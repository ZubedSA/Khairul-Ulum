import { Suspense } from 'react'
import { AuthProvider } from '@/hooks/use-auth'
import { UIProvider } from '@/hooks/use-ui'
import { Toaster } from '@/components/ui/toaster'
import { LoadingBar } from '@/components/ui/loading-bar'

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <UIProvider>
            <AuthProvider>
                <Suspense fallback={null}>
                    <LoadingBar />
                </Suspense>
                {children}
                <Toaster />
            </AuthProvider>
        </UIProvider>
    )
}
