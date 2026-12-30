import { Activity, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import AttentionBanner from './components/AttentionBanner';
import ChartsSection from './components/ChartsSection';
import HeaderBar from './components/HeaderBar';
import PeriodFilterBar from './components/PeriodFilterBar';
import SummaryCards from './components/SummaryCards';
import TransactionForm from './components/TransactionForm';
import TransactionsTable from './components/TransactionsTable';
import { useSmartCashDashboard } from './hooks/useSmartCashDashboard';
import { formatCurrencyBRL } from './utils/formatters';

function App() {
  const toastRef = useRef(null);
  const [showForm, setShowForm] = useState(true);
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const {
    filters,
    pagination,
    categorias,
    movimentacoes,
    totalMovimentacoesFiltradas,
    resumo,
    loading,
    submitting,
    error,
    filterValidationError,
    editingItem,
    setEditingItem,
    updateFilter,
    resetFilters,
    updatePagination,
    refresh,
    criarMovimentacao,
    atualizarMovimentacao,
    excluirMovimentacao,
  } = useSmartCashDashboard();

  const showToast = (severity, summary, detail) => {
    toastRef.current?.show({ severity, summary, detail, life: 4000 });
  };

  const handleToggleForm = () => {
    setShowForm((prev) => !prev);
  };

  const handleStartEdit = (item) => {
    setServerFieldErrors({});
    setEditingItem(item);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setServerFieldErrors({});
    setEditingItem(null);
  };

  const handleSubmitForm = async (payload) => {
    setServerFieldErrors({});
    try {
      if (editingItem) {
        await atualizarMovimentacao(editingItem.id, payload);
        showToast('success', 'Movimentação atualizada', 'Os indicadores e gráficos foram recalculados.');
      } else {
        await criarMovimentacao(payload);
        showToast('success', 'Movimentação registrada', 'Os indicadores e gráficos foram atualizados.');
      }
      return true;
    } catch (err) {
      setServerFieldErrors(err?.fieldErrors ?? {});
      showToast('error', 'Erro ao salvar', err?.message || 'Não foi possível salvar a movimentação.');
      return false;
    }
  };

  const handleRequestDelete = (item) => {
    confirmDialog({
      header: 'Confirmar exclusão',
      message: `Deseja realmente excluir "${item.descricao}" (${formatCurrencyBRL(item.valor)})? Esta ação recalculará todos os indicadores do dashboard.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Excluir',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          await excluirMovimentacao(item.id);
          showToast('success', 'Movimentação excluída', 'Os totais e gráficos foram atualizados.');
        } catch (err) {
          showToast('error', 'Erro ao excluir', err?.message || 'Não foi possível excluir a movimentação.');
        }
      },
    });
  };

  return (
    <>
      <Toast ref={toastRef} />
      <ConfirmDialog />

      <div className="sc-page">
        <HeaderBar showForm={showForm} onToggleForm={handleToggleForm} />

        <main className="sc-shell">
          {error && (
            <section
              aria-label="Erro de comunicação com o servidor"
              aria-live="assertive"
              className="sc-error-banner"
            >
              <Message
                severity="error"
                className="sc-attention-message"
                content={
                  <div className="sc-error-banner-content">
                    <span>{error}</span>
                    <Button
                      type="button"
                      label="Tentar novamente"
                      icon="pi pi-refresh"
                      size="small"
                      severity="danger"
                      outlined
                      onClick={refresh}
                    />
                  </div>
                }
              />
            </section>
          )}

          <PeriodFilterBar
            filters={filters}
            categorias={categorias}
            onFilterChange={updateFilter}
            onResetFilters={resetFilters}
            validationError={filterValidationError}
          />

          <Activity mode={showForm ? 'visible' : 'hidden'}>
            <TransactionForm
              categorias={categorias}
              editingItem={editingItem}
              submitting={submitting}
              serverErrors={serverFieldErrors}
              onSubmit={handleSubmitForm}
              onCancelEdit={handleCancelEdit}
            />
          </Activity>

          <AttentionBanner pontoAtencao={resumo?.pontoAtencao ?? null} loading={loading} />

          <SummaryCards resumo={resumo} loading={loading} />

          <ChartsSection
            despesasPorCategoria={resumo?.despesasPorCategoria ?? []}
            evolucaoMensal={resumo?.evolucaoMensal ?? []}
            loading={loading}
          />

          <TransactionsTable
            movimentacoes={movimentacoes}
            totalRecords={totalMovimentacoesFiltradas}
            pagination={pagination}
            loading={loading}
            submitting={submitting}
            onPageChange={updatePagination}
            onEdit={handleStartEdit}
            onDelete={handleRequestDelete}
          />
        </main>
      </div>
    </>
  );
}

export default App;
