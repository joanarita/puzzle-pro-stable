import { Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";

// Pages
import Auth from "@/pages/Auth";
import Unauthorized from "@/pages/Unauthorized";
import NotFound from "@/pages/NotFound";
import Dashboard from "@/pages/Dashboard";
import AccessManagement from "@/pages/AccessManagement";
import StoreManagement from "@/pages/StoreManagement";
import B2CModule from "@/pages/B2CModule";
import CRMB2B from "@/pages/CRMB2B";
import B2BSimulator from "@/pages/B2BSimulator";
import B2BParameters from "@/pages/B2BParameters";
import B2BStrategyParams from "@/pages/B2BStrategyParams";
import AlertsManagement from "@/pages/AlertsManagement";
import ConsolidatedReports from "@/pages/ConsolidatedReports";
import CoordinationDashboard from "@/pages/CoordinationDashboard";
import DirectionDashboard from "@/pages/DirectionDashboard";
import TransferenciasCarteira from "@/pages/TransferenciasCarteira";
import TransferPortfolio from "@/pages/TransferPortfolio";
import PuzzleMagicoModule from "@/pages/PuzzleMagicoModule";
import RedeMGM from "@/pages/RedeMGM";
import RedeMGMModule from "@/pages/RedeMGMModule";
import AlertasComercial from "@/pages/AlertasComercial";
import AlertasCoordenacao from "@/pages/coordenacao/AlertasCoordenacao";
import AlertasDirecao from "@/pages/direcao/AlertasDirecao";
import MGMCoordination from "@/pages/MGMCoordination";
import MGMDirection from "@/pages/MGMDirection";
import IAAssistant from "@/pages/IAAssistant";
import GestaoEquipa from "@/pages/GestaoEquipa";
import RelatoriosInteligentes from "@/pages/RelatoriosInteligentes";
import ParametrizacaoEstrategica from "@/pages/ParametrizacaoEstrategica";
import RelatoriosGlobais from "@/pages/RelatoriosGlobais";
import B2CMGM from "@/pages/B2CMGM";
import B2CMGMCoordination from "@/pages/coordenacao/B2CMGMCoordination";
import RegistosComercial from "@/pages/RegistosComercial";
import RegistosKAM from "@/pages/RegistosKAM";
import RegistosCoordenacao from "@/pages/RegistosCoordenacao";
import RegistosDirecao from "@/pages/RegistosDirecao";
import DirectionPuzzleParams from "@/pages/DirectionPuzzleParams";
import CoordinationPuzzleManagement from "@/pages/CoordinationPuzzleManagement";
import HistoricoComercial from "@/pages/HistoricoComercial";
import HistoricoCoordenacao from "@/pages/HistoricoCoordenacao";
import HistoricoDirecao from "@/pages/HistoricoDirecao";

export default function AppRoutes() {
  return (
    <Routes>
        {/* Public Routes */}
        <Route path="/auth" element={<Auth />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Comercial Routes */}
        <Route
          path="/comercial"
          element={
            <ProtectedRoute requiredRole="comercial">
              <MainLayout userRole="comercial" />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard userRole="comercial" />} />
          <Route path="dashboard" element={<Dashboard userRole="comercial" />} />
          <Route path="registos" element={<RegistosComercial />} />
          <Route path="rede-mgm" element={<RedeMGMModule />} />
          <Route path="alertas" element={<AlertasComercial />} />
          <Route path="puzzle-magico" element={<PuzzleMagicoModule />} />
        </Route>

        {/* KAM Routes */}
        <Route
          path="/kam"
          element={
            <ProtectedRoute requiredRole="kam">
              <MainLayout userRole="kam" />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard userRole="kam" />} />
          <Route path="dashboard" element={<Dashboard userRole="kam" />} />
          <Route path="registos" element={<RegistosKAM />} />
          <Route path="rede-mgm" element={<RedeMGMModule />} />
          <Route path="puzzle-magico" element={<PuzzleMagicoModule />} />
          <Route path="crm-b2b" element={<CRMB2B />} />
          <Route path="simulator" element={<B2BSimulator />} />
          <Route path="alertas" element={<AlertasComercial />} />
        </Route>

        {/* Coordenação Routes */}
        <Route
          path="/coordenacao"
          element={
            <ProtectedRoute requiredRole="coordenacao">
              <MainLayout userRole="coordenacao" />
            </ProtectedRoute>
          }
        >
          <Route index element={<CoordinationDashboard />} />
          <Route path="dashboard" element={<CoordinationDashboard />} />
          <Route path="registos" element={<RegistosCoordenacao />} />
          <Route path="gestao-equipa" element={<GestaoEquipa />} />
          <Route path="transferencias" element={<TransferenciasCarteira />} />
          <Route path="rede-mgm" element={<MGMCoordination />} />
          <Route path="alertas" element={<AlertasCoordenacao />} />
          <Route path="relatorios" element={<RelatoriosInteligentes />} />
          <Route path="ia-assistant" element={<IAAssistant />} />
          <Route path="puzzle-magico" element={<CoordinationPuzzleManagement />} />
        </Route>

        {/* Direção Routes */}
        <Route
          path="/direcao"
          element={
            <ProtectedRoute requiredRole="direcao">
              <MainLayout userRole="direcao" />
            </ProtectedRoute>
          }
        >
          <Route index element={<DirectionDashboard />} />
          <Route path="dashboard" element={<DirectionDashboard />} />
          <Route path="registos" element={<RegistosDirecao />} />
          <Route path="parametrizacao" element={<ParametrizacaoEstrategica />} />
          <Route path="parametros-b2b" element={<B2BParameters />} />
          <Route path="estrategia-b2b" element={<B2BStrategyParams />} />
          <Route path="acessos" element={<AccessManagement />} />
          <Route path="lojas" element={<StoreManagement />} />
          <Route path="rede-mgm" element={<MGMDirection />} />
          <Route path="alertas" element={<AlertasDirecao />} />
          <Route path="relatorios" element={<RelatoriosGlobais />} />
          <Route path="ia-assistant" element={<IAAssistant />} />
          <Route path="parametrizacao-puzzle" element={<DirectionPuzzleParams />} />
        </Route>

        {/* Fallback */}
        <Route path="/" element={<Auth />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
  );
}
