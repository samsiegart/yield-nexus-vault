import { AgoricProvider, useAgoric } from '@agoric/react-components';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Discover from './pages/Discover';
import Activity from './pages/Activity';
import NotFound from './pages/NotFound';
import EditPortfolioPage from './components/EditPortfolioPage';
import CreatePortfolioView from './components/CreatePortfolioView';
import ClaimYmaxGate from './components/ClaimYmaxGate';
import { setupPortfolioWatcher } from './portfolioWatcher';
import { FeedbackButton } from './components/FeedbackButton';
import { useWalletManager } from './hooks/useWalletManager';
import { useWalletAutoReconnect } from './hooks/useWalletAutoReconnect';
import { useToast } from '@/hooks/use-toast';
import { WalletConnectionDialog } from '@/components/WalletConnectionDialog';
import { GetUsdcDialog } from '@/components/GetUsdcDialog';
import { useWalletStore } from '@/store/wallet';
import GenerateYmaxAccessInvite from './components/GenerateYmaxAccess';
import { YmaxVersionProvider } from './contexts/YmaxVersionContext';

const queryClient = new QueryClient();

const DefaultRedirect = () => {
  const { hasRedirectedToDashboard } = useWalletStore();
  const target = hasRedirectedToDashboard ? '/dashboard' : '/create-portfolio';
  return <Navigate to={target} replace />;
};

const InnerApp = () => {
  const { chainStorageWatcher, offerIdsToPublicSubscribers } = useAgoric();
  const { disconnect } = useWalletManager();
  const { toast } = useToast();

  // Auto-reconnect logic - only runs once at app level
  useWalletAutoReconnect();

  // Global Keplr keystore change listener
  useEffect(() => {
    const handleKeystoreChange = () => {
      console.log('Keplr keystore changed, disconnecting wallet...');
      disconnect();
      toast({
        title: 'Account Changed',
        description:
          'Your Keplr account has changed. Please reconnect your wallet.',
        variant: 'destructive',
      });
    };

    window.addEventListener('keplr_keystorechange', handleKeystoreChange);

    return () => {
      window.removeEventListener('keplr_keystorechange', handleKeystoreChange);
    };
  }, [disconnect, toast]);

  useEffect(() => {
    if (!offerIdsToPublicSubscribers || !chainStorageWatcher) {
      return;
    }
    console.debug('[App] Setting up portfolio watcher');

    const stop = setupPortfolioWatcher(
      offerIdsToPublicSubscribers,
      chainStorageWatcher,
    );
    return () => {
      if (typeof stop === 'function') {
        stop();
      }
    };
  }, [offerIdsToPublicSubscribers, chainStorageWatcher]);

  return (
    <QueryClientProvider client={queryClient}>
      <YmaxVersionProvider>
        <TooltipProvider delayDuration={200}>
          <Toaster />
          <Sonner />
          <FeedbackButton />
          <WalletConnectionDialog />
          <GetUsdcDialog />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<DefaultRedirect />} />
              <Route
                path="/dashboard"
                element={
                  <Layout>
                    <Dashboard />
                  </Layout>
                }
              />
              <Route
                path="/discover"
                element={
                  <Layout>
                    <Discover />
                  </Layout>
                }
              />
              <Route
                path="/activity"
                element={
                  <Layout>
                    <Activity />
                  </Layout>
                }
              />
              <Route
                path="/edit-portfolio"
                element={
                  <Layout>
                    <EditPortfolioPage />
                  </Layout>
                }
              />
              <Route
                path="/create-portfolio"
                element={
                  <Layout>
                    <CreatePortfolioView />
                  </Layout>
                }
              />
              <Route
                path="/claim-ymax"
                element={
                  <Layout>
                    <ClaimYmaxGate />
                  </Layout>
                }
              />
              <Route
                path="/generate-ymax-invite"
                element={
                  <Layout>
                    <GenerateYmaxAccessInvite />
                  </Layout>
                }
              />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </YmaxVersionProvider>
    </QueryClientProvider>
  );
};

const App = () => {
  const { address, offlineSigner, restEndpoint, rpcEndpoint, chainName } =
    useWalletManager();

  return (
    <AgoricProvider
      restEndpoint={restEndpoint}
      rpcEndpoint={rpcEndpoint}
      address={address}
      offlineSigner={offlineSigner}
      chainName={chainName}
      onConnectionError={() => {
        console.error('Connection error');
      }}
    >
      <InnerApp />
    </AgoricProvider>
  );
};

export default App;
