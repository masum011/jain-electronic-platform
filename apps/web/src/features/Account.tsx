'use client'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSearchParams } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Button } from '@jain/ui/button'
import type { Profile } from '@jain/core'
import { api, useMe } from './api'
const modes = {
  login: 'Sign in',
  signup: 'Create account',
  retailer: 'Become a Retailer',
  recover: 'Reset password',
  confirm: 'Confirm email',
  password: 'Set password',
}
type Mode = keyof typeof modes
function AuthForm({ mode, token }: { mode: Mode; token: URLSearchParams }) {
  const signup = mode === 'signup' || mode === 'retailer'
  const confirm = mode === 'confirm' || mode === 'password'
  const params = useSearchParams()
  const { register, handleSubmit } = useForm<Record<string, string>>()
  const action = useMutation({
    mutationFn: async (values: Record<string, string>) => {
      const path = confirm ? 'confirm' : signup ? 'signup' : mode
      const data = confirm
        ? { ...values, type: token.get('type'), token_hash: token.get('token_hash') }
        : signup
          ? { ...values, account: mode === 'retailer' ? 'retailer' : 'customer' }
          : values
      await api('/auth/' + path, 'POST', data)
      if (!signup && mode !== 'recover') {
        const next = params.get('next') ?? ''
        location.replace(
          /^\/(shop\/[a-f0-9-]+|cart|checkout|orders|addresses)$/.test(next) ? next : '/account',
        )
      }
    },
  })
  return (
    <section className="wrap narrow content stack">
      <h1>{modes[mode]}</h1>
      {mode === 'retailer' && (
        <p>
          Register your business for wholesale pricing. We’ll review your application separately
          after you sign up.
        </p>
      )}
      {action.isSuccess ? (
        <div className="panel stack">
          <p>
            {mode === 'recover'
              ? 'If an account exists, check your email for a recovery link.'
              : 'Check your inbox to confirm your account, then sign in.'}
          </p>
          <Link href="/account">Sign in</Link>
        </div>
      ) : (
        <form className="panel stack" onSubmit={handleSubmit((v) => action.mutate(v))}>
          {signup && (
            <label>
              Full name
              <input required maxLength={120} {...register('name')} />
            </label>
          )}
          {mode === 'retailer' && (
            <>
              <label>
                Business name
                <input required maxLength={120} {...register('business')} />
              </label>
              <label>
                Phone
                <input type="tel" pattern="[+]?[0-9]{10,13}" required {...register('phone')} />
              </label>
            </>
          )}
          {!confirm && (
            <label>
              Email
              <input type="email" autoComplete="email" required {...register('email')} />
            </label>
          )}
          {mode !== 'recover' && mode !== 'confirm' && (
            <label>
              Password
              <input
                type="password"
                required
                minLength={mode === 'login' ? 1 : 10}
                placeholder={mode === 'login' ? '' : 'At least 10 characters'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                {...register('password')}
              />
            </label>
          )}
          {action.error && <p role="alert">{action.error.message}</p>}
          <Button disabled={action.isPending}>{modes[mode]}</Button>
        </form>
      )}
      {mode === 'login' ? (
        <>
          <div className="row justify-between">
            <Link href="/account?mode=signup">Create account</Link>
            <Link href="/account?mode=recover">Forgot password?</Link>
          </div>
          <Link href="/retailer">Register as a retailer</Link>
        </>
      ) : (
        <Link href="/account">Back to sign in</Link>
      )}
    </section>
  )
}
function ProfileCard({ user }: { user: Profile }) {
  const cache = useQueryClient()
  const logout = useMutation({
    mutationFn: () => api('/auth/logout', 'POST'),
    onSuccess: () => {
      cache.clear()
      location.replace('/')
    },
  })
  const upload = useMutation({
    mutationFn: (file: File) => api('/files/retailer-documents/' + user.id, 'POST', file),
  })
  return (
    <section className="wrap narrow content stack">
      <h1>My account</h1>
      <div className="panel stack">
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        {user.retailers && (
          <>
            <p>
              {user.retailers.business} · Application {user.retailers.status}
            </p>
            <label>
              Business document (PDF, up to 5 MB)
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) upload.mutate(file)
                }}
              />
            </label>
            {upload.isSuccess && 'Document uploaded.'}
          </>
        )}
        <Link href="/orders">Orders & tracking</Link>
        <Link href="/addresses">Delivery addresses</Link>
        <Button variant="secondary" onClick={() => logout.mutate()}>
          Sign out
        </Button>
        {(upload.error || logout.error) && (
          <p role="alert">{(upload.error || logout.error)?.message}</p>
        )}
      </div>
    </section>
  )
}
export function Account({ retailer = false }: { retailer?: boolean }) {
  const params = useSearchParams()
  const me = useMe()
  const [token, set] = useState<URLSearchParams>()
  useEffect(() => {
    function readHash() {
      const hash = new URLSearchParams(location.hash.slice(1))
      set((old) => old ?? hash)
      if (hash.has('token_hash'))
        history.replaceState(history.state, '', location.pathname + location.search)
    }
    readHash()
  }, [])
  if (!token || me.isPending) return <p className="wrap content">Checking account…</p>
  const requested = params.get('mode')
  const mode = token.has('token_hash')
    ? ['invite', 'recovery'].includes(token.get('type') ?? '')
      ? 'password'
      : 'confirm'
    : retailer
      ? 'retailer'
      : requested === 'signup' || requested === 'recover'
        ? requested
        : 'login'
  if (me.data && !token.has('token_hash') && mode !== 'recover')
    return <ProfileCard user={me.data} />
  if (me.error && !token.has('token_hash'))
    return (
      <section className="wrap narrow content stack">
        <p role="alert">{me.error.message}</p>
        <Button onClick={() => api('/auth/logout', 'POST').finally(() => location.reload())}>
          Clear session & retry
        </Button>
      </section>
    )
  return <AuthForm key={mode} mode={mode} token={token} />
}
