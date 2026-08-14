import { Link } from 'react-router-dom';

export default function NoEncontrado() {
  return (
    <div style={{ width: '100%', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'oklch(97% 0.008 220)', color: 'oklch(35% 0.01 60)' }}>
      <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 20 }}>Página no encontrada</div>
      <Link to="/" style={{ fontSize: 14, fontWeight: 600 }}>Volver al inicio</Link>
    </div>
  );
}
