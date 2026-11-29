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
    <section className="w-full max-w-md border border-line bg-surface p-8">
      <div className="mb-6">
        <p className="micro">NEXO</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink-900">{title}</h1>
      </div>
      <p className="mb-6 text-[13px] text-ink-500">{subtitle}</p>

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
            <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{session.error}</p>
          ) : null}
          <Button type="submit" className="w-full" loading={session.isLoading}>
            Entrar
          </Button>
        </form>
      ) : null}

      {step === 'setup' && session.setup ? (
        <form className="space-y-4" onSubmit={submitCode}>
          <div className="flex items-center gap-2 border border-success/30 bg-success/10 p-3 text-[13px] text-success">
            <QrCode className="h-4 w-4" aria-hidden />
            Configura tu segundo factor para continuar.
          </div>
          <div className="mx-auto w-fit border border-line bg-surface p-3">
            <QRCodeSVG
              value={session.setup.otpauth_uri}
              size={168}
              level="M"
              marginSize={1}
              title="Código QR para configurar TOTP"
            />
          </div>
          <p className="text-center text-[11px] text-ink-400">
            Clave manual: <code className="text-ink-700">{session.setup.secret}</code>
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
            <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{session.error}</p>
          ) : null}
          <Button type="submit" className="w-full" loading={session.isLoading}>
            Activar y entrar
          </Button>
        </form>
      ) : null}

      {step === 'mfa' ? (
        <form className="space-y-4" onSubmit={submitCode}>
          <div className="flex items-center gap-2 border border-info/30 bg-info/10 p-3 text-[13px] text-info">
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
            <p className="border border-danger/30 bg-danger/5 p-3 text-[13px] text-danger">{session.error}</p>
          ) : null}
          <Button type="submit" className="w-full" loading={session.isLoading}>
            Verificar
          </Button>
        </form>
      ) : null}

      {step === 'recovery' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border border-warning/30 bg-warning/10 p-3 text-[13px] text-warning">
            <KeyRound className="h-4 w-4" aria-hidden />
            Guarda estos códigos de recuperación. No se volverán a mostrar.
          </div>
          <div className="grid grid-cols-2 gap-2 border border-line bg-ink-50 p-4 font-mono text-[12px] text-ink-800">
            {session.recoveryCodes.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <Button type="button" className="w-full" onClick={onSuccess}>
            Continuar
          </Button>
        </div>
      ) : null}

      {footer ? <div className="mt-6 border-t border-line pt-4">{footer}</div> : null}
    </section>
  )
}
