import { useState } from 'react';
import { ExternalLink, Map, MapPin, Navigation } from 'lucide-react';

interface LazyMapCardProps {
  streetAddress: string;
  suburb: string;
  city: string;
  country: string;
  entranceNote: string;
  directionsUrl: string;
  embedUrl?: string;
}

/**
 * Performance-first click-to-load interactive map preview.
 * Prevents loading heavy third-party Google Maps scripts & iframes until the visitor
 * explicitly requests the interactive map.
 */
export default function LazyMapCard({
  streetAddress,
  suburb,
  city,
  country,
  entranceNote,
  directionsUrl,
  embedUrl,
}: LazyMapCardProps) {
  const [mapLoaded, setMapLoaded] = useState(false);

  const resolvedEmbedUrl =
    embedUrl?.trim() ||
    'https://maps.google.com/maps?q=311%20Lynnwood%20Road%2C%20Menlo%20Park%2C%20Pretoria%2C%20South%20Africa&t=&z=16&ie=UTF8&iwloc=&output=embed';

  return (
    <div
      style={{
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        border: '1px solid var(--border-dark-strong)',
        background: 'linear-gradient(155deg, #091D32 0%, #132D46 100%)',
        boxShadow: 'var(--shadow-dark)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          padding: '0.85rem 1.2rem',
          background: 'rgba(6, 19, 34, 0.85)',
          borderBottom: '1px solid rgba(86, 207, 255, 0.16)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            letterSpacing: '0.12em',
            color: 'var(--cyan-400)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <MapPin size={15} aria-hidden="true" />
          MENLO PARK LOCATION MAP
        </span>

        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
            fontWeight: 700,
            letterSpacing: '0.09em',
            color: '#FF9BBD',
            background: 'rgba(233, 30, 99, 0.18)',
            border: '1px solid rgba(233, 30, 99, 0.45)',
            padding: '0.2rem 0.55rem',
            borderRadius: '4px',
          }}
        >
          {entranceNote}
        </span>
      </div>

      {mapLoaded ? (
        <div style={{ position: 'relative', width: '100%', height: '380px', background: '#091D32' }}>
          <iframe
            title="Printer Surgeon Workshop Location — 311 Lynnwood Road, Menlo Park, Pretoria"
            src={resolvedEmbedUrl}
            width="100%"
            height="380"
            style={{ border: 0, display: 'block' }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      ) : (
        <div
          className="bg-tech-grid"
          style={{
            padding: 'clamp(2rem, 5vw, 3.25rem) clamp(1.25rem, 3vw, 2.25rem)',
            textAlign: 'center',
            display: 'grid',
            justifyItems: 'center',
            gap: '1rem',
            minHeight: '320px',
            alignContent: 'center',
          }}
        >
          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              background: 'rgba(86, 207, 255, 0.14)',
              border: '1.5px solid var(--cyan-400)',
              color: 'var(--cyan-400)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 28px rgba(86, 207, 255, 0.25)',
            }}
            aria-hidden="true"
          >
            <Navigation size={26} />
          </div>

          <div style={{ display: 'grid', gap: '0.35rem' }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: '#FFFFFF' }}>
              {streetAddress}, {suburb}
            </p>
            <p style={{ color: 'var(--text-inverse-muted)', fontSize: '0.95rem' }}>
              {city}, {country}
            </p>
            <p
              style={{
                marginTop: '0.35rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.84rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: '#FF9BBD',
              }}
            >
              ACCESS NOTICE: {entranceNote}
            </p>
          </div>

          <p style={{ fontSize: '0.84rem', color: 'var(--text-inverse-subtle)', maxWidth: '46ch' }}>
            To keep this page fast and privacy-friendly, the interactive Google Map loads only when
            you request it.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.8rem', marginTop: '0.35rem' }}>
            <button
              type="button"
              onClick={() => setMapLoaded(true)}
              className="btn btn--primary"
            >
              <Map size={17} aria-hidden="true" />
              <span>Load Interactive Map</span>
            </button>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--secondary"
            >
              <span>Open in Google Maps</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
