import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth.jsx';
import { Layout } from './components/Layout.jsx';
import { AdminCategories } from './pages/AdminCategories.jsx';
import { AdminEvents } from './pages/AdminEvents.jsx';
import { Events } from './pages/Events.jsx';
import { Login } from './pages/Login.jsx';
import { NewEvent } from './pages/NewEvent.jsx';

export function App() {
  const { user, loading } = useAuth();
  if (loading) return <p className="splash" role="status">Loading…</p>;
  if (!user) return <Login />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Events key="all" />} />
        <Route path="/mine" element={<Events key="mine" mine />} />
        <Route path="/new" element={<NewEvent />} />
        {user.role === 'admin' && (
          <>
            <Route path="/admin/events" element={<AdminEvents />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
