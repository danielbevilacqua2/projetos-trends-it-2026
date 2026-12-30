import { useState, type FormEvent } from 'react';
import { Loader2, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { AlertBanner } from './AlertBanner';

type AuthMode = 'login' | 'register';

export function AuthForm() {
  const { login, register, sessionNotice, clearSessionNotice } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setFieldErrors({});
    clearSessionNotice();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMessage(null);
    setFieldErrors({});
    clearSessionNotice();

    const localErrors: Record<string, string> = {};
    if (mode === 'register' && name.trim().length < 2) {
      localErrors.name = 'Informe seu nome completo (mínimo 2 caracteres).';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      localErrors.email = 'Informe um endereço de e-mail válido.';
    }
    if (mode === 'register' && password.length < 8) {
      localErrors.password = 'A senha deve ter no mínimo 8 caracteres.';
    } else if (mode === 'login' && !password) {
      localErrors.password = 'Informe sua senha.';
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErrorMessage('Corrija os campos destacados antes de continuar.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.details) {
          setFieldErrors(err.details);
        }
      } else {
        setErrorMessage('Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-tabs" role="tablist" aria-label="Autenticação">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
          onClick={() => switchMode('login')}
          disabled={isSubmitting}
        >
          <LogIn size={16} />
          Entrar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
          onClick={() => switchMode('register')}
          disabled={isSubmitting}
        >
          <UserPlus size={16} />
          Criar conta
        </button>
      </div>

      {sessionNotice && (
        <AlertBanner variant="info" message={sessionNotice} onDismiss={clearSessionNotice} />
      )}

      {errorMessage && (
        <AlertBanner
          variant="error"
          message={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="form-stack">
        {mode === 'register' && (
          <div className="field">
            <label htmlFor="auth-name">Nome completo</label>
            <input
              id="auth-name"
              type="text"
              autoComplete="name"
              placeholder="Ex.: Ana Paula Oliveira"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">E-mail</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            placeholder="voce@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </div>

        <div className="field">
          <label htmlFor="auth-password">Senha</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            placeholder={mode === 'register' ? 'Mínimo de 8 caracteres' : 'Digite sua senha'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="spin" />
              {mode === 'register' ? 'Criando conta...' : 'Autenticando...'}
            </>
          ) : mode === 'register' ? (
            'Criar minha conta'
          ) : (
            'Entrar no Connect Hub'
          )}
        </button>
      </form>
    </div>
  );
}
