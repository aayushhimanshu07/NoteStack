import { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

const ICONS = {
  success: (
    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
  error: (
    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  warning: (
    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M12 3l9 16H3L12 3z" />
    </svg>
  ),
  info: (
    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z" />
    </svg>
  ),
}

const BORDER = {
  success: 'var(--gradient-success)',
  error: 'linear-gradient(180deg, #ef4444, #f87171)',
  warning: 'var(--gradient-accent)',
  info: 'var(--gradient-primary)',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3000)
  }, [])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-20 md:bottom-6 left-1/2 md:left-auto md:right-6 -translate-x-1/2 md:translate-x-0 z-[100] flex flex-col gap-2 pointer-events-none w-[min(100%-2rem,22rem)]">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismiss(t.id)}
            className="animate-toast pointer-events-auto relative overflow-hidden rounded-xl border border-border bg-bg shadow-card cursor-pointer"
          >
            <div
              className="absolute left-0 top-0 bottom-0 w-1"
              style={{ background: BORDER[t.type] || BORDER.info }}
            />
            <div className="flex items-start gap-3 pl-4 pr-4 py-3">
              <span
                className={
                  t.type === 'success'
                    ? 'text-success'
                    : t.type === 'error'
                      ? 'text-error'
                      : t.type === 'warning'
                        ? 'text-warning'
                        : 'text-primary'
                }
              >
                {ICONS[t.type] || ICONS.info}
              </span>
              <p className="text-sm font-medium text-text-primary m-0 flex-1 pt-0.5">{t.message}</p>
            </div>
            <div className="h-0.5 bg-surface">
              <div
                className="h-full"
                style={{
                  background: BORDER[t.type] || BORDER.info,
                  animation: 'toastTimer 3s linear forwards',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
