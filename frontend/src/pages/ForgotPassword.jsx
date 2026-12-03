import { Link } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'

export default function ForgotPassword() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-cyan-50 text-cyan-700">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">Password recovery is coming soon</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Password reset isn't available yet. If you still know your password, return to sign in.
        </p>
        <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-800">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to sign in
        </Link>
      </section>
    </main>
  )
}
