import { useState, type CSSProperties } from 'react';
import type { PreguntaDraft } from '../lib/cuestionariosService';

const textInput: CSSProperties = { padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 };

// Armado de preguntas pregunta-por-pregunta, extraído de TareasTab (donde
// vivía inline) para poder reutilizarlo también en ExamenesTab (examen
// tipo cuestionario). El título del cuestionario y el botón de submit
// final quedan afuera — son del formulario contenedor, no del builder.
export default function CuestionarioBuilder({
  value,
  onChange,
}: {
  value: PreguntaDraft[];
  onChange: (preguntas: PreguntaDraft[]) => void;
}) {
  const [qEnunciado, setQEnunciado] = useState('');
  const [qTipo, setQTipo] = useState<'auto' | 'manual'>('auto');
  const [qOpciones, setQOpciones] = useState(['', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);

  function resetPreguntaDraft() {
    setQEnunciado('');
    setQTipo('auto');
    setQOpciones(['', '']);
    setQCorrectIndex(0);
  }

  function setQOpcion(i: number, val: string) {
    setQOpciones((prev) => { const next = [...prev]; next[i] = val; return next; });
  }
  function addQOpcion() {
    setQOpciones((prev) => (prev.length >= 4 ? prev : [...prev, '']));
  }
  function removeQOpcion(i: number) {
    if (qOpciones.length <= 2) return;
    const next = qOpciones.filter((_, idx) => idx !== i);
    setQOpciones(next);
    setQCorrectIndex((c) => (c >= next.length ? 0 : c));
  }

  function handleAgregarPregunta() {
    if (!qEnunciado.trim()) return;
    if (qTipo === 'auto' && qOpciones.filter((o) => o.trim()).length < 2) return;
    onChange([...value, {
      tipo: qTipo,
      enunciado: qEnunciado,
      opciones: qTipo === 'auto' ? qOpciones : undefined,
      respuestaCorrecta: qTipo === 'auto' ? qOpciones[qCorrectIndex] : undefined,
    }]);
    resetPreguntaDraft();
  }

  function handleQuitarPregunta(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <>
      {value.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {value.map((q, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'oklch(96% 0.006 60)', borderRadius: 7, fontSize: 13 }}>
              <span>{q.enunciado} ({q.tipo === 'auto' ? 'Automática' : 'Manual'})</span>
              <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12, fontWeight: 600 }} onClick={() => handleQuitarPregunta(i)}>Quitar</button>
            </div>
          ))}
        </div>
      )}

      <div style={{ borderTop: '1px solid oklch(93% 0.006 60)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)' }}>Nueva pregunta</div>
        <textarea value={qEnunciado} onChange={(e) => setQEnunciado(e.target.value)} placeholder="Escribe la pregunta" rows={2} style={{ ...textInput, resize: 'vertical' }} />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button style={{ padding: '8px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, background: qTipo === 'auto' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: qTipo === 'auto' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={() => setQTipo('auto')}>
            Calificación automática
          </button>
          <button style={{ padding: '8px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, background: qTipo === 'manual' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: qTipo === 'manual' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={() => setQTipo('manual')}>
            Calificación manual
          </button>
        </div>
        {qTipo === 'auto' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Marca la opción correcta:</div>
            {qOpciones.map((val, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="radio" checked={qCorrectIndex === i} onChange={() => setQCorrectIndex(i)} />
                <input type="text" value={val} onChange={(e) => setQOpcion(i, e.target.value)} placeholder="Opción" style={{ flex: 1, padding: '8px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 7, fontSize: 13 }} />
                {qOpciones.length > 2 && (
                  <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12 }} onClick={() => removeQOpcion(i)}>✕</button>
                )}
              </div>
            ))}
            {qOpciones.length < 4 && (
              <button style={{ background: 'none', color: 'oklch(58% 0.19 258)', fontSize: 12, fontWeight: 600, textAlign: 'left' }} onClick={addQOpcion}>+ Agregar opción</button>
            )}
          </div>
        )}
        <button
          style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(96% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}
          onClick={handleAgregarPregunta}
          disabled={!qEnunciado.trim() || (qTipo === 'auto' && qOpciones.filter((o) => o.trim()).length < 2)}
        >
          + Agregar pregunta al cuestionario
        </button>
      </div>
    </>
  );
}
