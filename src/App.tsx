import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import KursleiterPage from '@/pages/KursleiterPage';
import AnmeldungenPage from '@/pages/AnmeldungenPage';
import KursePage from '@/pages/KursePage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="kursleiter" element={<KursleiterPage />} />
          <Route path="anmeldungen" element={<AnmeldungenPage />} />
          <Route path="kurse" element={<KursePage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}