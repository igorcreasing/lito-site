import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
// Add page imports here
import Home from '@/pages/Home';
import Videos from '@/pages/Videos';
import Exams from '@/pages/Exams';
import Dashboard from '@/pages/Dashboard';
import LessonView from '@/pages/LessonView';
import AppLayout from '@/components/AppLayout';
import { ThemeProvider } from '@/components/ThemeProvider';
import { StatsProvider } from '@/components/StatsProvider';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Landing from '@/pages/Landing';
import Inicio from '@/pages/Inicio';
import Redacao from '@/pages/Redacao';
import EssayEditor from '@/pages/EssayEditor';
import Comunidade from '@/pages/Comunidade';
import Settings from '@/pages/Settings';
import SubjectPage from '@/pages/SubjectPage';
import TopicPage from '@/pages/TopicPage';
import QuestionSession from '@/pages/QuestionSession';
import TopicReport from '@/pages/TopicReport';
import Perfil from '@/pages/Perfil';
import PublicProfile from '@/pages/PublicProfile';
import Amigos from '@/pages/Amigos';
import Mensagens from '@/pages/Mensagens';
import Aprender from '@/pages/Aprender';
import AprenderConteudo from '@/pages/AprenderConteudo';
import CadernoErros from '@/pages/CadernoErros';
import Loja from '@/pages/Loja';
import Inventario from '@/pages/Inventario';
import HistoricoGemas from '@/pages/HistoricoGemas';
import Notificacoes from '@/pages/Notificacoes';
import Calendario from '@/pages/Calendario';
import Ranking from '@/pages/Ranking';
import Conquistas from '@/pages/Conquistas';
import Vestibulares from '@/pages/Vestibulares';
import AdminRoute from '@/components/admin/AdminRoute';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminContents from '@/pages/admin/AdminContents';
import AdminContentEdit from '@/pages/admin/AdminContentEdit';
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminMaterials from '@/pages/admin/AdminMaterials';
import AdminExams from '@/pages/admin/AdminExams';
import AdminVestibulares from '@/pages/admin/AdminVestibulares';
import ProtectedRoute from '@/components/ProtectedRoute';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, isAuthenticated, authError } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {isAuthenticated ? (
        <Route element={<StatsProvider><AppLayout /></StatsProvider>}>
          <Route path="/" element={<Inicio />} />
          <Route path="/aprender" element={<Aprender />} />
          <Route path="/aprender/cont/:topicId" element={<AprenderConteudo />} />
          <Route path="/trilhas" element={<Home />} />
          <Route path="/trilhas/:subjectId" element={<SubjectPage />} />
          <Route path="/trilhas/:subjectId/:topicId" element={<TopicPage />} />
          <Route path="/trilhas/:subjectId/:topicId/questoes" element={<QuestionSession />} />
          <Route path="/trilhas/:subjectId/:topicId/resultado" element={<TopicReport />} />
          <Route path="/caderno-de-erros" element={<CadernoErros />} />
          <Route path="/loja" element={<Loja />} />
          <Route path="/inventario" element={<Inventario />} />
          <Route path="/historico-gemas" element={<HistoricoGemas />} />
          <Route path="/praticar" element={<Navigate to="/aprender" replace />} />
          <Route path="/redacao" element={<Redacao />} />
          <Route path="/redacao/:themeId" element={<EssayEditor />} />
          <Route path="/flashcards" element={<Navigate to="/aprender" replace />} />
          <Route path="/simulados" element={<Exams />} />
          <Route path="/vestibulares" element={<Vestibulares />} />
          <Route path="/biblioteca" element={<Videos />} />
          <Route path="/comunidade" element={<Comunidade />} />
          <Route path="/notificacoes" element={<Notificacoes />} />
          <Route path="/calendario" element={<Calendario />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/conquistas" element={<Conquistas />} />
          <Route path="/amigos" element={<Amigos />} />
          <Route path="/mensagens" element={<Mensagens />} />
          <Route path="/desempenho" element={<Dashboard />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/perfil/:userId" element={<PublicProfile />} />
          <Route path="/configuracoes" element={<Settings />} />
          <Route path="/licao/:lessonId" element={<LessonView />} />
          <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="alunos" element={<AdminUsers />} />
                <Route path="materiais" element={<AdminMaterials />} />
                <Route path="provas" element={<AdminExams />} />
                <Route path="vestibulares" element={<AdminVestibulares />} />
                <Route path="conteudos" element={<AdminContents />} />
                <Route path="conteudos/:topicId" element={<AdminContentEdit />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<PageNotFound />} />
        </Route>
      ) : (
        <Route path="*" element={<Landing />} />
      )}
    </Routes>
  );
};


function App() {

  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App