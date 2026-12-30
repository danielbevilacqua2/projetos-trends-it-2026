import { Card } from 'primereact/card';
import { Chart } from 'primereact/chart';
import { formatCurrencyBRL, formatPercentageBR } from '../utils/formatters';

const DONUT_COLORS = ['#0284c7', '#0f766e', '#d97706', '#dc2626', '#7c3aed', '#db2777', '#475569'];

function ChartsSection({ despesasPorCategoria = [], evolucaoMensal = [], loading = false }) {
  const hasDespesas = despesasPorCategoria.length > 0;
  const hasEvolucao = evolucaoMensal.length > 0;
  const hasAnyMonthlyValue = evolucaoMensal.some(
    (item) => Number(item.totalReceitas) > 0 || Number(item.totalDespesas) > 0
  );

  const donutData = {
    labels: despesasPorCategoria.map((item) => item.categoriaNome),
    datasets: [
      {
        data: despesasPorCategoria.map((item) => Number(item.total)),
        backgroundColor: despesasPorCategoria.map((_, index) => DONUT_COLORS[index % DONUT_COLORS.length]),
      },
    ],
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const item = despesasPorCategoria[context.dataIndex];
            const pct = formatPercentageBR(item?.percentual);
            const valorFmt = formatCurrencyBRL(context.raw);
            return pct ? `${context.label}: ${valorFmt} (${pct})` : `${context.label}: ${valorFmt}`;
          },
        },
      },
    },
  };

  const barData = {
    labels: evolucaoMensal.map((item) => item.label),
    datasets: [
      {
        label: 'Entradas',
        backgroundColor: '#15803d',
        data: evolucaoMensal.map((item) => Number(item.totalReceitas)),
      },
      {
        label: 'Saídas',
        backgroundColor: '#b91c1c',
        data: evolucaoMensal.map((item) => Number(item.totalDespesas)),
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.dataset.label}: ${formatCurrencyBRL(context.raw)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => formatCurrencyBRL(value),
        },
      },
    },
  };

  return (
    <section
      aria-label="Visualizações gráficas financeiras"
      className={`sc-charts-grid ${loading ? 'sc-loading-dim' : ''}`}
    >
      <article>
        <Card className="sc-card">
          <h2 className="sc-section-heading">Despesas por Categoria</h2>
          <div className="sc-chart-box">
            {hasDespesas ? (
              <Chart type="doughnut" data={donutData} options={donutOptions} className="sc-chart-canvas" />
            ) : (
              <p className="sc-empty-state">Nenhuma despesa registrada para compor o gráfico no período.</p>
            )}
          </div>
        </Card>
      </article>

      <article>
        <Card className="sc-card">
          <h2 className="sc-section-heading">Entradas vs. Saídas (Últimos 6 Meses)</h2>
          <div className="sc-chart-box">
            {hasEvolucao && hasAnyMonthlyValue ? (
              <Chart type="bar" data={barData} options={barOptions} className="sc-chart-canvas" />
            ) : (
              <p className="sc-empty-state">
                Sem movimentações nos últimos 6 meses para exibir no gráfico comparativo.
              </p>
            )}
          </div>
        </Card>
      </article>
    </section>
  );
}

export default ChartsSection;
