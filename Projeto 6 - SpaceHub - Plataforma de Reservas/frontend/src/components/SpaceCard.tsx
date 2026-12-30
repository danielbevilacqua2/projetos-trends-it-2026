import { Edit3, MapPin, Trash2 } from 'lucide-react';
import { resolveImageUrl } from '../services/api';
import type { Space } from '../types';

interface SpaceCardProps {
  space: Space;
  mode?: 'explore' | 'host';
  onBook?: (space: Space) => void;
  onEdit?: (space: Space) => void;
  onDelete?: (space: Space) => void;
}

export function SpaceCard({
  space,
  mode = 'explore',
  onBook,
  onEdit,
  onDelete,
}: SpaceCardProps) {
  const formattedPrice = space.pricePerNight.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  return (
    <article className="space-card">
      <div className="space-image-wrap">
        <img src={resolveImageUrl(space.imageUrl)} alt={space.title} loading="lazy" />
        <span className="price-tag">{formattedPrice} / noite</span>
      </div>

      <div className="space-body">
        <span className="space-location">
          <MapPin size={14} />
          {space.location}
        </span>

        <h3 className="space-title">{space.title}</h3>
        <p className="space-desc">{space.description}</p>

        {space.amenities.length > 0 && (
          <div className="amenity-pills">
            {space.amenities.slice(0, 5).map((amenity) => (
              <span key={amenity} className="amenity-pill">
                {amenity}
              </span>
            ))}
            {space.amenities.length > 5 && (
              <span className="amenity-pill">+{space.amenities.length - 5}</span>
            )}
          </div>
        )}

        <div className="space-footer">
          <span className="host-label">Anfitrião: {space.hostName}</span>

          {mode === 'explore' ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onBook?.(space)}
            >
              Reservar
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onEdit?.(space)}
                aria-label={`Editar ${space.title}`}
              >
                <Edit3 size={14} />
                Editar
              </button>
              <button
                type="button"
                className="btn btn-ghost-danger btn-sm"
                onClick={() => onDelete?.(space)}
                aria-label={`Excluir ${space.title}`}
              >
                <Trash2 size={14} />
                Excluir
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
