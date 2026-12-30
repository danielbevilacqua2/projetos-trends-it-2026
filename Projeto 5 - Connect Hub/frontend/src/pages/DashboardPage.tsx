import { useCallback, useEffect, useState } from 'react';
import { Loader2, LogOut, Plus, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { ContactFormModal } from '../components/ContactFormModal';
import { ContactList } from '../components/ContactList';
import { useAuth } from '../context/AuthContext';
import { ApiError, api } from '../services/api';
import type { Contact, ContactPayload } from '../types';

export function DashboardPage() {
  const { user, token, logout } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const fetchContacts = useCallback(
    async (searchTerm: string) => {
      if (!token) return;
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const { contacts: fetched } = await api.listContacts(token, searchTerm);
        setContacts(fetched);
      } catch (err) {
        if (err instanceof ApiError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Erro ao carregar seus contatos.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchContacts(search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search, fetchContacts]);

  async function handleSaveContact(payload: ContactPayload) {
    if (!token) return;
    setSuccessMessage(null);
    if (editingContact) {
      const { contact } = await api.updateContact(token, editingContact.id, payload);
      setContacts((prev) => prev.map((c) => (c.id === contact.id ? contact : c)));
      setSuccessMessage(`Conexão "${contact.name}" atualizada com sucesso.`);
    } else {
      const { contact } = await api.createContact(token, payload);
      setContacts((prev) => [contact, ...prev]);
      setSuccessMessage(`Conexão "${contact.name}" adicionada com sucesso.`);
    }
  }

  async function handleDeleteContact(contact: Contact) {
    if (!token || deletingId !== null) return;
    setDeletingId(contact.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await api.deleteContact(token, contact.id);
      setContacts((prev) => prev.filter((c) => c.id !== contact.id));
      setSuccessMessage(`Conexão "${contact.name}" removida.`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Não foi possível excluir o contato.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="dashboard-layout">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <ShieldCheck size={22} className="brand-icon" />
            <span>Connect Hub</span>
          </div>

          <div className="user-bar">
            <div className="user-info">
              <span className="user-name">{user?.name}</span>
              <span className="user-email">{user?.email}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => logout()}
            >
              <LogOut size={15} />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="dashboard-header">
          <div>
            <h1>Minhas Conexões</h1>
            <p className="subtitle">
              <Users size={15} aria-hidden="true" />
              <span>
                {contacts.length}{' '}
                {contacts.length === 1 ? 'contato salvo' : 'contatos salvos'} na sua conta
              </span>
            </p>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void fetchContacts(search)}
              disabled={isLoading}
            >
              <RefreshCw size={16} className={isLoading ? 'spin' : ''} />
              Atualizar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingContact(null);
                setIsModalOpen(true);
              }}
            >
              <Plus size={18} />
              Nova conexão
            </button>
          </div>
        </section>

        <section className="search-bar">
          <Search size={18} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar por nome, empresa, e-mail, telefone ou notas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar contatos"
          />
        </section>

        {successMessage && (
          <AlertBanner
            variant="success"
            message={successMessage}
            onDismiss={() => setSuccessMessage(null)}
          />
        )}

        {errorMessage && (
          <AlertBanner
            variant="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        )}

        {isLoading ? (
          <div className="loading-inline" role="status" aria-live="polite">
            <Loader2 size={24} className="spin" />
            <span>Carregando suas conexões...</span>
          </div>
        ) : (
          <ContactList
            contacts={contacts}
            deletingId={deletingId}
            hasSearch={Boolean(search.trim())}
            onEdit={(contact) => {
              setEditingContact(contact);
              setIsModalOpen(true);
            }}
            onDelete={handleDeleteContact}
          />
        )}
      </main>

      <ContactFormModal
        isOpen={isModalOpen}
        editingContact={editingContact}
        onClose={() => {
          setIsModalOpen(false);
          setEditingContact(null);
        }}
        onSubmit={handleSaveContact}
      />
    </div>
  );
}
