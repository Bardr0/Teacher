import type { CSSProperties, MouseEvent } from 'react';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import type { Profesor, Student } from '../types';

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
  const notif = isTeacher ? state.teacher.notif : state.student.notif;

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
              type="text" value={state.addCodeInput} onChange={a.setAddCodeInput} placeholder="Ej. REYES2024"
              style={{ width: '100%', padding: 12, border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 16, textAlign: 'center', letterSpacing: '0.06em', fontWeight: 700 }}
            />
            {state.addCodeError && <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)', marginTop: 10 }}>{state.addCodeError}</div>}
            <button style={primaryBtn} onClick={a.submitAddCode}>Vincular</button>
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

      {state.showGradeModal && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={dialog} onClick={stop}>
            <div style={title}>Calificar</div>
            <label style={label}>Nota (sobre 20)</label>
            <input type="number" value={state.gradeDraft.score} onChange={a.setGradeScore} style={{ ...textInput, marginBottom: 12 }} />
            <label style={label}>Comentario</label>
            <textarea value={state.gradeDraft.comment} onChange={a.setGradeComment} rows={3} style={{ ...textInput, resize: 'vertical' }} />
            <button
              style={primaryBtn} onClick={a.saveGrade}
              disabled={state.gradeDraft.score === '' || isNaN(parseFloat(state.gradeDraft.score)) || parseFloat(state.gradeDraft.score) < 0 || parseFloat(state.gradeDraft.score) > 20}
            >
              Guardar calificación
            </button>
            <button style={cancelBtn} onClick={a.closeModals}>Cancelar</button>
          </div>
        </div>
      )}

      {state.showSubmitModal && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={dialog} onClick={stop}>
            <div style={title}>Entregar</div>
            <textarea
              value={state.submitDraft} onChange={a.setSubmitDraft} rows={3} placeholder="Escribe tu respuesta o describe el archivo adjunto"
              style={{ width: '100%', padding: '11px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14, resize: 'vertical' }}
            />
            <label style={{ display: 'inline-block', marginTop: 10, padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }}>
              Adjuntar archivo
              <input type="file" style={{ display: 'none' }} onChange={a.attachSubmitFile} />
            </label>
            {state.submitFileName && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 8 }}>Adjunto: {state.submitFileName}</div>}
            <button style={primaryBtn} onClick={a.saveSubmit} disabled={!state.submitDraft.trim() && !state.submitFileName}>Entregar</button>
            <button style={cancelBtn} onClick={a.closeModals}>Cancelar</button>
          </div>
        </div>
      )}

      {state.showSettings && (
        <div style={overlay} onClick={a.closeModals}>
          <div style={{ ...dialog, width: 420, maxHeight: '80vh', overflowY: 'auto' }} onClick={stop}>
            <div style={title}>Configuración</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)', marginBottom: 10 }}>Datos personales</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              <input type="text" value={state.settingsForm.name} onChange={a.setSettingsName} style={{ padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              <input type="text" value={state.settingsForm.email} onChange={a.setSettingsEmail} style={{ padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              <input type="text" value={state.settingsForm.phone} onChange={a.setSettingsPhone} style={{ padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)', marginBottom: 10 }}>Notificaciones</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                Nuevas tareas/exámenes<input type="checkbox" checked={notif.tareas} onChange={a.toggleNotifTareas} />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                Mensajes de chat<input type="checkbox" checked={notif.mensajes} onChange={a.toggleNotifMensajes} />
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
                Pagos y boletas<input type="checkbox" checked={notif.pagos} onChange={a.toggleNotifPagos} />
              </label>
            </div>
            {isTeacher && (
              <>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)', marginBottom: 10 }}>Plan de suscripción</div>
                <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, padding: 14, marginBottom: 20 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{state.teacher.plan.name} — {state.teacher.plan.price}</div>
                  <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 4 }}>Renueva el {state.teacher.plan.renews}</div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                    <button style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }} onClick={a.changePlan}>Cambiar plan</button>
                    <button style={{ padding: '8px 14px', borderRadius: 7, background: 'none', fontSize: 12, color: 'oklch(55% 0.18 25)', fontWeight: 600 }} onClick={a.cancelPlan}>Cancelar suscripción</button>
                  </div>
                </div>
              </>
            )}
            <button style={{ width: '100%', padding: 11, borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14 }} onClick={a.saveSettings}>Guardar cambios</button>
            <button style={cancelBtn} onClick={a.closeModals}>Cerrar</button>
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
