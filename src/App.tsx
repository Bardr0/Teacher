import { useApp } from './useApp';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import MainPanel from './components/MainPanel';
import Modals from './components/Modals';

export default function App() {
  const { state, actions, isTeacher, entity } = useApp();
  const gridCols = state.sidebarCollapsed ? '76px 1fr' : '280px 1fr';

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: 'oklch(97% 0.008 220)', color: 'oklch(22% 0.01 60)' }}>
      {state.screen === 'auth' && <AuthScreen state={state} actions={actions} />}

      {state.screen === 'app' && (
        <div style={{ display: 'grid', gridTemplateColumns: gridCols, minHeight: '100vh' }}>
          <Sidebar state={state} actions={actions} isTeacher={isTeacher} />
          <MainPanel state={state} actions={actions} isTeacher={isTeacher} entity={entity} />
        </div>
      )}

      <Modals state={state} actions={actions} isTeacher={isTeacher} entity={entity} />
    </div>
  );
}
