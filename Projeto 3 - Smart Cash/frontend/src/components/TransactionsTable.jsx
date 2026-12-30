import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Column } from 'primereact/column';
import { DataTable } from 'primereact/datatable';
import { Tag } from 'primereact/tag';
import { formatCurrencyBRL, formatDateBR } from '../utils/formatters';

const SORT_FIELD_MAP = {
  data: 'dataMovimentacao',
  descricao: 'descricao',
  'categoria.nome': 'categoria.nome',
  tipo: 'tipo',
  valor: 'valor',
};

function parseSortState(sortParam = 'dataMovimentacao,desc') {
  const [backendField, direction] = sortParam.split(',');
  const uiField = backendField === 'dataMovimentacao' ? 'data' : backendField;
  return {
    sortField: uiField,
    sortOrder: direction === 'asc' ? 1 : -1,
  };
}

function TransactionsTable({
  movimentacoes = [],
  totalRecords = 0,
  pagination = { page: 0, size: 10, sort: 'dataMovimentacao,desc' },
  loading = false,
  submitting = false,
  onPageChange,
  onEdit,
  onDelete,
}) {
  const { sortField, sortOrder } = parseSortState(pagination.sort);

  const handlePage = (event) => {
    onPageChange?.({
      page: event.page ?? 0,
      size: event.rows ?? pagination.size,
    });
  };

  const handleSort = (event) => {
    const mappedField = SORT_FIELD_MAP[event.sortField] ?? 'dataMovimentacao';
    const direction = event.sortOrder === 1 ? 'asc' : 'desc';
    onPageChange?.({
      page: 0,
      sort: `${mappedField},${direction}`,
    });
  };

  const renderTipo = (row) => (
    <Tag
      value={row.tipo === 'ENTRADA' ? 'Entrada' : 'Saída'}
      severity={row.tipo === 'ENTRADA' ? 'success' : 'danger'}
    />
  );

  const renderValor = (row) => (
    <span className={row.tipo === 'ENTRADA' ? 'sc-text-success sc-font-semibold' : 'sc-text-danger sc-font-semibold'}>
      {formatCurrencyBRL(row.valor)}
    </span>
  );

  const renderData = (row) => formatDateBR(row.data);

  const renderCategoria = (row) => row.categoria?.nome ?? '-';

  const renderActions = (row) => (
    <div className="sc-table-actions">
      <Button
        type="button"
        icon="pi pi-pencil"
        severity="secondary"
        text
        rounded
        disabled={submitting}
        aria-label={`Editar movimentação ${row.descricao}`}
        onClick={() => onEdit?.(row)}
      />
      <Button
        type="button"
        icon="pi pi-trash"
        severity="danger"
        text
        rounded
        disabled={submitting}
        aria-label={`Excluir movimentação ${row.descricao}`}
        onClick={() => onDelete?.(row)}
      />
    </div>
  );

  return (
    <section aria-label="Lista de movimentações financeiras">
      <Card className="sc-card">
        <div className="sc-table-header">
          <h2 className="sc-section-heading">Movimentações do Período</h2>
          <span className="sc-table-count">
            {totalRecords} {totalRecords === 1 ? 'registro' : 'registros'}
          </span>
        </div>
        <DataTable
          value={movimentacoes}
          dataKey="id"
          lazy
          paginator
          first={pagination.page * pagination.size}
          rows={pagination.size}
          totalRecords={totalRecords}
          rowsPerPageOptions={[10, 20, 50]}
          onPage={handlePage}
          sortField={sortField}
          sortOrder={sortOrder}
          onSort={handleSort}
          loading={loading}
          responsiveLayout="scroll"
          stripedRows
          emptyMessage="Nenhuma movimentação encontrada para os filtros selecionados."
        >
          <Column field="data" header="Data" body={renderData} sortable />
          <Column field="descricao" header="Descrição" sortable />
          <Column field="categoria.nome" header="Categoria" body={renderCategoria} sortable />
          <Column field="tipo" header="Tipo" body={renderTipo} sortable />
          <Column field="valor" header="Valor" body={renderValor} sortable />
          <Column header="Ações" body={renderActions} />
        </DataTable>
      </Card>
    </section>
  );
}

export default TransactionsTable;
