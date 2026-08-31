const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear();
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(iso: string, delta: number): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

// Lima es UTC-5 fijo, sin horario de verano — mismo hecho ya usado en la
// política RLS de entrega tardía. Estas tres funciones son las únicas que
// necesitan saberlo: convertir un <input type="datetime-local"> a un ISO
// real antes de mandarlo a Supabase, y de vuelta para precargar el form.
export function isoToLimaDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(d);
  const get = (t: string) => partes.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

export function limaDatetimeLocalToIso(value: string): string | null {
  if (!value) return null;
  return `${value}:00-05:00`;
}

// Separador de fecha para el chat ("Hoy" / "Ayer" / "29 de agosto de
// 2026"), en hora de Lima — mismo huso que el resto de las fechas de la app.
export function fmtFechaSeparador(iso: string): string {
  const zona = 'America/Lima';
  const claveDia = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: zona });
  const fechaMsg = claveDia(new Date(iso));
  const hoy = claveDia(new Date());
  const ayer = claveDia(new Date(Date.now() - 24 * 60 * 60 * 1000));
  if (fechaMsg === hoy) return 'Hoy';
  if (fechaMsg === ayer) return 'Ayer';
  return new Date(iso).toLocaleDateString('es-PE', { timeZone: zona, day: 'numeric', month: 'long', year: 'numeric' });
}

export function fmtRealDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-PE', {
    timeZone: 'America/Lima', day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}
