import { AgoricProvider } from "@agoric/react-components";
import { wallets } from "cosmos-kit";
import { ThemeProvider, useTheme } from "@interchain-ui/react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Discover from "./pages/Discover";
import Activity from "./pages/Activity";
import NotFound from "./pages/NotFound";
import { useAgoric } from "@agoric/react-components";
import { setupPortfolioWatcher } from "./portfolioWatcher";
import { FeedbackButton } from "./components/FeedbackButton";
import { useUIStore } from "./store/ui";
import "@agoric/react-components/dist/style.css";

const queryClient = new QueryClient();

const InnerApp = () => {
  const { themeClass } = useTheme();

  interface AgoricExtended {
    walletConnection?: unknown;
    chainStorageWatcher?: unknown;
    offerIdsToPublicSubscribers?:
      | Map<string, Record<string, string>>
      | Record<string, Record<string, string>>;
  }

  const { chainStorageWatcher, offerIdsToPublicSubscribers } =
    useAgoric() as AgoricExtended;

  // --------------------------------------------------
  // On wallet connection (real-data mode) set up portfolio watchers
  // --------------------------------------------------
  useEffect(() => {
    if (!offerIdsToPublicSubscribers || !chainStorageWatcher) {
      return;
    }
    console.debug("[App] Setting up portfolio watcher");

    const stop = setupPortfolioWatcher(
      offerIdsToPublicSubscribers,
      chainStorageWatcher
    );
    return () => {
      if (typeof stop === "function") {
        stop();
      }
    };
  }, [offerIdsToPublicSubscribers, chainStorageWatcher]);

  return (
    <div className={themeClass}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <FeedbackButton />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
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
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </div>
  );
};

const App = () => {
  const { chainName } = useUIStore();

  return (
    <ThemeProvider>
      <AgoricProvider
        wallets={wallets.extension}
        agoricNetworkConfigs={[
          {
            testChain: {
              chainId: "agoricdev-25",
              chainName: "agoric-devnet",
            },
            apis: {
              rest: ["https://devnet.api.agoric.net"],
              rpc: ["https://devnet.rpc.agoric.net"],
            },
          },
          {
            apis: {
              rest: ["https://main.api.agoric.net"],
              rpc: ["https://main.rpc.agoric.net"],
            },
          },
        ]}
        defaultChainName={chainName}
      >
        <InnerApp />
      </AgoricProvider>
    </ThemeProvider>
  );
};

export default App;
