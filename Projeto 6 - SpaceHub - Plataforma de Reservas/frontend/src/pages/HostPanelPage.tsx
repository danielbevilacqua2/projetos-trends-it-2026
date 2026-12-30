import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { SpaceCard } from '../components/SpaceCard';
import { SpaceFormModal } from '../components/SpaceFormModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { Space } from '../types';

export function HostPanelPage() {
  const { token, user } = useAuth();
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);

  const loadSpaces = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.listHostSpaces(token);
      setSpaces(res.spaces);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar seus espaços.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSpaces();
  }, [loadSpaces]);

  if (user?.role !== 'HOST') {
    return (
      <main className="container page-section">
        <AlertBanner
          type="error"
          message="Acesso restrito: apenas usuários com perfil Anfitrião (HOST) podem gerenciar espaços."
        />
      </main>
    );
  }

  const handleDelete = async (space: Space) => {
    if (!token) return;
    const confirmed = window.confirm(`Deseja realmente excluir o espaço "${space.title}"?`);
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    try {
      await api.deleteSpace(token, space.id);
      setSuccess(`Espaço "${space.title}" excluído com sucesso.`);
      void loadSpaces();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir o espaço.');
    }
  };

  return (
    <main className="container page-section">
      <div className="section-header">
        <div>
          <h2>Painel do Anfitrião</h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)' }}>
            Gerencie seus espaços publicados. Apenas você pode editar ou excluir seus anúncios.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingSpace(null);
            setModalOpen(true);
          }}
        >
          <Plus size={18} />
          Cadastrar Espaço
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError(null)} />}
      {success && <AlertBanner type="success" message={success} onClose={() => setSuccess(null)} />}

      {loading ? (
        <div className="loading-box">Carregando seus anúncios...</div>
      ) : spaces.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: '0 0 0.5rem', fontWeight: 700, color: 'var(--text)' }}>
            Você ainda não publicou nenhum espaço.
          </p>
          <p style={{ margin: '0 0 1rem' }}>
            Cadastre seu primeiro imóvel, sala ou coworking com foto para começar a receber reservas.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingSpace(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            Publicar primeiro espaço
          </button>
        </div>
      ) : (
        <div className="spaces-grid">
          {spaces.map((space) => (
            <SpaceCard
              key={space.id}
              space={space}
              mode="host"
              onEdit={(chosen) => {
                setEditingSpace(chosen);
                setModalOpen(true);
              }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <SpaceFormModal
          space={editingSpace}
          onClose={() => {
            setModalOpen(false);
            setEditingSpace(null);
          }}
          onSaved={() => {
            setModalOpen(false);
            setSuccess(
              editingSpace
                ? 'Espaço atualizado com sucesso!'
                : 'Espaço publicado e já visível no catálogo!',
            );
            setEditingSpace(null);
            void loadSpaces();
          }}
        />
      )}
    </main>
  );
}
