import { useEffect, useState } from 'react';
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';
import { Dropdown } from 'primereact/dropdown';
import { InputNumber } from 'primereact/inputnumber';
import { InputText } from 'primereact/inputtext';
import { Tag } from 'primereact/tag';
import { getTodayIsoDate } from '../utils/dateRanges';

const TIPO_OPTIONS = [
  { label: 'Saída (Despesa)', value: 'SAIDA' },
  { label: 'Entrada (Receita)', value: 'ENTRADA' },
];

function createEmptyForm() {
  return {
    descricao: '',
    valor: null,
    tipo: 'SAIDA',
    categoriaId: '',
    data: getTodayIsoDate(),
  };
}

function TransactionForm({
  categorias = [],
  editingItem = null,
  submitting = false,
  serverErrors = {},
  onSubmit,
  onCancelEdit,
}) {
  const [formData, setFormData] = useState(createEmptyForm);
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (editingItem) {
      setFormData({
        descricao: editingItem.descricao ?? '',
        valor: editingItem.valor !== null && editingItem.valor !== undefined ? Number(editingItem.valor) : null,
        tipo: editingItem.tipo ?? 'SAIDA',
        categoriaId: editingItem.categoria?.id ?? '',
        data: editingItem.data ?? getTodayIsoDate(),
      });
      setLocalErrors({});
    } else {
      setFormData(createEmptyForm());
      setLocalErrors({});
    }
  }, [editingItem]);

  const categoriasFiltradas = categorias
    .filter((categoria) => categoria.tipo === formData.tipo)
    .map((categoria) => ({
      label: categoria.nome,
      value: categoria.id,
    }));

  const mergedErrors = { ...serverErrors, ...localErrors };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      if (field === 'tipo') {
        return { ...prev, tipo: value, categoriaId: '' };
      }
      return { ...prev, [field]: value };
    });
    setLocalErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      if (field === 'tipo') {
        delete next.categoriaId;
      }
      return next;
    });
  };

  const validate = () => {
    const errors = {};
    const descricaoTrim = formData.descricao.trim();
    if (!descricaoTrim) {
      errors.descricao = 'Informe a descrição da movimentação.';
    } else if (descricaoTrim.length > 120) {
      errors.descricao = 'A descrição deve ter no máximo 120 caracteres.';
    }

    if (formData.valor === null || formData.valor === undefined || Number(formData.valor) <= 0) {
      errors.valor = 'Informe um valor maior que zero.';
    }

    if (!formData.tipo) {
      errors.tipo = 'Selecione o tipo da movimentação.';
    }

    if (!formData.categoriaId) {
      errors.categoriaId = 'Selecione uma categoria compatível com o tipo.';
    }

    if (!formData.data) {
      errors.data = 'Informe a data da movimentação.';
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      return;
    }

    if (!onSubmit) {
      return;
    }

    const payload = {
      descricao: formData.descricao.trim(),
      valor: Number(Number(formData.valor).toFixed(2)),
      tipo: formData.tipo,
      categoriaId: Number(formData.categoriaId),
      data: formData.data,
    };

    const succeeded = await onSubmit(payload);
    if (succeeded && !editingItem) {
      setFormData(createEmptyForm());
      setLocalErrors({});
    }
  };

  return (
    <section aria-label="Cadastro de movimentação financeira">
      <Card className="sc-card">
        <div className="sc-form-header">
          <h2 className="sc-section-heading">
            {editingItem ? 'Editar Movimentação' : 'Nova Movimentação Financeira'}
          </h2>
          {editingItem && <Tag value={`Editando #${editingItem.id}`} severity="warning" icon="pi pi-pencil" />}
        </div>

        <form onSubmit={handleSubmit} className="sc-form-grid" noValidate>
          <div className="sc-field sc-field-wide">
            <label htmlFor="mov-descricao">Descrição</label>
            <InputText
              id="mov-descricao"
              name="descricao"
              value={formData.descricao}
              onChange={(e) => handleFieldChange('descricao', e.target.value)}
              placeholder="Ex.: Supermercado semanal, Salário mensal..."
              maxLength={120}
              className={`sc-full-width ${mergedErrors.descricao ? 'p-invalid' : ''}`}
              aria-invalid={Boolean(mergedErrors.descricao)}
              required
            />
            {mergedErrors.descricao && <small className="sc-field-error">{mergedErrors.descricao}</small>}
          </div>

          <div className="sc-field">
            <label htmlFor="mov-valor">Valor (R$)</label>
            <InputNumber
              inputId="mov-valor"
              name="valor"
              value={formData.valor}
              onValueChange={(e) => handleFieldChange('valor', e.value)}
              mode="currency"
              currency="BRL"
              locale="pt-BR"
              min={0.01}
              max={9999999999.99}
              maxFractionDigits={2}
              placeholder="R$ 0,00"
              className="sc-full-width"
              inputClassName={`sc-full-width ${mergedErrors.valor ? 'p-invalid' : ''}`}
              aria-invalid={Boolean(mergedErrors.valor)}
              required
            />
            {mergedErrors.valor && <small className="sc-field-error">{mergedErrors.valor}</small>}
          </div>

          <div className="sc-field">
            <label htmlFor="mov-tipo">Tipo</label>
            <Dropdown
              inputId="mov-tipo"
              name="tipo"
              value={formData.tipo}
              options={TIPO_OPTIONS}
              onChange={(e) => handleFieldChange('tipo', e.value)}
              className={`sc-full-width ${mergedErrors.tipo ? 'p-invalid' : ''}`}
            />
            {mergedErrors.tipo && <small className="sc-field-error">{mergedErrors.tipo}</small>}
          </div>

          <div className="sc-field">
            <label htmlFor="mov-categoria">Categoria</label>
            <Dropdown
              inputId="mov-categoria"
              name="categoriaId"
              value={formData.categoriaId}
              options={categoriasFiltradas}
              onChange={(e) => handleFieldChange('categoriaId', e.value)}
              placeholder="Selecione uma categoria"
              emptyMessage="Nenhuma categoria disponível"
              className={`sc-full-width ${mergedErrors.categoriaId ? 'p-invalid' : ''}`}
              aria-invalid={Boolean(mergedErrors.categoriaId)}
            />
            {mergedErrors.categoriaId && <small className="sc-field-error">{mergedErrors.categoriaId}</small>}
          </div>

          <div className="sc-field">
            <label htmlFor="mov-data">Data</label>
            <InputText
              id="mov-data"
              name="data"
              type="date"
              value={formData.data}
              onChange={(e) => handleFieldChange('data', e.target.value)}
              className={`sc-full-width ${mergedErrors.data ? 'p-invalid' : ''}`}
              aria-invalid={Boolean(mergedErrors.data)}
              required
            />
            {mergedErrors.data && <small className="sc-field-error">{mergedErrors.data}</small>}
          </div>

          <div className="sc-form-actions">
            <Button
              type="submit"
              label={editingItem ? 'Salvar alterações' : 'Registrar movimentação'}
              icon="pi pi-check"
              loading={submitting}
              disabled={submitting}
            />
            {editingItem && (
              <Button
                type="button"
                label="Cancelar edição"
                icon="pi pi-times"
                severity="secondary"
                outlined
                disabled={submitting}
                onClick={onCancelEdit}
              />
            )}
          </div>
        </form>
      </Card>
    </section>
  );
}

export default TransactionForm;
