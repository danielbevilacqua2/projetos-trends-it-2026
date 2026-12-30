import { Button } from 'primereact/button';

function HeaderBar({ showForm, onToggleForm }) {
  return (
    <header className="sc-header">
      <div className="sc-header-brand">
        <span className="sc-badge">Residência TrendiIT 2026</span>
        <h1 className="sc-title">Smart Cash</h1>
        <p className="sc-subtitle">
          Dashboard financeiro pessoal para leitura rápida de receitas, despesas, tendência e pontos de atenção.
        </p>
      </div>

      <div className="sc-header-actions">
        <Button
          type="button"
          label={showForm ? 'Ocultar formulário' : 'Nova movimentação'}
          icon={showForm ? 'pi pi-chevron-up' : 'pi pi-plus'}
          severity={showForm ? 'secondary' : 'primary'}
          outlined={showForm}
          onClick={onToggleForm}
          aria-expanded={showForm}
        />
      </div>
    </header>
  );
}

export default HeaderBar;
