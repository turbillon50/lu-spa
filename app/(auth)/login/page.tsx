'use client'
import { useState } from 'react'
import Link from 'next/link'
import { BrandEmblem } from '../../components/BrandEmblem'
import { useRouter } from 'next/navigation'
import { useSignIn } from '@clerk/nextjs'
import { GoogleButton, OrDivider, PasskeyButton } from '../../components/GoogleButton'

const CLERK_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

function ClerkForm() {
  const { signIn } = useSignIn()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleGoogle = async () => {
    if (!signIn) return
    setGoogleLoading(true)
    try {
      await signIn.sso({
        strategy: 'oauth_google',
        redirectUrl: '/home',
        redirectCallbackUrl: '/sso-callback',
      })
    } catch {
      setGoogleLoading(false)
    }
  }

  const [passkeyLoading, setPasskeyLoading] = useState(false)

  const handlePasskey = async () => {
    if (!signIn) return
    setError('')
    setPasskeyLoading(true)
    try {
      const { error: passkeyError } = await signIn.passkey({ flow: 'discoverable' })
      if (passkeyError) {
        setError('No se pudo verificar el passkey. Intenta de nuevo.')
        setPasskeyLoading(false)
        return
      }
      if (signIn.status === 'complete') {
        await signIn.finalize()
        router.replace('/home')
      } else {
        setPasskeyLoading(false)
      }
    } catch {
      setError('No se pudo verificar el passkey. Intenta de nuevo.')
      setPasskeyLoading(false)
    }
  }

  const [step, setStep] = useState<'credentials' | 'code'>('credentials')
  const [code, setCode] = useState('')
  const [codeVia, setCodeVia] = useState<'email' | 'phone' | 'totp'>('email')

  const errorText = (err: unknown) => {
    const e = err as { code?: string; message?: string; longMessage?: string; errors?: { code?: string; message?: string; longMessage?: string }[] } | null
    const first = e?.errors?.[0] || e
    const c = first?.code || ''
    if (c.includes('password_incorrect')) return 'La contraseña no coincide. Revísala o entra con Google.'
    if (c.includes('identifier_not_found')) return 'No encontramos una cuenta con ese correo. Puedes crear una.'
    if (c.includes('code_incorrect')) return 'El código no es correcto. Revisa tu correo e intenta de nuevo.'
    if (c.includes('too_many') || c.includes('rate_limit')) return 'Demasiados intentos. Espera un minuto e intenta de nuevo.'
    return first?.longMessage || first?.message || 'No pudimos iniciar sesión. Intenta de nuevo.'
  }

  const finish = async () => {
    const { error: finalizeError } = await signIn.finalize()
    if (finalizeError) { setError(errorText(finalizeError)); return }
    const back = new URLSearchParams(window.location.search).get('redirect_url')
    router.replace(back && back.startsWith('/') && !back.startsWith('//') ? back : '/home')
  }

  // Después de la contraseña Clerk puede pedir un código (dispositivo nuevo o 2 pasos).
  const continueByStatus = async () => {
    const status = signIn.status
    if (status === 'complete') return finish()
    if (status === 'needs_client_trust' || status === 'needs_second_factor') {
      const factors = (signIn.supportedSecondFactors || []).map((f) => f.strategy)
      if (factors.includes('email_code')) {
        const { error: sendError } = await signIn.mfa.sendEmailCode()
        if (sendError) { setError(errorText(sendError)); return }
        setCodeVia('email')
      } else if (factors.includes('phone_code')) {
        const { error: sendError } = await signIn.mfa.sendPhoneCode()
        if (sendError) { setError(errorText(sendError)); return }
        setCodeVia('phone')
      } else if (factors.includes('totp')) {
        setCodeVia('totp')
      } else {
        setError('Tu cuenta pide una verificación que aún no está disponible aquí. Entra con Google.')
        return
      }
      setStep('code')
      return
    }
    if (status === 'needs_new_password') { setError('Tu contraseña debe actualizarse. Por ahora entra con Google o con tu passkey.'); return }
    setError('No pudimos completar el acceso. Intenta de nuevo o entra con Google.')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signIn || loading) return
    setError('')
    setLoading(true)
    try {
      const { error: pwError } = await signIn.password({ identifier: email.trim(), password })
      if (pwError) { setError(errorText(pwError)); return }
      await continueByStatus()
    } catch (err: unknown) {
      setError(errorText(err))
    } finally {
      setLoading(false)
    }
  }

  const handleCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signIn || loading) return
    setError('')
    setLoading(true)
    try {
      const clean = code.replace(/\s/g, '')
      const { error: codeError } = codeVia === 'email'
        ? await signIn.mfa.verifyEmailCode({ code: clean })
        : codeVia === 'phone'
          ? await signIn.mfa.verifyPhoneCode({ code: clean })
          : await signIn.mfa.verifyTOTP({ code: clean })
      if (codeError) { setError(errorText(codeError)); return }
      if (signIn.status === 'complete') await finish()
      else await continueByStatus()
    } catch (err: unknown) {
      setError(errorText(err))
    } finally {
      setLoading(false)
    }
  }

  if (step === 'code') {
    return (
      <form onSubmit={handleCode} style={{ width: '100%' }}>
        <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 14, color: 'var(--espresso)', lineHeight: 1.6, marginBottom: 18 }}>
          {codeVia === 'email' ? `Te mandamos un código a ${email}. Escríbelo para confirmar que eres tú.` : codeVia === 'phone' ? 'Te mandamos un código por mensaje. Escríbelo para confirmar que eres tú.' : 'Escribe el código de tu app de autenticación.'}
        </p>
        <label style={{ display: 'block', marginBottom: 20 }}>
          <span style={labelStyle}>Código de verificación</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" required
            className="input-lucienne" style={{ ...inputStyle, letterSpacing: '0.3em', fontSize: 18 }} placeholder="000000" />
        </label>
        {error && <p role="alert" style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: '#A3392B', marginBottom: 16 }}>{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary" style={primaryBtnStyle(loading)}>
          {loading ? 'Verificando...' : 'Confirmar código'}
        </button>
        <button type="button" onClick={() => { setStep('credentials'); setCode(''); setError('') }}
          style={{ display: 'block', margin: '14px auto 0', background: 'none', border: 'none', color: 'var(--cocoa)', fontFamily: 'var(--font-montserrat)', fontSize: 13, cursor: 'pointer', minHeight: 44 }}>
          ← Volver
        </button>
      </form>
    )
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Google y Passkey van primero: son mas rapidos y le dan mas confianza
          a una clienta que regresa que llenar un formulario de contrasena. */}
      <GoogleButton onClick={handleGoogle} loading={googleLoading} />
      <div style={{ height: 10 }} />
      <PasskeyButton onClick={handlePasskey} loading={passkeyLoading} />

      <OrDivider label="o con tu correo" />

      <form onSubmit={handleSubmit} style={{ width: '100%' }}>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="login-email" style={labelStyle}>Correo electrónico</label>
          <input
            id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            required autoComplete="email" className="input-lucienne" style={inputStyle}
            placeholder="tu@correo.com"
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label htmlFor="login-password" style={labelStyle}>Contraseña</label>
          <input
            id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            required autoComplete="current-password" className="input-lucienne" style={inputStyle}
            placeholder="••••••••"
          />
        </div>
        {error && <p role="alert" style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: '#A3392B', marginBottom: 16 }}>{error}</p>}
        <div id="clerk-captcha" style={{ marginBottom: 12 }} />
        <button type="submit" disabled={loading} className="btn-primary" style={primaryBtnStyle(loading)}>
          {loading ? 'Ingresando...' : 'Iniciar sesión'}
        </button>
      </form>

    </div>
  )
}

