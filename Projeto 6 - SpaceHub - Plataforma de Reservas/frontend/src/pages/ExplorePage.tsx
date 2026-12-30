import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { BookingModal } from '../components/BookingModal';
import { SpaceCard } from '../components/SpaceCard';
import { api } from '../services/api';
import { COMMON_AMENITIES, type SearchFilters, type Space } from '../types';

interface ExplorePageProps {
  onRequireAuth: () => void;
  onBookingSuccess: () => void;
}

const EMPTY_FILTERS: SearchFilters = {
  location: '',
  amenities: [],
  checkIn: '',
  checkOut: '',
};

export function ExplorePage({ onRequireAuth, onBookingSuccess }: ExplorePageProps) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const fetchSpaces = useCallback(async (activeFilters: SearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchSpaces(activeFilters);
      setSpaces(res.spaces);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao buscar espaços.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSpaces(EMPTY_FILTERS);
  }, [fetchSpaces]);

  const toggleAmenity = (amenity: string) => {
    const nextAmenities = filters.amenities.includes(amenity)
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];
    const nextFilters = { ...filters, amenities: nextAmenities };
    setFilters(nextFilters);
    void fetchSpaces(nextFilters);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    void fetchSpaces(filters);
  };

  const handleClear = () => {
    setFilters(EMPTY_FILTERS);
    void fetchSpaces(EMPTY_FILTERS);
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Encontre o espaço ideal para trabalhar, reunir ou hospedar</h1>
          <p>
            Disponibilidade verificada em tempo real diretamente no banco de dados — zero conflitos e
            zero overbooking.
          </p>

          <form className="search-card" onSubmit={handleSearch}>
            <div className="search-grid">
              <div className="field">
                <label htmlFor="search-location">Localização (Cidade ou Bairro)</label>
                <input
                  id="search-location"
                  type="text"
                  value={filters.location}
                  onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="Ex.: São Paulo, Pinheiros, Rio de Janeiro..."
                />
              </div>

              <div className="field">
                <label htmlFor="search-checkin">Check-in</label>
                <input
                  id="search-checkin"
                  type="date"
                  min={today}
                  value={filters.checkIn}
                  onChange={(e) => setFilters((prev) => ({ ...prev, checkIn: e.target.value }))}
                />
              </div>

              <div className="field">
                <label htmlFor="search-checkout">Check-out</label>
                <input
                  id="search-checkout"
                  type="date"
                  min={filters.checkIn || today}
                  value={filters.checkOut}
                  onChange={(e) => setFilters((prev) => ({ ...prev, checkOut: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="btn btn-primary">
                  <Search size={16} />
                  Buscar
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClear}
                  title="Limpar filtros"
                  aria-label="Limpar filtros"
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>

            <div className="amenities-bar" aria-label="Filtrar por comodidades">
              {COMMON_AMENITIES.map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  className={`chip ${filters.amenities.includes(amenity) ? 'selected' : ''}`}
                  onClick={() => toggleAmenity(amenity)}
                >
                  {amenity}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      <main className="container page-section">
        {error && <AlertBanner type="error" message={error} onClose={() => setError(null)} />}

        <div className="section-header">
          <h2>
            {filters.checkIn && filters.checkOut
              ? `Espaços disponíveis de ${filters.checkIn} até ${filters.checkOut}`
              : 'Espaços em destaque'}
          </h2>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>
            {spaces.length} {spaces.length === 1 ? 'espaço encontrado' : 'espaços encontrados'}
          </span>
        </div>

        {loading ? (
          <div className="loading-box">Buscando espaços disponíveis...</div>
        ) : spaces.length === 0 ? (
          <div className="empty-state">
            <p style={{ margin: '0 0 0.5rem', fontWeight: 700, color: 'var(--text)' }}>
              Nenhum espaço disponível para os critérios informados.
            </p>
            <p style={{ margin: 0 }}>
              Tente alterar as datas, remover algum filtro de comodidade ou explorar outra cidade.
            </p>
          </div>
        ) : (
          <div className="spaces-grid">
            {spaces.map((space) => (
              <SpaceCard
                key={space.id}
                space={space}
                mode="explore"
                onBook={(chosen) => setSelectedSpace(chosen)}
              />
            ))}
          </div>
        )}
      </main>

      {selectedSpace && (
        <BookingModal
          space={selectedSpace}
          initialCheckIn={filters.checkIn}
          initialCheckOut={filters.checkOut}
          onClose={() => setSelectedSpace(null)}
          onRequireAuth={onRequireAuth}
          onBooked={() => {
            setSelectedSpace(null);
            void fetchSpaces(filters);
            onBookingSuccess();
          }}
        />
      )}
    </>
  );
}
