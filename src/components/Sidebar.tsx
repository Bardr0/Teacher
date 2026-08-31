import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import type { PaymentStatus, Tab } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useNoLeidosPorVinculo } from '../hooks/useChat';
import { usePerfilQuery } from '../hooks/useCuenta';
import { useDesvincularVinculoMutation } from '../hooks/useVinculos';
import type { ConteoPorVinculo } from '../lib/notificacionesService';

const TABS: [Tab, string, string][] = [
  ['tareas', 'Tareas', 'TA'],
  ['material', 'Material', 'MA'],
  ['examenes', 'Exámenes', 'EX'],
  ['calificaciones', 'Calificaciones', 'CA'],
  ['chat', 'Chat', 'CH'],
  ['pagos', 'Pagos', 'PA'],
];

const PAYMENT_BADGE: Record<PaymentStatus, { bg: string; color: string; label: string }> = {
  pagado: { bg: 'oklch(94% 0.03 165)', color: 'oklch(40% 0.1 165)', label: 'Pagado' },
  pendiente: { bg: 'oklch(94% 0.04 80)', color: 'oklch(45% 0.1 80)', label: 'Pendiente' },
  vencido: { bg: 'oklch(94% 0.03 25)', color: 'oklch(45% 0.15 25)', label: 'Vencido' },
};

