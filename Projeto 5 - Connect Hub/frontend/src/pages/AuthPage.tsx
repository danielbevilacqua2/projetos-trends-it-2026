import { ShieldCheck } from 'lucide-react';
import { AuthForm } from '../components/AuthForm';

export function AuthPage() {
  return (
    <main className="auth-layout">
      <section className="auth-hero">
        <div className="brand-badge">
          <ShieldCheck size={20} />
          <span>Connect Hub</span>
        </div>
        <h1>Gerencie sua rede de conexões com segurança de ponta a ponta.</h1>
        <p>
          Autenticação via JWT, senhas protegidas por hash criptográfico e isolamento total dos
          seus dados em banco relacional SQL.
        </p>
      </section>

      <section className="auth-panel">
        <AuthForm />
      </section>
    </main>
  );
}
