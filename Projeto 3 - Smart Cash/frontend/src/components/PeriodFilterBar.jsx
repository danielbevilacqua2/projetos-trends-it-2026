import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';

const PERIOD_MODE_OPTIONS = [
  { label: 'Mês / Ano', value: 'MES' },
  { label: 'Intervalo customizado', value: 'INTERVALO' },
];

const TIPO_OPTIONS = [
  { label: 'Todos os tipos', value: '' },
  { label: 'Entradas', value: 'ENTRADA' },
  { label: 'Saídas', value: 'SAIDA' },
];

function PeriodFilterBar({
  filters,
  categorias = [],
  onFilterChange,
  onResetFilters,
  validationError = null,
}) {
  const categoriasCompativeis = filters.tipo
    ? categorias.filter((categoria) => categoria.tipo === filters.tipo)
    : categorias;

  const categoriaOptions = [
    { label: 'Todas as categorias', value: '' },
    ...categoriasCompativeis.map((categoria) => ({
      label: categoria.nome,
      value: categoria.id,
    })),
  ];

  return (
    <section aria-label="Filtros do dashboard">
      <Card className="sc-card">
        <h2 className="sc-section-heading">Filtros de Período e Movimentações</h2>
        <div className="sc-filter-grid">
          <div className="sc-field">
            <label htmlFor="filtro-modo-periodo">Modo de período</label>
            <Dropdown
              inputId="filtro-modo-periodo"
              value={filters.modoPeriodo}
              options={PERIOD_MODE_OPTIONS}
              onChange={(e) => onFilterChange('modoPeriodo', e.value)}
              className="sc-full-width"
            />
          </div>

          {filters.modoPeriodo === 'MES' ? (
            <div className="sc-field">
              <label htmlFor="filtro-mes-ano">Mês / Ano</label>
              <InputText
                id="filtro-mes-ano"
                type="month"
                value={filters.mesAno}
                onChange={(e) => onFilterChange('mesAno', e.target.value)}
                className="sc-full-width"
              />
            </div>
          ) : (
            <>
              <div className="sc-field">
                <label htmlFor="filtro-data-inicio">Data inicial</label>
                <InputText
                  id="filtro-data-inicio"
                  type="date"
                  value={filters.dataInicio}
                  onChange={(e) => onFilterChange('dataInicio', e.target.value)}
                  className={`sc-full-width ${validationError ? 'p-invalid' : ''}`}
                />
              </div>

              <div className="sc-field">
                <label htmlFor="filtro-data-fim">Data final</label>
                <InputText
                  id="filtro-data-fim"
                  type="date"
                  value={filters.dataFim}
                  onChange={(e) => onFilterChange('dataFim', e.target.value)}
                  className={`sc-full-width ${validationError ? 'p-invalid' : ''}`}
                />
              </div>
            </>
          )}

          <div className="sc-field">
            <label htmlFor="filtro-tipo">Tipo</label>
            <Dropdown
              inputId="filtro-tipo"
              value={filters.tipo}
              options={TIPO_OPTIONS}
              onChange={(e) => onFilterChange('tipo', e.value)}
              className="sc-full-width"
            />
          </div>

          <div className="sc-field">
            <label htmlFor="filtro-categoria">Categoria</label>
            <Dropdown
              inputId="filtro-categoria"
              value={filters.categoriaId}
              options={categoriaOptions}
              onChange={(e) => onFilterChange('categoriaId', e.value)}
              className="sc-full-width"
            />
          </div>

          <div className="sc-field sc-field-action">
            <Button
              type="button"
              label="Limpar filtros"
              icon="pi pi-filter-slash"
              severity="secondary"
              outlined
              onClick={onResetFilters}
            />
          </div>
        </div>

        {validationError && (
          <p className="sc-inline-error" role="alert">
            {validationError}
          </p>
        )}
      </Card>
    </section>
  );
}

export default PeriodFilterBar;
