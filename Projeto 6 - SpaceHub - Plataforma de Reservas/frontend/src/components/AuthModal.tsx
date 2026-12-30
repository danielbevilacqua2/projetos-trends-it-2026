import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { AlertBanner } from './AlertBanner';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('GUEST');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role });
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Autenticação">
      <div className="modal">
        <div className="modal-header">
          <h3>{mode === 'login' ? 'Entrar no SpaceHub' : 'Criar conta no SpaceHub'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Já tenho conta
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Criar conta
          </button>
        </div>

        {error && <AlertBanner type="error" message={error} onClose={() => setError(null)} />}

        <form className="form-stack" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="field">
                <label htmlFor="auth-name">Nome completo</label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Mariana Silva"
                />
              </div>

              <div className="field">
                <label>Perfil de acesso</label>
                <div className="role-selector">
                  <button
                    type="button"
                    className={`role-option ${role === 'GUEST' ? 'selected' : ''}`}
                    onClick={() => setRole('GUEST')}
                  >
                    <strong>Hóspede (GUEST)</strong>
                    <span>Buscar espaços e realizar reservas</span>
                  </button>
                  <button
                    type="button"
                    className={`role-option ${role === 'HOST' ? 'selected' : ''}`}
                    onClick={() => setRole('HOST')}
                  >
                    <strong>Anfitrião (HOST)</strong>
                    <span>Cadastrar e gerenciar seus espaços</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="auth-email">E-mail</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Senha (mínimo 8 caracteres)</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? 'Processando...'
              : mode === 'login'
                ? 'Entrar'
                : 'Concluir cadastro'}
          </button>
        </form>
      </div>
    </div>
  );
}
