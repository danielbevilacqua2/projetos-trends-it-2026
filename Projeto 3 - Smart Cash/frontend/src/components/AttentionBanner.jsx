import { Message } from 'primereact/message';

const SEVERITY_MAP = {
  CRITICO: 'error',
  ATENCAO: 'warn',
  INFO: 'info',
  NEUTRO: 'secondary',
};

function AttentionBanner({ pontoAtencao, loading = false }) {
  if (loading && !pontoAtencao) {
    return (
      <section aria-label="Principal ponto de atenção" aria-live="polite" className="sc-attention-section">
        <Message
          severity="info"
          className="sc-attention-message"
          content={
            <div className="sc-attention-content">
              <strong>Atualizando diagnóstico:</strong> <span>calculando indicadores do período selecionado...</span>
            </div>
          }
        />
      </section>
    );
  }

  const nivel = pontoAtencao?.nivel ?? 'NEUTRO';
  const titulo = pontoAtencao?.titulo ?? 'Sem despesas no período';
  const mensagem = pontoAtencao?.mensagem ?? 'Nenhuma despesa registrada no período selecionado.';

  return (
    <section aria-label="Principal ponto de atenção" aria-live="polite" className="sc-attention-section">
      <Message
        severity={SEVERITY_MAP[nivel] ?? 'info'}
        className="sc-attention-message"
        content={
          <div className="sc-attention-content">
            <strong>{titulo}:</strong> <span>{mensagem}</span>
          </div>
        }
      />
    </section>
  );
}

export default AttentionBanner;