export default function Sidebar({ state, actions: a, isTeacher, notificaciones }: { state: AppState; actions: Actions; isTeacher: boolean; notificaciones: ConteoPorVinculo }) {
  const { usuario, signOut } = useAuth();
  const perfilQuery = usePerfilQuery(usuario?.id ?? '');
  const navigate = useNavigate();
  const { vinculoId: activeVinculoId, tab: activeTabParam } = useParams<{ vinculoId?: string; tab?: string }>();
  const prefix = isTeacher ? '/profesor' : '/alumno';
  const sidebarExpanded = !state.sidebarCollapsed;
  const roleLabel = isTeacher ? 'Profesor' : 'Alumno';
  const currentUserName = perfilQuery.data?.nombre ?? (isTeacher ? state.teacher.name : state.student.name);

  const desvincularMutation = useDesvincularVinculoMutation(isTeacher ? (usuario?.id ?? null) : null);
  const [desvinculando, setDesvinculando] = useState<{ vinculoId: string; nombre: string } | null>(null);

  function goToVinculo(vinculoId: string) {
    navigate(`${prefix}/${vinculoId}/tareas`);
    a.expandMenu();
  }

  function confirmarDesvincular() {
    if (!desvinculando) return;
    desvincularMutation.mutate(desvinculando.vinculoId, {
      onSuccess: () => {
        if (desvinculando.vinculoId === activeVinculoId) navigate(prefix);
        setDesvinculando(null);
      },
    });
  }

  type Row = {
    id: number; vinculoId: string; name: string; sub: string; initial: string;
    badgeBg: string; badgeColor: string; badgeLabel: string; active: boolean; onSelect: () => void;
  };
  const rows: Row[] = isTeacher
    ? state.students.map((st) => {
        const b = PAYMENT_BADGE[st.payment];
        return { id: st.id, vinculoId: st.vinculoId, name: st.name, sub: st.sub, initial: st.name[0], badgeBg: b.bg, badgeColor: b.color, badgeLabel: b.label, active: st.vinculoId === activeVinculoId, onSelect: () => goToVinculo(st.vinculoId) };
      })
    : state.profesores.map((p) => ({
        id: p.id, vinculoId: p.vinculoId, name: 'Prof. ' + p.name, sub: p.sub, initial: p.name[0],
        badgeBg: 'oklch(34% 0.08 190)', badgeColor: 'oklch(90% 0.02 190)', badgeLabel: 'Activo',
        active: p.vinculoId === activeVinculoId, onSelect: () => goToVinculo(p.vinculoId),
      }));

  const noLeidos = useNoLeidosPorVinculo(rows.map((r) => r.vinculoId), usuario?.id ?? null);

  const sidebarEmptyText = isTeacher
    ? 'Aún no tienes alumnos. Genera un código y compártelo para vincular al primero.'
    : 'Aún no tienes profesores. Pide el código a tu profesor y agrégalo aquí.';

  return (
    <div style={{ background: 'oklch(22% 0.06 190)', color: 'oklch(96% 0.01 190)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '20px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {sidebarExpanded
          ? <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 800, fontSize: 20 }}>Nodo</div>
          : <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 800, fontSize: 20 }}>N</div>}
        <button style={{ background: 'oklch(30% 0.06 190)', width: 26, height: 26, borderRadius: 6, color: 'white', fontSize: 14, flex: 'none' }} onClick={a.toggleSidebar}>
          {state.sidebarCollapsed ? '›' : '‹'}
        </button>
      </div>
      {sidebarExpanded && (
        <div style={{ padding: '0 16px 14px', fontSize: 12, color: 'oklch(78% 0.03 190)' }}>{roleLabel} · {currentUserName}</div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {rows.map((row) => {
          const showTabs = row.active && !state.sidebarCollapsed && state.menuExpanded;
          const showToggle = row.active && !state.sidebarCollapsed;
          return (
            <div key={row.id} style={{ borderRadius: 8, background: row.active ? 'oklch(32% 0.08 190)' : 'transparent', overflow: 'hidden' }}>
              <div style={{ textAlign: 'left', padding: 10, display: 'flex', flexDirection: 'column', gap: 4, cursor: 'pointer' }} onClick={row.onSelect}>
                {sidebarExpanded && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: 'oklch(97% 0.01 190)', flex: 1 }}>{row.name}</span>
                      {!!noLeidos[row.vinculoId] && (
                        <span style={{ fontSize: 10, fontWeight: 700, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: 'oklch(58% 0.19 25)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                          {noLeidos[row.vinculoId] > 9 ? '9+' : noLeidos[row.vinculoId]}
                        </span>
                      )}
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 5, background: row.badgeBg, color: row.badgeColor }}>{row.badgeLabel}</span>
                      {showToggle && (
                        <button
                          style={{ background: 'oklch(30% 0.06 190)', color: 'white', width: 20, height: 20, borderRadius: 5, fontSize: 11, flex: 'none' }}
                          onClick={(e) => { e.stopPropagation(); a.toggleMenuExpanded(); }}
                        >
                          {state.menuExpanded ? '⌃' : '⌄'}
                        </button>
                      )}
                    </div>
                    <span style={{ fontSize: 12, color: 'oklch(75% 0.03 190)' }}>{row.sub}</span>
                  </>
                )}
                {state.sidebarCollapsed && (
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'oklch(40% 0.08 190)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, margin: '0 auto' }}>
                    {row.initial}
                  </div>
                )}
              </div>
              {showTabs && (
                <div style={{ padding: '2px 8px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {TABS.map(([key, label, abbr]) => {
                    const active = activeTabParam === key;
                    const conteoCategoria = key !== 'chat' && key !== 'pagos' ? notificaciones[row.vinculoId]?.[key] : undefined;
                    return (
                      <button
                        key={key}
                        style={{ textAlign: 'left', padding: '9px 10px', borderRadius: 7, background: active ? 'oklch(48% 0.17 258)' : 'transparent', display: 'flex', alignItems: 'center', gap: 9 }}
                        onClick={() => navigate(`${prefix}/${row.vinculoId}/${key}`)}
                      >
                        <span style={{ width: 20, height: 20, borderRadius: 5, background: active ? 'oklch(58% 0.19 258)' : 'oklch(38% 0.05 190)', flex: 'none', fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white' }}>
                          {abbr}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: active ? 'white' : 'oklch(85% 0.02 35)', flex: 1 }}>{label}</span>
                        {!!conteoCategoria && (
                          <span style={{ fontSize: 10, fontWeight: 700, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: 'oklch(58% 0.19 25)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                            {conteoCategoria > 9 ? '9+' : conteoCategoria}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {isTeacher && (
                    <button
                      style={{ textAlign: 'left', padding: '9px 10px', marginTop: 4, borderRadius: 7, fontSize: 12, fontWeight: 600, color: 'oklch(72% 0.16 25)' }}
                      onClick={(e) => { e.stopPropagation(); setDesvinculando({ vinculoId: row.vinculoId, nombre: row.name }); }}
                    >
                      Desvincular alumno
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {rows.length === 0 && sidebarExpanded && (
          <div style={{ padding: '16px 8px', fontSize: 13, color: 'oklch(78% 0.03 190)', lineHeight: 1.5 }}>{sidebarEmptyText}</div>
        )}
      </div>

      <div style={{ padding: '14px 12px', borderTop: '1px solid oklch(30% 0.06 190)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button style={{ background: 'none', textAlign: 'left', fontSize: 13, color: 'oklch(88% 0.02 190)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }} onClick={a.openSettings}>
          <span>⚙</span>{sidebarExpanded && <span>Configuración</span>}
        </button>
        <button
          style={{ background: 'none', textAlign: 'left', fontSize: 13, color: 'oklch(88% 0.02 190)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}
          onClick={() => { signOut(); a.logout(); navigate('/login', { replace: true }); }}
        >
          <span>⎋</span>{sidebarExpanded && <span>Cerrar sesión</span>}
        </button>
      </div>

      {desvinculando && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'oklch(20% 0 0 / 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}
          onClick={() => !desvincularMutation.isPending && setDesvinculando(null)}
        >
          <div style={{ background: 'white', borderRadius: 14, padding: 28, width: 380, color: 'oklch(22% 0.01 60)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 16 }}>
              ¿Desvincular a {desvinculando.nombre}?
            </div>
            <div style={{ fontSize: 14, color: 'oklch(45% 0.01 60)', marginBottom: 16 }}>
              Esta acción es irreversible: se borran también sus tareas, exámenes, material, calificaciones y el historial de chat con este alumno.
            </div>
            {desvincularMutation.isError && (
              <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginBottom: 12 }}>
                No se pudo desvincular. Intenta de nuevo.
              </div>
            )}
            <button
              style={{ width: '100%', padding: 11, borderRadius: 8, background: 'oklch(55% 0.18 25)', color: 'white', fontWeight: 700, fontSize: 14 }}
              onClick={confirmarDesvincular}
              disabled={desvincularMutation.isPending}
            >
              {desvincularMutation.isPending ? 'Desvinculando...' : 'Sí, desvincular'}
            </button>
            <button
              style={{ width: '100%', marginTop: 8, padding: 9, background: 'none', fontSize: 13, color: 'oklch(50% 0.01 60)' }}
              onClick={() => setDesvinculando(null)}
              disabled={desvincularMutation.isPending}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
