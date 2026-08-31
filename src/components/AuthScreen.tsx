import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import { useAuth } from '../hooks/useAuth';

const fieldLabel: CSSProperties = { fontSize: 13, fontWeight: 600, color: 'oklch(45% 0.01 60)' };
const fieldInput: CSSProperties = {
  width: '100%', marginTop: 6, padding: '11px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14,
};
const primaryBtn: CSSProperties = {
  marginTop: 6, padding: 12, borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14,
};

const PLANS = [
  { key: 'mensual' as const, name: 'Plan Mensual', price: 'S/ 49.00', sub: 'Facturación mensual, cancela cuando quieras.', badge: null as string | null },
  { key: 'semestral' as const, name: 'Plan Semestral', price: 'S/ 259.00', sub: 'Equivale a S/ 43.17/mes.', badge: 'Ahorra 12%' },
];

export default function AuthScreen({ state, actions: a, roleMismatchError }: { state: AppState; actions: Actions; roleMismatchError?: string | null }) {
  const { signIn, signUpAlumno } = useAuth();
  const navigate = useNavigate();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [registerInfo, setRegisterInfo] = useState('');
  const [registerSubmitting, setRegisterSubmitting] = useState(false);

  async function handleLoginSubmit() {
    setLoginError('');
    setLoginSubmitting(true);
    const { error } = await signIn(loginEmail, loginPassword);
    if (error) setLoginError(error.message);
    setLoginSubmitting(false);
    // La validación de que la pestaña elegida ("Soy profesor"/"Soy alumno")
    // coincide con el rol real de la cuenta vive en AuthGate (routes.tsx),
    // no acá: AuthGate es quien decide si navegar fuera de /login apenas
    // carga la sesión, así que el chequeo tiene que vivir ahí para no
    // competir en una carrera con esa navegación (ver roleMismatchError).
  }

  async function handleAlumnoRegisterSubmit() {
    setRegisterError('');
    setRegisterInfo('');
    setRegisterSubmitting(true);
    const { data, error } = await signUpAlumno(state.authForm.email, state.authForm.password, state.authForm.name);
    if (error) {
      setRegisterError(error.message);
    } else if (!data.session) {
      setRegisterInfo('Revisa tu correo y confirma tu cuenta antes de iniciar sesión.');
    }
    setRegisterSubmitting(false);
  }

  const showLoginForm = state.authMode === 'login';
  const showRegisterForm = state.authMode === 'registro' && state.authStep === 'form';
  const showPlanStep = state.authMode === 'registro' && state.authStep === 'plan';
  const showPaymentStep = state.authMode === 'registro' && state.authStep === 'pago' && !state.profesorOnboardingDone;
  const showConfirmPendingStep = state.authMode === 'registro' && state.authStep === 'pago' && state.profesorOnboardingDone;
  const isAuthRoleProfesor = state.authRole === 'profesor';
  const selectedPlan = PLANS.find((p) => p.key === state.selectedPlanKey);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', minHeight: '100vh' }}>
      <div style={{ background: 'oklch(22% 0.06 190)', color: 'oklch(96% 0.01 190)', padding: '56px 48px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: '-0.02em' }}>Nodo</div>
          <div style={{ marginTop: 56, fontFamily: "'Sora',sans-serif", fontWeight: 600, fontSize: 30, lineHeight: 1.3, maxWidth: 320 }}>
            Cada alumno, su propio espacio de trabajo.
          </div>
          <div style={{ marginTop: 20, fontSize: 15, lineHeight: 1.6, color: 'oklch(88% 0.02 190)', maxWidth: 320 }}>
            Tareas, material, exámenes, calificaciones, chat y cobros — todo organizado por alumno, en un solo lugar.
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[
            'Vincula alumnos con un código, sin exponer tus datos.',
            'Cobra con Yape o Plin desde la misma boleta.',
            'Un chat privado por vínculo, sin mezclar alumnos.',
          ].map((line) => (
            <div key={line} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: 'oklch(74% 0.14 190)', marginTop: 7, flex: 'none' }} />
              <div style={{ fontSize: 14, lineHeight: 1.5, color: 'oklch(90% 0.02 190)' }}>{line}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <div style={{ display: 'flex', background: 'oklch(93% 0.006 60)', borderRadius: 10, padding: 4, marginBottom: 28 }}>
            <button
              style={{ flex: 1, padding: 10, borderRadius: 8, fontWeight: 600, fontSize: 14, background: state.authRole === 'profesor' ? 'white' : 'transparent', color: state.authRole === 'profesor' ? 'oklch(22% 0.06 190)' : 'oklch(48% 0.01 60)' }}
              onClick={a.setAuthRoleProfesor}
            >
              Soy profesor
            </button>
            <button
              style={{ flex: 1, padding: 10, borderRadius: 8, fontWeight: 600, fontSize: 14, background: state.authRole === 'alumno' ? 'white' : 'transparent', color: state.authRole === 'alumno' ? 'oklch(22% 0.06 190)' : 'oklch(48% 0.01 60)' }}
              onClick={a.setAuthRoleAlumno}
            >
              Soy alumno
            </button>
          </div>

          <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid oklch(90% 0.008 60)', marginBottom: 24 }}>
            <button
              style={{ padding: '0 0 12px', background: 'none', fontSize: 15, fontWeight: 600, color: state.authMode === 'login' ? 'oklch(25% 0.01 60)' : 'oklch(55% 0.01 60)', borderBottom: `2px solid ${state.authMode === 'login' ? 'oklch(58% 0.19 258)' : 'transparent'}` }}
              onClick={() => { a.setAuthModeLogin(); navigate('/login', { replace: true }); }}
            >
              Iniciar sesión
            </button>
            <button
              style={{ padding: '0 0 12px', background: 'none', fontSize: 15, fontWeight: 600, color: state.authMode === 'registro' ? 'oklch(25% 0.01 60)' : 'oklch(55% 0.01 60)', borderBottom: `2px solid ${state.authMode === 'registro' ? 'oklch(58% 0.19 258)' : 'transparent'}` }}
              onClick={() => { a.setAuthModeRegistro(); navigate('/registro', { replace: true }); }}
            >
              Registrarme
            </button>
          </div>

          {showLoginForm && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={fieldLabel}>Correo</label>
                <input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="tu@correo.com" style={fieldInput} />
              </div>
              <div>
                <label style={fieldLabel}>Contraseña</label>
                <input type="password" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="••••••••" style={fieldInput} />
              </div>
              {(loginError || roleMismatchError) && <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>{loginError || roleMismatchError}</div>}
              <button style={primaryBtn} onClick={handleLoginSubmit} disabled={loginSubmitting}>
                {loginSubmitting ? 'Entrando...' : 'Entrar'}
              </button>
              <div style={{ fontSize: 12, color: 'oklch(50% 0.01 60)', textAlign: 'center', marginTop: 4 }}>
                Cuenta demo — se inicia sesión con datos ya cargados.
              </div>
            </div>
          )}

          {showRegisterForm && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={fieldLabel}>Nombre completo</label>
                <input type="text" value={state.authForm.name} onChange={a.setAuthName} placeholder="Nombre y apellido" style={fieldInput} />
              </div>
              <div>
                <label style={fieldLabel}>Correo</label>
                <input type="text" value={state.authForm.email} onChange={a.setAuthEmail} placeholder="tu@correo.com" style={fieldInput} />
              </div>
              {isAuthRoleProfesor && (
                <div>
                  <label style={fieldLabel}>Teléfono</label>
                  <input type="text" value={state.authForm.phone} onChange={a.setAuthPhone} placeholder="9XX XXX XXX" style={fieldInput} />
                </div>
              )}
              <div>
                <label style={fieldLabel}>Contraseña</label>
                <input type="password" value={state.authForm.password} onChange={a.setAuthPassword} placeholder="Mínimo 6 caracteres" style={fieldInput} />
              </div>
              {(isAuthRoleProfesor ? state.authError : registerError) && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>{isAuthRoleProfesor ? state.authError : registerError}</div>
              )}
              {!isAuthRoleProfesor && registerInfo && (
                <div style={{ fontSize: 13, color: 'oklch(45% 0.1 165)' }}>{registerInfo}</div>
              )}
              <button
                style={primaryBtn}
                onClick={isAuthRoleProfesor ? a.submitRegister : handleAlumnoRegisterSubmit}
                disabled={!isAuthRoleProfesor && registerSubmitting}
              >
                {isAuthRoleProfesor ? 'Continuar' : registerSubmitting ? 'Creando cuenta...' : 'Crear cuenta gratis'}
              </button>
              {!isAuthRoleProfesor && (
                <div style={{ fontSize: 12, color: 'oklch(50% 0.01 60)', textAlign: 'center', marginTop: 4 }}>
                  Gratis. Luego vinculas a tu profesor con un código.
                </div>
              )}
            </div>
          )}

          {showPlanStep && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 14, color: 'oklch(45% 0.01 60)', marginBottom: 2 }}>Elige tu plan para activar la cuenta.</div>
              {PLANS.map((plan) => {
                const active = state.selectedPlanKey === plan.key;
                return (
                  <button
                    key={plan.key}
                    style={{ textAlign: 'left', border: `1.5px solid ${active ? 'oklch(58% 0.19 258)' : 'oklch(88% 0.008 60)'}`, background: active ? 'oklch(95% 0.035 258)' : 'white', borderRadius: 10, padding: 16, position: 'relative' }}
                    onClick={a.selectPlan(plan.key)}
                  >
                    {plan.badge && (
                      <div style={{ position: 'absolute', top: -9, right: 14, background: 'oklch(58% 0.12 165)', color: 'white', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6 }}>
                        {plan.badge}
                      </div>
                    )}
                    <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 15 }}>{plan.name}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>{plan.price}</div>
                    <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginTop: 2 }}>{plan.sub}</div>
                  </button>
                );
              })}
            </div>
          )}

          {showPaymentStep && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 14, color: 'oklch(45% 0.01 60)' }}>
                Pago de {selectedPlan?.name ?? ''} — {selectedPlan?.price ?? ''}
              </div>
              <div>
                <label style={fieldLabel}>Número de tarjeta</label>
                <input type="text" value={state.cardForm.number} onChange={a.setCardNumber} placeholder="4242 4242 4242 4242" style={fieldInput} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <label style={fieldLabel}>Vencimiento</label>
                  <input type="text" value={state.cardForm.exp} onChange={a.setCardExp} placeholder="MM/AA" style={fieldInput} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={fieldLabel}>CVV</label>
                  <input type="text" value={state.cardForm.cvv} onChange={a.setCardCvv} placeholder="123" style={fieldInput} />
                </div>
              </div>
              {state.authError && <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>{state.authError}</div>}
              <button style={primaryBtn} onClick={a.submitPayment} disabled={state.paying}>
                {state.paying ? 'Procesando...' : 'Pagar y activar cuenta'}
              </button>
            </div>
          )}

          {showConfirmPendingStep && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 17 }}>Cuenta creada</div>
              <div style={{ fontSize: 14, color: 'oklch(45% 0.01 60)', lineHeight: 1.5 }}>
                Revisa tu correo y confirma tu cuenta para poder iniciar sesión.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
