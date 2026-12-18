import { useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Button } from '@jain/ui/button'
import { api, read, useAction } from './api'
export function Modal({
  label,
  title = label,
  children,
}: {
  label: string
  title?: string
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, set] = useState(false)
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          set(true)
          dialog.current?.showModal()
        }}
      >
        {label}
      </Button>
      <dialog ref={dialog} aria-label={title} onClose={() => set(false)}>
        <header className="row justify-between">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </header>
        {open && children}
      </dialog>
    </>
  )
}
export function Save({
  path,
  method = 'POST',
  children,
  transform = (v) => v,
  label = 'Save',
  close = true,
}: {
  path: string
  method?: string
  children: ReactNode
  transform?: (v: Record<string, string>) => unknown
  label?: string
  close?: boolean
}) {
  const action = useAction()
  const [problem, set] = useState('')
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        set('')
        try {
          const body = transform(read(form))
          action.mutate(
            { path, method, body: method === 'DELETE' ? undefined : body },
            {
              onSuccess: () => {
                if (close) form.closest('dialog')?.close()
                else form.reset()
              },
            },
          )
        } catch {
          set('Check the supplied values. Specifications must be a JSON object.')
        }
      }}
    >
      {children}
      {(problem || action.error) && <p role="alert">{problem || action.error?.message}</p>}
      <Button disabled={action.isPending}>{action.isPending ? 'Saving…' : label}</Button>
      {!close && action.isSuccess && <p role="status">Saved</p>}
    </form>
  )
}
export function Confirm({
  label,
  path,
  method = 'PATCH',
  body,
  children,
}: {
  label: string
  path: string
  method?: string
  body?: object
  children?: ReactNode
}) {
  return (
    <Modal label={label}>
      <Save path={path} method={method} transform={(v) => ({ ...v, ...body })} label="Confirm">
        <p>Confirm this action for the selected record?</p>
        {children}
      </Save>
    </Modal>
  )
}
export function Pages({
  page,
  set,
  total,
  size = 12,
}: {
  page: number
  set: (v: number) => void
  total: number
  size?: number
}) {
  return (
    <div className="row justify-end">
      <span>
        {total} results · Page {page}
      </span>
      <button aria-label="Previous" disabled={page === 1} onClick={() => set(page - 1)}>
        <ChevronLeft />
      </button>
      <button aria-label="Next" disabled={page * size >= total} onClick={() => set(page + 1)}>
        <ChevronRight />
      </button>
    </div>
  )
}
export function Upload({ path, image = false }: { path: string; image?: boolean }) {
  const action = useAction()
  return (
    <label>
      {image ? 'Upload product image' : 'Upload PDF'}
      <input
        type="file"
        accept={image ? 'image/jpeg,image/png,image/webp,image/avif' : 'application/pdf'}
        disabled={action.isPending}
        onChange={(e) => {
          const body = e.target.files?.[0]
          if (body) action.mutate({ path, body })
        }}
      />
      {action.error && <span role="alert">{action.error.message}</span>}
      {action.isSuccess && 'Uploaded'}
    </label>
  )
}
export function Download({ path }: { path: string }) {
  const [error, set] = useState('')
  return (
    <>
      <Button
        variant="secondary"
        onClick={async () => {
          try {
            location.assign(await api<string>(path))
          } catch {
            set('File unavailable.')
          }
        }}
      >
        Download PDF
      </Button>
      {error}
    </>
  )
}
