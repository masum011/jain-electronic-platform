import { lazy, Suspense, useState } from 'react'
import { QueryClientProvider, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Store,
  Tags,
  Users,
  Layers,
} from 'lucide-react'
import { Button } from '@jain/ui/button'
import type { Profile } from '@jain/core'
import { api, cache, useData } from './api'
import productionOrigins from '@jain/core/production'
const Workspace = lazy(() => import('./Workspace'))
const sections = {
  Overview: LayoutDashboard,
  Products: Package,
  Categories: Layers,
  Brands: Tags,
  Inventory: Boxes,
  Orders: ClipboardList,
  Retailers: Store,
  Customers: Users,
}
function Access() {
  const user = useData<Profile | null>('/me')
  const [section, set] = useState('Overview')
  const { register, handleSubmit } = useForm<{ email: string; password: string }>()
  const login = useMutation({
    mutationFn: (body: { email: string; password: string }) =>
      api<Profile>('/auth/login', 'POST', body),
    onSuccess: (data) => {
      cache.clear()
      cache.setQueryData(['/me'], data)
      location.reload()
    },
  })
  const logout = async () => {
    await api('/auth/logout', 'POST')
    cache.clear()
    location.reload()
  }
  const logo = <img src="/JE-logo.svg" alt="Jain Electronics" width="135" height="52" />
  if (user.isPending) return <p className="p-10">Checking access…</p>
  if (!user.data || user.data.role !== 'admin')
    return (
      <main className="gate">
        <div className="stack">
          {logo}
          <form className="panel stack" onSubmit={handleSubmit((values) => login.mutate(values))}>
            <h1>Admin sign in</h1>
            {user.data ? (
              <>
                <p role="alert">An admin account is required.</p>
                <Button type="button" onClick={logout}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <label>
                  Email
                  <input
                    autoComplete="username"
                    type="email"
                    {...register('email', { required: true })}
                  />
                </label>
                <label>
                  Password
                  <input
                    autoComplete="current-password"
                    type="password"
                    {...register('password', { required: true })}
                  />
                </label>
                {(login.error || user.error) && (
                  <p role="alert">{(login.error || user.error)?.message}</p>
                )}
                <Button disabled={login.isPending}>Sign in</Button>
                <a
                  href={
                    (import.meta.env.VITE_WEB_ORIGIN || (import.meta.env.DEV ? 'http://localhost:3000' : productionOrigins.web)) +
                    '/account?mode=recover'
                  }
                >
                  Forgot password?
                </a>
              </>
            )}
          </form>
        </div>
      </main>
    )
  return (
    <div className="shell">
      <aside>
        {logo}
        <nav>
          {Object.entries(sections).map(([label, Icon]) => (
            <button
              key={label}
              aria-current={section === label ? 'page' : undefined}
              onClick={() => set(label)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <button onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </aside>
      <main>
        <header className="row justify-between">
          <h1>{section}</h1>
          <span>{user.data.name} · Admin</span>
        </header>
        <Suspense fallback="Loading…">
          <Workspace key={section} section={section} />
        </Suspense>
      </main>
    </div>
  )
}
export default function App() {
  return (
    <QueryClientProvider client={cache}>
      <Access />
    </QueryClientProvider>
  )
}
