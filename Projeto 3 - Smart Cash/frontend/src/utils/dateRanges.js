export function getCurrentYearMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function monthToDateRange(yearMonth) {
  if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) {
    return monthToDateRange(getCurrentYearMonth());
  }
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(year, month, 0).getDate();

  return {
    dataInicio: `${yearStr}-${monthStr}-01`,
    dataFim: `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function resolveEffectiveDateRange(filters) {
  if (filters.modoPeriodo === 'INTERVALO') {
    if (!filters.dataInicio || !filters.dataFim) {
      return {
        dataInicio: null,
        dataFim: null,
        error: 'Informe tanto a data inicial quanto a data final para filtrar por intervalo.',
      };
    }
    if (filters.dataInicio > filters.dataFim) {
      return {
        dataInicio: null,
        dataFim: null,
        error: 'A data inicial não pode ser posterior à data final.',
      };
    }
    return {
      dataInicio: filters.dataInicio,
      dataFim: filters.dataFim,
      error: null,
    };
  }

  const range = monthToDateRange(filters.mesAno);
  return {
    dataInicio: range.dataInicio,
    dataFim: range.dataFim,
    error: null,
  };
}
