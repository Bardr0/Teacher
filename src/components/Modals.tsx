import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import type { Profesor, Student } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useCalificarTareaMutation, useEntregarTareaMutation } from '../hooks/useTareas';
import { useCalificarExamenMutation, useEntregarExamenMutation } from '../hooks/useExamenes';
import {
  useActualizarCorreoMutation,
  useActualizarDatosBasicosMutation,
  useActualizarNotificacionesMutation,
  useCancelarSuscripcionMutation,
  usePerfilQuery,
  useSuscripcionQuery,
} from '../hooks/useCuenta';

const overlay: CSSProperties = {
  position: 'fixed', inset: 0, background: 'oklch(20% 0 0 / 0.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
};
const dialog: CSSProperties = { background: 'white', borderRadius: 14, padding: 28, width: 380 };
const title: CSSProperties = { fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 16 };
const label: CSSProperties = { fontSize: 13, fontWeight: 600, color: 'oklch(45% 0.01 60)' };
const textInput: CSSProperties = { width: '100%', marginTop: 6, padding: '11px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 };
const primaryBtn: CSSProperties = { width: '100%', marginTop: 16, padding: 11, borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14 };
const cancelBtn: CSSProperties = { width: '100%', marginTop: 8, padding: 9, background: 'none', fontSize: 13, color: 'oklch(50% 0.01 60)' };
const stop = (e: MouseEvent) => e.stopPropagation();

export default function Modals({ state, actions: a, isTeacher, entity }: { state: AppState; actions: Actions; isTeacher: boolean; entity: Student | Profesor | undefined }) {
  const payingBoleta = entity?.boletas.find((b) => b.id === state.payingBoletaId);

  const { session, usuario } = useAuth();
  const perfilQuery = usePerfilQuery(usuario?.id ?? '');
  const actualizarDatosBasicosMutation = useActualizarDatosBasicosMutation(usuario?.id ?? '');
  const actualizarCorreoMutation = useActualizarCorreoMutation();
  const actualizarNotificacionesMutation = useActualizarNotificacionesMutation(usuario?.id ?? '');
  const suscripcionQuery = useSuscripcionQuery(usuario?.id ?? '');
  const cancelarSuscripcionMutation = useCancelarSuscripcionMutation(usuario?.id ?? '');
  const [showCancelarSuscripcionModal, setShowCancelarSuscripcionModal] = useState(false);

  function handleConfirmarCancelarSuscripcion() {
    cancelarSuscripcionMutation.mutate(undefined, {
      onSuccess: () => {
        setShowCancelarSuscripcionModal(false);
        a.toast('Tu suscripción fue cancelada.');
      },
    });
  }

  function handleToggleNotif(campo: 'notif_tareas' | 'notif_mensajes' | 'notif_pagos') {
    if (!perfilQuery.data) return;
    actualizarNotificacionesMutation.mutate(
      { [campo]: !perfilQuery.data[campo] },
      { onError: () => a.toast('No se pudo guardar la preferencia. Intenta de nuevo.') },
    );
  }

  const [settingsNombre, setSettingsNombre] = useState('');
  const [settingsTelefono, setSettingsTelefono] = useState('');
  const [settingsCorreo, setSettingsCorreo] = useState('');
  const [correoConfirmacionEnviada, setCorreoConfirmacionEnviada] = useState(false);
  const settingsSeededRef = useRef(false);

  // Igual que el openSettings() original: sembrar los campos una sola vez
  // por apertura del modal, desde el perfil real (nombre/teléfono) y la
  // sesión real (correo — no vive en la tabla usuarios, ver useAuth.ts).
  useEffect(() => {
    if (!state.showSettings) {
      settingsSeededRef.current = false;
      setCorreoConfirmacionEnviada(false);
      return;
    }
    if (settingsSeededRef.current || !perfilQuery.data) return;
    setSettingsNombre(perfilQuery.data.nombre ?? '');
    setSettingsTelefono(perfilQuery.data.telefono ?? '');
    setSettingsCorreo(session?.user?.email ?? '');
    settingsSeededRef.current = true;
  }, [state.showSettings, perfilQuery.data, session]);

  function handleGuardarSettings() {
    if (!usuario) return;

    const cambiosBasicos: { nombre?: string; telefono?: string } = {};
    if (settingsNombre !== (perfilQuery.data?.nombre ?? '')) cambiosBasicos.nombre = settingsNombre;
    if (settingsTelefono !== (perfilQuery.data?.telefono ?? '')) cambiosBasicos.telefono = settingsTelefono;
    if (Object.keys(cambiosBasicos).length > 0) {
      actualizarDatosBasicosMutation.mutate(cambiosBasicos);
    }

    // El correo no cambia de inmediato (Supabase manda un correo de
    // confirmación a la dirección nueva) — si se pidió un cambio de
    // correo, el modal se queda abierto para mostrar ese aviso en vez de
    // cerrarse como si el cambio ya hubiera aplicado, y el campo vuelve a
    // mostrar el correo actual (todavía es el real).
    const correoActual = session?.user?.email ?? '';
    const correoCambio = settingsCorreo.trim() && settingsCorreo.trim() !== correoActual;
    if (correoCambio) {
      actualizarCorreoMutation.mutate(settingsCorreo.trim(), {
        onSuccess: () => {
          setSettingsCorreo(correoActual);
          setCorreoConfirmacionEnviada(true);
        },
      });
      return;
    }

    a.closeModals();
  }

  const entregarTareaMutation = useEntregarTareaMutation(state.entregaVinculoId ?? '');
  const entregarExamenMutation = useEntregarExamenMutation(state.entregaVinculoId ?? '');
  const activeEntregaMutation = state.entregaKind === 'exam' ? entregarExamenMutation : entregarTareaMutation;
  const [entregaComentario, setEntregaComentario] = useState('');
  const [entregaArchivo, setEntregaArchivo] = useState<File | null>(null);

  function cerrarEntrega() {
    a.closeModals();
    setEntregaComentario('');
    setEntregaArchivo(null);
  }

  function handleEntregar() {
    if (!state.entregaTareaId || !state.entregaVinculoId) return;
    activeEntregaMutation.mutate(
      { id: state.entregaTareaId, archivo: entregaArchivo, comentario: entregaComentario.trim() || null },
      { onSuccess: cerrarEntrega },
    );
  }

  const calificarTareaMutation = useCalificarTareaMutation(state.calificarVinculoId ?? '');
  const calificarExamenMutation = useCalificarExamenMutation(state.calificarVinculoId ?? '');
  const activeCalificarMutation = state.calificarKind === 'exam' ? calificarExamenMutation : calificarTareaMutation;
  const [calificarNota, setCalificarNota] = useState('');
  const [calificarAnotaciones, setCalificarAnotaciones] = useState('');
  const calificarNotaInvalida = calificarNota === '' || isNaN(parseFloat(calificarNota)) || parseFloat(calificarNota) < 0 || parseFloat(calificarNota) > 20;

  function cerrarCalificar() {
    a.closeModals();
    setCalificarNota('');
    setCalificarAnotaciones('');
  }

  function handleCalificar() {
    if (!state.calificarTareaId || !state.calificarVinculoId || calificarNotaInvalida) return;
    activeCalificarMutation.mutate(
      { id: state.calificarTareaId, nota: parseFloat(calificarNota), anotaciones: calificarAnotaciones },
      { onSuccess: cerrarCalificar },
    );
  }

  return (
    <>
      {state.showCodeModal && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={{ ...dialog, width: 400 }} onClick={stop}>
            <div style={title}>Generar código de vinculación</div>
            {state.generatedCode ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 800, fontSize: 26, letterSpacing: '0.06em', background: 'oklch(96% 0.006 60)', borderRadius: 10, padding: 16 }}>
                  {state.generatedCode}
                </div>
                <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginTop: 10 }}>
                  {state.codeOptions.mode === 'unico' ? 'Un solo uso' : 'Múltiples usos'}
                  {state.codeOptions.expira ? ' · vence en ' + state.codeOptions.dias + ' días' : ''}
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <button style={{ flex: 1, padding: 10, borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 13, fontWeight: 600 }} onClick={a.copyCode}>Copiar código</button>
                  <button style={{ flex: 1, padding: 10, borderRadius: 8, background: 'oklch(58% 0.12 165)', color: 'white', fontSize: 13, fontWeight: 600 }} onClick={a.shareCodeWhatsapp}>Enviar por WhatsApp</button>
                </div>
                <button style={{ marginTop: 14, background: 'none', fontSize: 13, color: 'oklch(50% 0.01 60)' }} onClick={a.closeModals}>Cerrar</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={label}>Uso del código</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    style={{ flex: 1, padding: 9, borderRadius: 8, fontSize: 13, fontWeight: 600, background: state.codeOptions.mode === 'unico' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: state.codeOptions.mode === 'unico' ? 'white' : 'oklch(35% 0.01 60)' }}
                    onClick={a.setCodeModeUnico}
                  >
                    Un solo uso
                  </button>
                  <button
                    style={{ flex: 1, padding: 9, borderRadius: 8, fontSize: 13, fontWeight: 600, background: state.codeOptions.mode === 'multiple' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: state.codeOptions.mode === 'multiple' ? 'white' : 'oklch(35% 0.01 60)' }}
                    onClick={a.setCodeModeMultiple}
                  >
                    Múltiples usos
                  </button>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'oklch(45% 0.01 60)' }}>
                  <input type="checkbox" checked={state.codeOptions.expira} onChange={a.toggleCodeExpira} /> Con expiración
                </label>
                {state.codeOptions.expira && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="number" value={state.codeOptions.dias} onChange={a.setCodeDias} style={{ width: 70, padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
                    <span style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>días de vigencia</span>
                  </div>
                )}
                <button style={{ ...primaryBtn, marginTop: 6 }} onClick={a.generateCode} disabled={state.generatingCode}>
                  {state.generatingCode ? 'Generando...' : 'Generar código'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {state.showAddProfesorModal && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={dialog} onClick={stop}>
            <div style={{ ...title, marginBottom: 6 }}>Agregar profesor</div>
            <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginBottom: 18 }}>Ingresa el código que te compartió tu profesor.</div>
            <input
              type="text" value={state.addCodeInput} onChange={a.setAddCodeInput} placeholder="Ej. NODO-AB1234"
              style={{ width: '100%', padding: 12, border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 16, textAlign: 'center', letterSpacing: '0.06em', fontWeight: 700 }}
            />
            {state.addCodeError && <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginTop: 10 }}>{state.addCodeError}</div>}
            <button style={primaryBtn} onClick={a.submitAddCode} disabled={state.addingCode}>
              {state.addingCode ? 'Vinculando...' : 'Vincular'}
            </button>
            <button style={cancelBtn} onClick={a.closeModals}>Cancelar</button>
          </div>
        </div>
      )}

      {state.showPayModal && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={dialog} onClick={stop}>
            <div style={{ ...title, marginBottom: 4 }}>Pagar boleta</div>
            <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginBottom: 18 }}>{payingBoleta?.concepto ?? ''} · {payingBoleta?.monto ?? ''}</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <button style={{ flex: 1, padding: 10, borderRadius: 8, fontSize: 13, fontWeight: 700, background: state.payMethod === 'yape' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: state.payMethod === 'yape' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={a.setPayMethodYape}>Yape</button>
              <button style={{ flex: 1, padding: 10, borderRadius: 8, fontSize: 13, fontWeight: 700, background: state.payMethod === 'plin' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: state.payMethod === 'plin' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={a.setPayMethodPlin}>Plin</button>
            </div>
            <div style={{ background: 'repeating-linear-gradient(45deg, oklch(94% 0.006 60), oklch(94% 0.006 60) 10px, oklch(97% 0.008 220) 10px, oklch(97% 0.008 220) 20px)', borderRadius: 10, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontFamily: 'monospace', fontSize: 12, color: 'oklch(45% 0.01 60)', textAlign: 'center' }}>
                QR de pago<br />{state.payMethod === 'yape' ? 'Yape' : 'Plin'} — pasarela integrada
              </div>
            </div>
            <button style={{ ...primaryBtn, background: 'oklch(58% 0.12 165)' }} onClick={a.confirmPayment} disabled={state.payProcessing}>
              {state.payProcessing ? 'Confirmando...' : 'Ya pagué, confirmar'}
            </button>
            <button style={cancelBtn} onClick={a.closeModals}>Cancelar</button>
          </div>
        </div>
      )}

      {state.showCalificarModal && (
        <div style={overlay} onClick={cerrarCalificar}>
          <div style={dialog} onClick={stop}>
            <div style={title}>Calificar</div>
            <label style={label}>Nota (sobre 20)</label>
            <input type="number" value={calificarNota} onChange={(e) => setCalificarNota(e.target.value)} style={{ ...textInput, marginBottom: 12 }} />
            <label style={label}>Comentario</label>
            <textarea value={calificarAnotaciones} onChange={(e) => setCalificarAnotaciones(e.target.value)} rows={3} style={{ ...textInput, resize: 'vertical' }} />
            {activeCalificarMutation.isError && (
              <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginTop: 8 }}>
                {activeCalificarMutation.error instanceof Error ? activeCalificarMutation.error.message : 'No se pudo calificar.'}
              </div>
            )}
            <button style={primaryBtn} onClick={handleCalificar} disabled={calificarNotaInvalida || activeCalificarMutation.isPending}>
              {activeCalificarMutation.isPending ? 'Guardando...' : 'Guardar calificación'}
            </button>
            <button style={cancelBtn} onClick={cerrarCalificar}>Cancelar</button>
          </div>
        </div>
      )}

      {state.showEntregaModal && (
        <div style={overlay} onClick={cerrarEntrega}>
          <div style={dialog} onClick={stop}>
            <div style={title}>Entregar</div>
            <textarea
              value={entregaComentario} onChange={(e) => setEntregaComentario(e.target.value)} rows={3} placeholder="Escribe tu respuesta o describe el archivo adjunto"
              style={{ width: '100%', padding: '11px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14, resize: 'vertical' }}
            />
            <label style={{ display: 'inline-block', marginTop: 10, padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }}>
              Adjuntar archivo
              <input type="file" style={{ display: 'none' }} onChange={(e) => setEntregaArchivo(e.target.files?.[0] ?? null)} />
            </label>
            {entregaArchivo && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 8 }}>Adjunto: {entregaArchivo.name}</div>}
            {activeEntregaMutation.isError && (
              <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginTop: 8 }}>
                {activeEntregaMutation.error instanceof Error ? activeEntregaMutation.error.message : 'No se pudo entregar.'}
              </div>
            )}
            <button
              style={primaryBtn} onClick={handleEntregar}
              disabled={(!entregaComentario.trim() && !entregaArchivo) || activeEntregaMutation.isPending}
            >
              {activeEntregaMutation.isPending ? 'Entregando...' : 'Entregar'}
            </button>
            <button style={cancelBtn} onClick={cerrarEntrega}>Cancelar</button>
          </div>
        </div>
      )}

      {state.showSettings && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={{ ...dialog, width: 420, maxHeight: '80vh', overflowY: 'auto' }} onClick={stop}>
            <div style={title}>Configuración</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)', marginBottom: 10 }}>Datos personales</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
              <input type="text" value={settingsNombre} onChange={(e) => setSettingsNombre(e.target.value)} style={{ padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              <input type="text" value={settingsCorreo} onChange={(e) => setSettingsCorreo(e.target.value)} style={{ padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              <input type="text" value={settingsTelefono} onChange={(e) => setSettingsTelefono(e.target.value)} style={{ padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
            </div>
            {correoConfirmacionEnviada && (
              <div style={{ fontSize: 13, color: 'oklch(40% 0.1 165)', background: 'oklch(94% 0.03 165)', padding: '10px 12px', borderRadius: 8, marginBottom: 14 }}>
                Se envió un correo de confirmación a la nueva dirección. Tu correo actual no cambia hasta que lo confirmes desde ese enlace.
              </div>
            )}
            {(actualizarDatosBasicosMutation.isError || actualizarCorreoMutation.isError) && (
              <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginBottom: 14 }}>
                No se pudieron guardar algunos cambios. Intenta de nuevo.
              </div>
            )}
            <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)', marginBottom: 10 }}>Notificaciones</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                Nuevas tareas/exámenes
                <input type="checkbox" checked={perfilQuery.data?.notif_tareas ?? true} onChange={() => handleToggleNotif('notif_tareas')} />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                Mensajes de chat
                <input type="checkbox" checked={perfilQuery.data?.notif_mensajes ?? true} onChange={() => handleToggleNotif('notif_mensajes')} />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                Pagos y boletas
                <input type="checkbox" checked={perfilQuery.data?.notif_pagos ?? true} onChange={() => handleToggleNotif('notif_pagos')} />
              </label>
            </div>
            {isTeacher && (
              <>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)', marginBottom: 10 }}>Plan de suscripción</div>
                <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, padding: 14, marginBottom: 20 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{state.teacher.plan.name} — {state.teacher.plan.price}</div>
                  <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 4 }}>Renueva el {state.teacher.plan.renews}</div>
                  {suscripcionQuery.data?.estado === 'cancelada' && (
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'oklch(55% 0.18 25)', marginTop: 8 }}>Suscripción cancelada</div>
                  )}
                  <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                    <button style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }} onClick={a.changePlan}>Cambiar plan</button>
                    {suscripcionQuery.data?.estado !== 'cancelada' && (
                      <button style={{ padding: '8px 14px', borderRadius: 7, background: 'none', fontSize: 12, color: 'oklch(55% 0.18 25)', fontWeight: 600 }} onClick={() => setShowCancelarSuscripcionModal(true)}>
                        Cancelar suscripción
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
            <button
              style={{ width: '100%', padding: 11, borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14 }}
              onClick={handleGuardarSettings}
              disabled={actualizarDatosBasicosMutation.isPending || actualizarCorreoMutation.isPending}
            >
              {actualizarDatosBasicosMutation.isPending || actualizarCorreoMutation.isPending ? 'Guardando...' : 'Guardar cambios'}
            </button>
            <button style={cancelBtn} onClick={a.closeModals}>Cerrar</button>
          </div>
        </div>
      )}

      {showCancelarSuscripcionModal && (
        <div
          style={{ ...overlay, zIndex: 60 }}
          onClick={() => !cancelarSuscripcionMutation.isPending && setShowCancelarSuscripcionModal(false)}
        >
          <div style={dialog} onClick={stop}>
            <div style={title}>¿Seguro que quieres cancelar tu suscripción?</div>
            <div style={{ fontSize: 14, color: 'oklch(45% 0.01 60)', marginBottom: 16 }}>
              Esta acción tiene efecto inmediato sobre tu cuenta.
            </div>
            {cancelarSuscripcionMutation.isError && (
              <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginBottom: 12 }}>
                No se pudo cancelar la suscripción. Intenta de nuevo.
              </div>
            )}
            <button
              style={{ width: '100%', padding: 11, borderRadius: 8, background: 'oklch(55% 0.18 25)', color: 'white', fontWeight: 700, fontSize: 14 }}
              onClick={handleConfirmarCancelarSuscripcion}
              disabled={cancelarSuscripcionMutation.isPending}
            >
              {cancelarSuscripcionMutation.isPending ? 'Cancelando...' : 'Confirmar'}
            </button>
            <button
              style={cancelBtn}
              onClick={() => setShowCancelarSuscripcionModal(false)}
              disabled={cancelarSuscripcionMutation.isPending}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {state.toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: 'oklch(22% 0.01 60)', color: 'white', padding: '14px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600, boxShadow: '0 8px 24px oklch(0% 0 0 / 0.2)', animation: 'toastIn 0.2s ease', zIndex: 60 }}>
          {state.toast}
        </div>
      )}
    </>
  );
}
