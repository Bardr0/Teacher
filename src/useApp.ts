import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { type AppState, initialState } from './state';
import { addDays, fmtDate, todayIso } from './utils';
import type { Profesor, Role, Student } from './types';
import { generarCodigo, usarCodigo } from './lib/codigosService';
import type { VinculoConNombre } from './lib/vinculosService';

type Updater = Partial<AppState> | ((s: AppState) => Partial<AppState>);
type SignUpProfesorFn = (email: string, password: string, nombre: string) => Promise<{ error: { message: string } | null }>;

export function useApp(
  realRole: Role,
  vinculos: VinculoConNombre[] | undefined,
  vinculoId: string | undefined,
  signUpProfesor: SignUpProfesorFn,
  queryClient: QueryClient,
) {
  const [state, setState] = useState<AppState>(initialState);
  const toastTimer = useRef<number | undefined>(undefined);

  function patch(u: Updater) {
    setState((s) => ({ ...s, ...(typeof u === 'function' ? u(s) : u) }));
  }

  // Hidrata students/profesores desde los vínculos reales de Supabase.
  // Conserva las tareas/exámenes/etc. locales de un vínculo que ya tenía datos;
  // los vínculos nuevos arrancan con esas listas vacías (todavía no hay backend
  // real para tareas/exámenes/cuestionarios/chat/boletas — ver notas de la Etapa 3).
  // La selección ya no vive acá — viene de :vinculoId en la URL.
  useEffect(() => {
    if (!vinculos) return;
    if (realRole === 'profesor') {
      patch((s) => {
        const existing = new Map(s.students.map((st) => [st.vinculoId, st]));
        const merged: Student[] = vinculos.map((v, i) => existing.get(v.vinculoId) ?? {
          id: i + 1, vinculoId: v.vinculoId, alumnoId: v.usuarioId, name: v.nombre, sub: '', payment: 'pendiente',
          tasks: [], exams: [], cuestionarios: [], chat: [], boletas: [],
        });
        return { students: merged };
      });
    } else if (realRole === 'alumno') {
      patch((s) => {
        const existing = new Map(s.profesores.map((p) => [p.vinculoId, p]));
        const merged: Profesor[] = vinculos.map((v, i) => existing.get(v.vinculoId) ?? {
          id: i + 1, vinculoId: v.vinculoId, name: v.nombre, sub: '',
          tasks: [], exams: [], materials: [], cuestionarios: [], chat: [], boletas: [],
        });
        return { profesores: merged };
      });
    }
  }, [vinculos, realRole]);

  function toast(text: string) {
    patch({ toast: text });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => patch({ toast: null }), 2600);
  }

  function closeModals() {
    patch({
      showCodeModal: false, generatedCode: null, generatingCode: false, showAddProfesorModal: false, addCodeError: '',
      showPayModal: false, payingBoletaId: null, showSettings: false,
      showEntregaModal: false, entregaTareaId: null, entregaVinculoId: null, entregaKind: null,
      showCalificarModal: false, calificarTareaId: null, calificarVinculoId: null, calificarKind: null,
    });
  }

  // ---- sidebar ----
  function toggleSidebar() { patch((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })); }
  function toggleMenuExpanded() { patch((s) => ({ menuExpanded: !s.menuExpanded })); }

  // ---- auth ----
  function setAuthRoleProfesor() {
    patch((s) => ({
      authRole: 'profesor', authError: '',
      authForm: s.authMode === 'login' ? { ...s.authForm, email: 'carla.reyes@example.com', password: 'demo1234' } : s.authForm,
    }));
  }
  function setAuthRoleAlumno() {
    patch((s) => ({
      authRole: 'alumno', authError: '',
      authForm: s.authMode === 'login' ? { ...s.authForm, email: 'mateo.salinas@example.com', password: 'demo1234' } : s.authForm,
    }));
  }
  function setAuthModeLogin() {
    patch((s) => ({
      authMode: 'login', authStep: 'form', authError: '',
      authForm: { ...s.authForm, email: s.authRole === 'profesor' ? 'carla.reyes@example.com' : 'mateo.salinas@example.com', password: 'demo1234' },
    }));
  }
  function setAuthModeRegistro() {
    patch({ authMode: 'registro', authStep: 'form', authError: '', authForm: { name: '', email: '', phone: '', password: '' } });
  }
  function setAuthName(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, name: e.target.value } })); }
  function setAuthEmail(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, email: e.target.value } })); }
  function setAuthPhone(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, phone: e.target.value } })); }
  function setAuthPassword(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, password: e.target.value } })); }
  function setCardNumber(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ cardForm: { ...s.cardForm, number: e.target.value } })); }
  function setCardExp(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ cardForm: { ...s.cardForm, exp: e.target.value } })); }
  function setCardCvv(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ cardForm: { ...s.cardForm, cvv: e.target.value } })); }

  function submitRegister() {
    const f = state.authForm;
    if (!f.name.trim()) { patch({ authError: 'Ingresa tu nombre.' }); return; }
    if (!f.email.includes('@')) { patch({ authError: 'Ingresa un correo válido.' }); return; }
    if (f.password.length < 6) { patch({ authError: 'La contraseña debe tener al menos 6 caracteres.' }); return; }
    patch({ authStep: 'plan', authError: '' });
  }

  function selectPlan(key: 'mensual' | 'semestral') { return () => patch({ selectedPlanKey: key, authStep: 'pago' }); }

  async function submitPayment() {
    const c = state.cardForm;
    if (c.number.replace(/\s/g, '').length < 12) { patch({ authError: 'Número de tarjeta inválido.' }); return; }
    if (!c.exp || !c.cvv) { patch({ authError: 'Completa vencimiento y CVV.' }); return; }
    patch({ paying: true, authError: '' });

    // El pago sigue simulado (sin Culqi todavía), pero la cuenta ya se crea
    // de verdad acá — antes nunca se llamaba a signUpProfesor() y por eso
    // el profesor nunca aparecía en Authentication > Users ni recibía el
    // correo de confirmación.
    const f = state.authForm;
    const { error } = await signUpProfesor(f.email, f.password, f.name);
    if (error) {
      patch({ paying: false, authError: error.message });
      return;
    }

    const plan = state.selectedPlanKey === 'semestral'
      ? { name: 'Plan Semestral', price: 'S/ 259.00 / semestre', renews: '11 feb 2027' }
      : { name: 'Plan Mensual', price: 'S/ 49.00 / mes', renews: '11 set 2026' };
    patch((s) => ({
      paying: false, profesorOnboardingDone: true,
      teacher: { ...s.teacher, name: s.authForm.name, email: s.authForm.email, phone: s.authForm.phone, plan },
      students: [],
    }));
  }

  function logout() {
    patch({
      authMode: 'login', authForm: { name: '', email: '', phone: '', password: '' }, authStep: 'form', authError: '',
      profesorOnboardingDone: false,
    });
  }

  // ---- selection ----
  // La selección viene de :vinculoId en la URL (ver App.tsx), no de estado interno.
  function expandMenu() { patch({ menuExpanded: true }); }

  function getSelStudent(): Student | undefined { return state.students.find((s) => s.vinculoId === vinculoId); }
  function getSelProfesor(): Profesor | undefined { return state.profesores.find((p) => p.vinculoId === vinculoId); }
  function getSelEntity(): Student | Profesor | undefined { return vinculoId ? (realRole === 'profesor' ? getSelStudent() : getSelProfesor()) : undefined; }

  function openAddAction() { return realRole === 'profesor' ? () => patch({ showCodeModal: true }) : () => patch({ showAddProfesorModal: true }); }
  function openSettings() {
    patch({ showSettings: true });
  }
  function changePlan() { toast('Cambio de plan disponible próximamente.'); }

  // ---- code generation ----
  function setCodeModeUnico() { patch((s) => ({ codeOptions: { ...s.codeOptions, mode: 'unico' } })); }
  function setCodeModeMultiple() { patch((s) => ({ codeOptions: { ...s.codeOptions, mode: 'multiple' } })); }
  function toggleCodeExpira() { patch((s) => ({ codeOptions: { ...s.codeOptions, expira: !s.codeOptions.expira } })); }
  function setCodeDias(e: ChangeEvent<HTMLInputElement>) { const v = parseInt(e.target.value) || 1; patch((s) => ({ codeOptions: { ...s.codeOptions, dias: v } })); }
  async function generateCode() {
    patch({ generatingCode: true });
    try {
      const fechaExpiracion = state.codeOptions.expira ? addDays(todayIso(), state.codeOptions.dias) : null;
      const usosMaximos = state.codeOptions.mode === 'unico' ? 1 : null;
      const result = await generarCodigo({ usosMaximos, fechaExpiracion });
      patch({ generatedCode: result.codigo, generatingCode: false });
    } catch (err) {
      patch({ generatingCode: false });
      toast(err instanceof Error ? err.message : 'No se pudo generar el código.');
    }
  }
  function copyCode() {
    try { navigator.clipboard.writeText(state.generatedCode ?? ''); } catch { /* ignore */ }
    toast('Código copiado.');
  }

  // ---- add profesor (alumno) ----
  function setAddCodeInput(e: ChangeEvent<HTMLInputElement>) { patch({ addCodeInput: e.target.value, addCodeError: '' }); }
  async function submitAddCode() {
    const code = state.addCodeInput.trim().toUpperCase();
    patch({ addingCode: true, addCodeError: '' });
    try {
      await usarCodigo(code);
      patch({ addingCode: false, showAddProfesorModal: false, addCodeInput: '' });
      // Invalida por prefijo (sin el id) porque acá no tenemos el usuarioId
      // a mano — solo hay una sesión de alumno por pestaña, así que alcanza.
      queryClient.invalidateQueries({ queryKey: ['vinculos', 'alumno'] });
      toast('¡Vinculado correctamente!');
    } catch (err) {
      patch({ addingCode: false, addCodeError: err instanceof Error ? err.message : 'Código inválido o expirado. Verifica con tu profesor.' });
    }
  }

  // ---- tasks / exams ----
  function openEntrega(kind: 'task' | 'exam', id: string, vinculoId: string) {
    return () => patch({ showEntregaModal: true, entregaKind: kind, entregaTareaId: id, entregaVinculoId: vinculoId });
  }
  function openCalificar(kind: 'task' | 'exam', id: string, vinculoId: string) {
    return () => patch({ showCalificarModal: true, calificarKind: kind, calificarTareaId: id, calificarVinculoId: vinculoId });
  }

  // ---- boletas ----
  function toggleNewBoleta() { patch((s) => ({ showNewBoletaForm: !s.showNewBoletaForm, newBoletaDraft: { concepto: '', monto: '', fechaLimite: '', recordatorio: true } })); }
  function setNewBoletaConcepto(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, concepto: e.target.value } })); }
  function setNewBoletaMonto(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, monto: e.target.value } })); }
  function setNewBoletaFechaLimite(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, fechaLimite: e.target.value } })); }
  function toggleBoletaRecordatorio() { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, recordatorio: !s.newBoletaDraft.recordatorio } })); }
  function saveNewBoleta() {
    const d = state.newBoletaDraft; if (!d.concepto.trim() || !d.monto || !d.fechaLimite) return;
    const monto = d.monto.startsWith('S/') ? d.monto : 'S/ ' + parseFloat(d.monto).toFixed(2);
    patch((s) => ({
      students: s.students.map((st) => st.vinculoId !== vinculoId ? st : {
        ...st, boletas: [{ id: Date.now(), concepto: d.concepto, monto, fechaLimite: d.fechaLimite, estado: 'pendiente', recordatorio: d.recordatorio, metodo: null, fechaPago: null }, ...st.boletas],
      }),
      showNewBoletaForm: false,
    }));
    toast('Boleta creada.');
  }
  function remindBoleta(_id: number) { return () => toast('Recordatorio enviado.'); }
  function confirmManual(id: number) {
    return () => {
      patch((s) => ({
        students: s.students.map((st) => st.vinculoId !== vinculoId ? st : {
          ...st, boletas: st.boletas.map((b) => b.id !== id ? b : { ...b, estado: 'pagado' as const, metodo: b.metodo || 'Transferencia', fechaPago: fmtDate(todayIso()) }),
        }),
      }));
      toast('Pago confirmado manualmente.');
    };
  }

  function openPay(id: number) { return () => patch({ showPayModal: true, payingBoletaId: id, payMethod: 'yape', payProcessing: false }); }
  function setPayMethodYape() { patch({ payMethod: 'yape' }); }
  function setPayMethodPlin() { patch({ payMethod: 'plin' }); }
  function confirmPayment() {
    patch({ payProcessing: true });
    const id = state.payingBoletaId, metodo = state.payMethod === 'yape' ? 'Yape' : 'Plin';
    setTimeout(() => {
      patch((s) => ({
        profesores: s.profesores.map((p) => p.vinculoId !== vinculoId ? p : {
          ...p, boletas: p.boletas.map((b) => b.id !== id ? b : { ...b, estado: 'pagado' as const, metodo, fechaPago: fmtDate(todayIso()) }),
        }),
        showPayModal: false, payingBoletaId: null, payProcessing: false,
      }));
      toast('Pago confirmado.');
    }, 1200);
  }
  function uploadComprobante(id: number) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0]; if (!f) return;
      patch((s) => ({
        profesores: s.profesores.map((p) => p.vinculoId !== vinculoId ? p : {
          ...p, boletas: p.boletas.map((b) => b.id !== id ? b : { ...b, estado: 'revision' as const }),
        }),
      }));
      toast('Comprobante enviado, esperando confirmación del profesor.');
    };
  }

  const actions = {
    toggleSidebar, toggleMenuExpanded, toast, closeModals,
    setAuthRoleProfesor, setAuthRoleAlumno, setAuthModeLogin, setAuthModeRegistro,
    setAuthName, setAuthEmail, setAuthPhone, setAuthPassword, setCardNumber, setCardExp, setCardCvv,
    submitRegister, selectPlan, submitPayment,
    logout,
    expandMenu,
    openAddAction, openSettings,
    changePlan,
    setCodeModeUnico, setCodeModeMultiple, toggleCodeExpira, setCodeDias, generateCode, copyCode,
    setAddCodeInput, submitAddCode,
    openEntrega, openCalificar,
    toggleNewBoleta, setNewBoletaConcepto, setNewBoletaMonto, setNewBoletaFechaLimite, toggleBoletaRecordatorio, saveNewBoleta,
    remindBoleta, confirmManual,
    openPay, setPayMethodYape, setPayMethodPlin, confirmPayment, uploadComprobante,
  };

  const isTeacher = realRole === 'profesor';
  const entity = getSelEntity();

  return { state, actions, isTeacher, entity };
}

export type Actions = ReturnType<typeof useApp>['actions'];
