import { useState, type FormEvent, type ReactNode } from 'react'
import { KeyRound, QrCode, ShieldCheck } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { AuthSession } from './useAuthSession'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'

interface Props {
  session: AuthSession
  title: string
  subtitle: string
  onSuccess: () => void
  footer?: ReactNode
}

type Step = 'credentials' | 'mfa' | 'setup' | 'recovery'

export function LoginForm({ session, title, subtitle, onSuccess, footer }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<Step>('credentials')

  async function submitCredentials(event: FormEvent) {
    event.preventDefault()
    try {
      const outcome = await session.login(email, password)
      if (outcome === 'success') {
        onSuccess()
        return
      }
      setStep(outcome === 'setup' ? 'setup' : 'mfa')
    } catch {
      // El mensaje se muestra desde session.error.
    }
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault()
    try {
      const outcome = await session.verifyCode(code)
      setCode('')
      if (outcome === 'setup') {
        setStep('setup')
      } else if (session.recoveryCodes.length > 0) {
        setStep('recovery')
      } else {
        onSuccess()
      }
    } catch {
      // El mensaje se muestra desde session.error.
    }
  }

  return (
    <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-card">
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-900 text-sm font-bold text-white">
          NX
        </span>
        <div>
          <p className="text-xs uppercase tracking-widest text-navy-400">NEXO</p>
          <h1 className="text-xl font-bold text-navy-900">{title}</h1>
        </div>
      </div>
      <p className="mb-6 text-sm text-navy-500">{subtitle}</p>

      {step === 'credentials' ? (
        <form className="space-y-4" onSubmit={submitCredentials}>
          <Input
            label="Correo"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Input
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {session.error ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{session.error}</p>
          ) : null}
          <Button type="submit" className="w-full" loading={session.isLoading}>
            Entrar
          </Button>
        </form>
      ) : null}

      {step === 'setup' && session.setup ? (
        <form className="space-y-4" onSubmit={submitCode}>
          <div className="flex items-center gap-2 rounded-md bg-plaza-50 p-3 text-sm text-plaza-800">
            <QrCode className="h-4 w-4" aria-hidden />
            Configura tu segundo factor para continuar.
          </div>
          <div className="mx-auto w-fit rounded-lg border border-navy-100 bg-white p-3">
            <QRCodeSVG
              value={session.setup.otpauth_uri}
              size={168}
              level="M"
              marginSize={1}
              title="Código QR para configurar TOTP"
            />
          </div>
          <p className="text-center text-xs text-navy-400">
            Clave manual: <code className="text-navy-700">{session.setup.secret}</code>
          </p>
          <Input
            label="Código de 6 dígitos"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          {session.error ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{session.error}</p>
          ) : null}
          <Button type="submit" className="w-full" loading={session.isLoading}>
            Activar y entrar
          </Button>
        </form>
      ) : null}

      {step === 'mfa' ? (
        <form className="space-y-4" onSubmit={submitCode}>
          <div className="flex items-center gap-2 rounded-md bg-accent-50 p-3 text-sm text-accent-800">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Introduce el código de tu aplicación autenticadora.
          </div>
          <Input
            label="Código de 6 dígitos"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          {session.error ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{session.error}</p>
          ) : null}
          <Button type="submit" className="w-full" loading={session.isLoading}>
            Verificar
          </Button>
        </form>
      ) : null}

      {step === 'recovery' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
            <KeyRound className="h-4 w-4" aria-hidden />
            Guarda estos códigos de recuperación. No se volverán a mostrar.
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-navy-100 bg-navy-50 p-4 font-mono text-sm text-navy-800">
            {session.recoveryCodes.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <Button type="button" className="w-full" onClick={onSuccess}>
            Continuar
          </Button>
        </div>
      ) : null}

      {footer ? <div className="mt-6 border-t border-navy-100 pt-4">{footer}</div> : null}
    </section>
  )
}
