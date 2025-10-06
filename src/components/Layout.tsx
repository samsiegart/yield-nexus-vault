import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import WalletConnection from '@/components/WalletConnection';
import { useAgoric } from '@agoric/react-components';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { X, Code, ChevronDown, Package } from 'lucide-react';
import { useUIStore } from '@/store/ui';
import { useWalletStore } from '@/store/wallet';
import Icon from '@/components/ui/icon';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useYmaxVersion } from '@/contexts/YmaxVersionContext';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [showChatbot, setShowChatbot] = useState(false);
  const chatIframeRef = useRef(null);
  const { address } = useAgoric();
  const { chainName, setChainName } = useUIStore();
  const { hasRedirectedToDashboard, setHasRedirectedToDashboard } =
    useWalletStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { version: ymaxVersion, setVersion: setYmaxVersion } = useYmaxVersion();

  const { portfolio, isLoading: isPortfolioLoading } = usePortfolioData();

  const walletConnected = Boolean(address);
  const portfolioKnown = walletConnected && !isPortfolioLoading;
  const hasPortfolio = Boolean(portfolio?.portfolioOfferId);

  const shouldRedirectToDashboard =
    portfolioKnown && hasPortfolio && location.pathname === '/create-portfolio';

  const shouldRedirectToCreate =
    portfolioKnown &&
    !hasPortfolio &&
    !['/create-portfolio', '/generate-ymax-invite', '/claim-ymax'].includes(
      location.pathname,
    );

  useEffect(() => {
    if (shouldRedirectToDashboard) {
      if (!hasRedirectedToDashboard) {
        setHasRedirectedToDashboard();
      }
      navigate('/dashboard', { replace: true });
      return;
    }

    if (shouldRedirectToCreate) {
      navigate('/create-portfolio', { replace: true });
      return;
    }

    if (location.pathname === '/') {
      const target = hasRedirectedToDashboard
        ? '/dashboard'
        : '/create-portfolio';
      navigate(target, { replace: true });
    }
  }, [
    shouldRedirectToDashboard,
    shouldRedirectToCreate,
    hasRedirectedToDashboard,
    location.pathname,
    navigate,
    setHasRedirectedToDashboard,
  ]);

  const isOnCreatePortfolio = location.pathname === '/create-portfolio';

  let queryParams = `?title=${encodeURIComponent('Max Chat')}`;
  queryParams += `&theme=${encodeURIComponent('ymax')}`;
  if (address) {
    queryParams += `&context=${encodeURIComponent(
      JSON.stringify({ address }),
    )}`;
  }
  queryParams += `&hideReasoning=${encodeURIComponent('true')}`;
  queryParams += `&hideTools=${encodeURIComponent('true')}`;

  const isActiveRoute = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-header-border bg-header-bg backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              <div className="flex items-center">
                <Icon name="ymax" size={32} preserveColors />
                <span className="text-2xl font-bold font-label text-white ml-0">
                  max
                </span>
              </div>

              {/* Navigation */}
              {!isOnCreatePortfolio && (
                <nav className="flex items-center space-x-8">
                  <Link
                    to="/dashboard"
                    className={`flex items-center space-x-2 transition-colors ${
                      isActiveRoute('/dashboard')
                        ? 'text-navActive'
                        : 'text-sublabel hover:text-white'
                    }`}
                  >
                    <Icon
                      name="line-chart-line"
                      size={20}
                      className={
                        isActiveRoute('/dashboard')
                          ? 'text-navActive'
                          : 'text-sublabel'
                      }
                    />
                    <span
                      className={`font-medium ${
                        isActiveRoute('/dashboard')
                          ? 'text-navActive'
                          : 'text-white'
                      }`}
                    >
                      Dashboard
                    </span>
                  </Link>

                  <Link
                    to="/discover"
                    className={`flex items-center space-x-2 transition-colors ${
                      isActiveRoute('/discover')
                        ? 'text-navActive'
                        : 'text-sublabel hover:text-white'
                    }`}
                  >
                    <Icon
                      name="file-list-3-line"
                      size={20}
                      className={
                        isActiveRoute('/discover')
                          ? 'text-navActive'
                          : 'text-sublabel'
                      }
                    />
                    <span
                      className={`font-medium ${
                        isActiveRoute('/discover')
                          ? 'text-navActive'
                          : 'text-white'
                      }`}
                    >
                      Discover
                    </span>
                  </Link>

                  <Link
                    to="/activity"
                    className={`flex items-center space-x-2 transition-colors ${
                      isActiveRoute('/activity')
                        ? 'text-navActive'
                        : 'text-sublabel hover:text-white'
                    }`}
                  >
                    <Icon
                      name="arrow-left-right-fill"
                      size={20}
                      className={
                        isActiveRoute('/activity')
                          ? 'text-navActive'
                          : 'text-sublabel'
                      }
                    />
                    <span
                      className={`font-medium ${
                        isActiveRoute('/activity')
                          ? 'text-navActive'
                          : 'text-white'
                      }`}
                    >
                      Activity
                    </span>
                  </Link>
                </nav>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="nav">
                    <Package className="w-4 h-4 mr-2" />
                    {ymaxVersion === 'ymax0' ? 'Dev' : 'Prod'}
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="bg-slate-800 border-slate-600 text-white"
                  align="end"
                >
                  <DropdownMenuRadioGroup
                    value={ymaxVersion}
                    onValueChange={value => {
                      setYmaxVersion(value as 'ymax0' | 'ymax1');
                    }}
                  >
                    <DropdownMenuRadioItem
                      value="ymax1"
                      className="text-white focus:bg-slate-700 focus:text-white"
                    >
                      Prod (ymax1)
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      value="ymax0"
                      className="text-white focus:bg-slate-700 focus:text-white"
                    >
                      Dev (ymax0)
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="nav">
                    <Code className="w-4 h-4 mr-2" />
                    {chainName === 'agoric-devnet' && 'Devnet'}
                    {chainName === 'agoric' && 'Mainnet'}
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="bg-slate-800 border-slate-600 text-white"
                  align="end"
                >
                  <DropdownMenuRadioGroup
                    value={chainName}
                    onValueChange={value => {
                      setChainName(value);
                      window.location.reload();
                    }}
                  >
                    <DropdownMenuRadioItem
                      value="agoric-devnet"
                      className="text-white focus:bg-slate-700 focus:text-white"
                    >
                      Devnet
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem
                      value="agoric"
                      className="text-white focus:bg-slate-700 focus:text-white"
                    >
                      Mainnet
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                onClick={() => setShowChatbot(!showChatbot)}
                variant="nav"
              >
                <Icon
                  name="chat-bubble"
                  size={16}
                  className="text-brand-gradient"
                />
                <span className="bg-brand-gradient bg-clip-text text-transparent">
                  Ask Max
                </span>
              </Button>
              <WalletConnection />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>{children}</main>

      {/* Chatbot */}
      {showChatbot && (
        <div className="iframe-container">
          <div className="chat-header">
            <h3 className="chat-title">Ask Max</h3>
            <Button
              onClick={() => setShowChatbot(false)}
              variant="ghost"
              size="sm"
              className="chat-close-button"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <iframe
            ref={chatIframeRef}
            src={`https://chat.agoric.net${queryParams}`}
            title="Agoric Community Chat"
            className="chat-iframe"
            sandbox="allow-scripts allow-same-origin allow-forms"
          ></iframe>
        </div>
      )}
    </div>
  );
};

export default Layout;
