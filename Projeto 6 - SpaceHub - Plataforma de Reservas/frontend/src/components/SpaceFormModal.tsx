import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, resolveImageUrl } from '../services/api';
import { COMMON_AMENITIES, type Space } from '../types';
import { AlertBanner } from './AlertBanner';

interface SpaceFormModalProps {
  space?: Space | null;
  onClose: () => void;
  onSaved: () => void;
}

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function SpaceFormModal({ space, onClose, onSaved }: SpaceFormModalProps) {
  const { token } = useAuth();
  const isEditing = Boolean(space);

  const [title, setTitle] = useState(space?.title ?? '');
  const [description, setDescription] = useState(space?.description ?? '');
  const [location, setLocation] = useState(space?.location ?? '');
  const [pricePerNight, setPricePerNight] = useState(space ? String(space.pricePerNight) : '');
  const [amenities, setAmenities] = useState<string[]>(space?.amenities ?? ['Wi-Fi']);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(space ? resolveImageUrl(space.imageUrl) : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAmenity = (amenity: string) => {
    setAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((item) => item !== amenity) : [...prev, amenity],
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Formato inválido. Envie uma imagem JPG, PNG ou WEBP.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('A imagem deve ter no máximo 2MB.');
      return;
    }

    setError(null);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (!isEditing && !imageFile) {
      setError('Selecione pelo menos 1 foto do espaço (JPG, PNG ou WEBP).');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('location', location.trim());
      formData.append('pricePerNight', pricePerNight);
      formData.append('amenities', JSON.stringify(amenities));
      if (imageFile) {
        formData.append('image', imageFile);
      }

      if (isEditing && space) {
        await api.updateSpace(token, space.id, formData);
      } else {
        await api.createSpace(token, formData);
      }

      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar o espaço.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Formulário de espaço">
      <div className="modal">
        <div className="modal-header">
          <h3>{isEditing ? 'Editar Espaço' : 'Cadastrar Novo Espaço'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {error && <AlertBanner type="error" message={error} onClose={() => setError(null)} />}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="space-title">Título do anúncio</label>
            <input
              id="space-title"
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Sala Executiva Faria Lima"
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="space-location">Localização (Cidade / Bairro)</label>
              <input
                id="space-location"
                type="text"
                required
                minLength={2}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex.: São Paulo - Pinheiros"
              />
            </div>

            <div className="field">
              <label htmlFor="space-price">Preço por noite (R$)</label>
              <input
                id="space-price"
                type="number"
                required
                min="1"
                step="0.01"
                value={pricePerNight}
                onChange={(e) => setPricePerNight(e.target.value)}
                placeholder="250.00"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="space-description">Descrição</label>
            <textarea
              id="space-description"
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o ambiente, capacidade, iluminação e diferenciais..."
            />
          </div>

          <div className="field">
            <label>Comodidades</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {COMMON_AMENITIES.map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  className={`chip ${amenities.includes(amenity) ? 'selected' : ''}`}
                  onClick={() => toggleAmenity(amenity)}
                >
                  {amenity}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="space-image">
              Foto do espaço (JPG, PNG ou WEBP, máx. 2MB) {isEditing ? '(opcional ao editar)' : '*'}
            </label>
            <input
              id="space-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
            />
            {previewUrl && <img src={previewUrl} alt="Pré-visualização" className="image-preview" />}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Upload size={16} />
              {loading ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Publicar Espaço'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
