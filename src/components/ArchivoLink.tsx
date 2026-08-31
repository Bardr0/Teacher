import { useQuery } from '@tanstack/react-query';

const REGEX_PREFIJO_TIMESTAMP = /^\d+-/;
const REGEX_EXTENSION_IMAGEN = /\.(png|jpe?g|gif|webp|svg)$/i;

// Generalización de lo que antes era ChatAdjunto (ver MainPanel.tsx) —
// misma lógica (URL firmada vía useQuery, imagen vs. link genérico), pero
// recibe fetchUrl para no atarse a un bucket/servicio en particular.
export default function ArchivoLink({
  archivoPath,
  fetchUrl,
  etiqueta,
}: {
  archivoPath: string;
  fetchUrl: (path: string) => Promise<string>;
  etiqueta?: string;
}) {
  const { data: url, isLoading } = useQuery({
    queryKey: ['archivo-link-url', archivoPath],
    queryFn: () => fetchUrl(archivoPath),
    staleTime: 50 * 1000,
  });

  const nombreArchivo = archivoPath.split('/').pop()?.replace(REGEX_PREFIJO_TIMESTAMP, '') ?? archivoPath;
  const esImagen = REGEX_EXTENSION_IMAGEN.test(archivoPath);

  if (isLoading || !url) {
    return <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>Cargando adjunto...</div>;
  }

  if (esImagen) {
    return (
      <a href={url} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 6 }}>
        <img src={url} alt={nombreArchivo} style={{ maxWidth: 220, maxHeight: 220, borderRadius: 8, display: 'block' }} />
      </a>
    );
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, fontWeight: 600, textDecoration: 'underline', color: 'inherit' }}>
      📄 {etiqueta ? `${etiqueta}: ` : ''}{nombreArchivo}
    </a>
  );
}