function AuthUnavailable() {
  return (
    <div style={{ width: '100%', textAlign: 'center' }}>
      <p style={{ fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--taupe)', lineHeight: 1.75, marginBottom: 22 }}>
        El acceso a cuentas no está disponible en este momento.
      </p>
      <Link href="/home" style={{ color: 'var(--gold)', fontFamily: 'var(--font-montserrat)', fontSize: 13 }}>
        Volver al inicio
      </Link>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontFamily: 'var(--font-montserrat)',
  fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase',
  color: 'var(--cocoa)', marginBottom: 8, fontWeight: 500,
}
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '14px 16px', borderRadius: 12,
  border: '1px solid rgba(196,160,140,0.25)',
  background: 'rgba(255,255,255,0.6)',
  fontFamily: 'var(--font-montserrat)', fontSize: 16, minHeight: 48,
  color: 'var(--espresso)', boxSizing: 'border-box',
}
const primaryBtnStyle = (disabled: boolean): React.CSSProperties => ({
  width: '100%', padding: '15px', borderRadius: 28,
  border: 'none', cursor: disabled ? 'not-allowed' : 'pointer',
  background: disabled ? 'rgba(224,117,96,0.5)' : '#E07560',
  color: '#FEFCF8', fontFamily: 'var(--font-montserrat)',
  fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 600,
})
export default function LoginPage() {
  return (
    <div style={{
      minHeight: '100dvh',
      background: 'linear-gradient(160deg, #FAF5F0 0%, #F6EBE4 100%)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '40px 24px',
    }}>
      <Link href="/splash" style={{ display: 'block', marginBottom: 32, textDecoration: 'none' }}>
        <BrandEmblem size={112} priority glow="strong" />
      </Link>

      <h1 style={{
        fontFamily: 'var(--font-cormorant)', fontSize: 36, fontWeight: 300,
        color: 'var(--espresso)', textAlign: 'center', marginBottom: 6, letterSpacing: '-0.01em',
      }}>
        Bienvenida de regreso
      </h1>
      <p style={{ fontFamily: 'var(--font-pinyon)', fontSize: 22, color: 'var(--cocoa)', textAlign: 'center', marginBottom: 36 }}>
        The Lucienne Experience
      </p>

      <div style={{
        width: '100%', maxWidth: 420,
        background: 'rgba(255,255,255,0.72)', borderRadius: 20, padding: '32px 28px',
        border: '1px solid rgba(201,160,140,0.18)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 8px 40px rgba(44,31,23,0.08)',
      }}>
        {CLERK_KEY ? <ClerkForm /> : <AuthUnavailable />}
      </div>

      {CLERK_KEY && (
        <p style={{ marginTop: 24, fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--taupe)', textAlign: 'center' }}>
          ¿Primera vez?{' '}
          <Link href="/register" style={{ color: 'var(--gold-deep)', textDecoration: 'none', fontWeight: 600 }}>
            Crea tu cuenta
          </Link>
        </p>
      )}
      <Link href="/home" style={{ marginTop: 14, fontFamily: 'var(--font-montserrat)', fontSize: 13, color: 'var(--cocoa)', textDecoration: 'underline', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
        Seguir sin cuenta
      </Link>

    </div>
  )
}
