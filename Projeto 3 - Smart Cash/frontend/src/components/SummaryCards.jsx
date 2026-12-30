import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import {
  formatCurrencyBRL,
  formatSignedCurrencyBRL,
  formatSignedPercentageBR,
} from '../utils/formatters';

const TREND_TAG_MAP = {
  MELHORA: { label: 'Melhorando', severity: 'success', icon: 'pi pi-arrow-up-right' },
  PIORA: { label: 'Piorando', severity: 'danger', icon: 'pi pi-arrow-down-right' },
  ESTAVEL: { label: 'Estável', severity: 'info', icon: 'pi pi-minus' },
  SEM_BASE: { label: 'Sem base anterior', severity: 'secondary', icon: 'pi pi-info-circle' },
};

function SummaryCards({ resumo, loading = false }) {
  const totalReceitas = resumo?.totalReceitas ?? 0;
  const totalDespesas = resumo?.totalDespesas ?? 0;
  const saldoAtual = resumo?.saldoAtual ?? 0;
  const totalMovimentacoes = resumo?.totalMovimentacoes ?? 0;
  const tendencia = resumo?.tendenciaSaldo;
  const trendConfig = TREND_TAG_MAP[tendencia?.status ?? 'SEM_BASE'] ?? TREND_TAG_MAP.SEM_BASE;
  const formattedPercent = formatSignedPercentageBR(tendencia?.variacaoPercentual);
  const formattedDelta = formatSignedCurrencyBRL(tendencia?.variacaoAbsoluta);

  return (
    <section
      aria-label="Indicadores financeiros principais"
      aria-busy={loading}
      className={`sc-kpi-grid ${loading ? 'sc-loading-dim' : ''}`}
    >
      <article className="sc-kpi-item">
        <Card className="sc-card sc-kpi-card">
          <span className="sc-kpi-label">Total de Entradas</span>
          <strong className="sc-kpi-value sc-text-success">{formatCurrencyBRL(totalReceitas)}</strong>
          <small className="sc-kpi-hint">Receitas acumuladas no período</small>
        </Card>
      </article>

      <article className="sc-kpi-item">
        <Card className="sc-card sc-kpi-card">
          <span className="sc-kpi-label">Total de Saídas</span>
          <strong className="sc-kpi-value sc-text-danger">{formatCurrencyBRL(totalDespesas)}</strong>
          <small className="sc-kpi-hint">Despesas acumuladas no período</small>
        </Card>
      </article>

      <article className="sc-kpi-item">
        <Card className="sc-card sc-kpi-card">
          <span className="sc-kpi-label">Saldo Atual</span>
          <strong className={`sc-kpi-value ${Number(saldoAtual) < 0 ? 'sc-text-danger' : 'sc-text-primary'}`}>
            {formatCurrencyBRL(saldoAtual)}
          </strong>
          <small className="sc-kpi-hint">
            {totalMovimentacoes} {totalMovimentacoes === 1 ? 'movimentação' : 'movimentações'} no período
          </small>
        </Card>
      </article>

      <article className="sc-kpi-item">
        <Card className="sc-card sc-kpi-card">
          <span className="sc-kpi-label">Tendência vs. Período Anterior</span>
          <div className="sc-trend-row">
            <Tag value={trendConfig.label} severity={trendConfig.severity} icon={trendConfig.icon} />
            {formattedPercent && <span className="sc-trend-percent">{formattedPercent}</span>}
          </div>
          <small className="sc-kpi-hint">
            {formattedDelta ? `Variação: ${formattedDelta} · ` : ''}
            {tendencia?.mensagem ?? 'Sem base de comparação no período anterior'}
          </small>
        </Card>
      </article>
    </section>
  );
}

export default SummaryCards;
