import type { ReactNode } from 'react'

type PageContainerProps = {
  title: string
  description: string
  children?: ReactNode
}

export default function PageContainer({
  title,
  description,
  children,
}: PageContainerProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-8 text-right sm:px-6 sm:py-10">
      <section className="w-full max-w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="mb-3 max-w-full break-words text-3xl font-semibold leading-tight text-slate-900">
          {title}
        </h1>
        <p className="text-lg text-slate-600">{description}</p>
        {children}
      </section>
    </main>
  )
}
