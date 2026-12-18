'use client'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Button } from '@jain/ui/button'
import type { Address } from '@jain/core'
import { api, useData } from './api'
export const addressText = (a: Address) =>
  [a.recipient, a.street, a.city, a.state, a.pin, a.phone].join(', ')
export function Addresses({ pick }: { pick?: (id: string) => void }) {
  const cache = useQueryClient()
  const [selected, select] = useState('')
  const { data, error } = useData<Address[]>('/addresses')
  const { register, handleSubmit, reset } = useForm<Omit<Address, 'id'>>()
  const change = useMutation({
    mutationFn: async (value: Omit<Address, 'id'> | string) => {
      const result =
        typeof value === 'string'
          ? await api<{ id: string }>('/addresses/' + value, 'DELETE')
          : await api<{ id: string }>('/addresses', 'POST', value)
      await cache.invalidateQueries({ queryKey: ['/addresses'] })
      if (typeof value !== 'string') {
        reset()
        select(result.id)
        pick?.(result.id)
      }
    },
  })
  return (
    <div className="stack">
      {data?.map((a) => (
        <div className="row" key={a.id}>
          {pick ? (
            <label className="row">
              <input
                type="radio"
                name="address"
                checked={selected === a.id}
                onChange={() => {
                  select(a.id)
                  pick(a.id)
                }}
              />
              {addressText(a)}
            </label>
          ) : (
            <>
              <p>{addressText(a)}</p>
              <Button
                variant="secondary"
                disabled={change.isPending}
                onClick={() => change.mutate(a.id)}
              >
                Remove
              </Button>
            </>
          )}
        </div>
      ))}
      <details open={!data?.length}>
        <summary className="cursor-pointer">Add a delivery address</summary>
        <form className="stack mt-4" onSubmit={handleSubmit((values) => change.mutate(values))}>
          <label>
            Recipient
            <input required autoComplete="name" {...register('recipient')} />
          </label>
          <label>
            Phone
            <input
              type="tel"
              pattern="[+]?[0-9]{10,13}"
              required
              autoComplete="tel"
              {...register('phone')}
            />
          </label>
          <label>
            Street address
            <input required minLength={4} autoComplete="street-address" {...register('street')} />
          </label>
          <label>
            City
            <input required {...register('city')} />
          </label>
          <label>
            State
            <input required {...register('state')} />
          </label>
          <label>
            PIN code
            <input
              required
              pattern="[1-9][0-9]{5}"
              inputMode="numeric"
              autoComplete="postal-code"
              {...register('pin')}
            />
          </label>
          <Button disabled={change.isPending}>Save address</Button>
        </form>
      </details>
      {(error || change.error) && <p role="alert">{(error || change.error)?.message}</p>}
    </div>
  )
}
