import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardHeader,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useWalletManager } from '@/hooks/useWalletManager';
import jsonFetch from '@/utils/jsonFetch';
import { TOKEN_AUTHENTICATOR_API_URLS } from '@/constants/ymax';

function nextStepsChecklist() {
  return (
    <div
      className="bg-slate-900/50 border border-slate-700 rounded-lg p-4"
      style={{ marginTop: '40px' }}
    >
      <h2 className="text-white font-semibold mb-3">
        ✅ What to Do Once You Have Your Ymax Beta Access Token:
      </h2>
      <ul className="list-disc list-inside space-y-2 text-sublabel text-sm">
        <li>
          <span className="text-white">Fund your Agoric address with USDC</span>
          <br />
          <span className="text-sublabel ml-10">
            Use{' '}
            <strong>
              <a
                href="https://express.noble.xyz/transfer"
                target="_blank"
                rel="noreferrer"
                className="underline text-blue-400"
              >
                Fast USDC
              </a>
            </strong>{' '}
            for a quick top-up.
          </span>
        </li>
        <li>
          <span className="text-white">Go to the Ymax app</span>
          <br />
          <span className="text-sublabel ml-10">
            <a
              href="https://ymax.app"
              target="_blank"
              rel="noreferrer"
              className="underline text-blue-400"
            >
              Launch App → Ymax.app
            </a>
          </span>
        </li>
        <li>
          <span className="text-white">Create your portfolio</span>
          <br />
          <span className="text-sublabel ml-10">
            Deploy capital, set strategy, and experience seamless multi-chain
            execution.
          </span>
        </li>
      </ul>
    </div>
  );
}

export default function ClaimYmaxGate() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [status, setStatus] = useState<
    'idle' | 'loading' | 'valid' | 'invalid' | 'error'
  >('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const validatedTokenRef = useRef<string>('');
  const { address, chainName } = useWalletManager();

  // kick off validation when token changes
  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      return;
    }

    let cancelled = false;
    (async () => {
      setStatus('loading');
      setErrorMsg('');
      try {
        const { res, data } = await jsonFetch(
          `${TOKEN_AUTHENTICATOR_API_URLS[chainName]}/verify`,
          {
            method: 'POST',
            credentials: 'include',
            body: JSON.stringify({ token, requireOneTime: true }),
          },
        );
        if (!cancelled && res.ok && data?.ok === true) {
          validatedTokenRef.current = token;
          setStatus('valid');
          return;
        }
        if (!cancelled) {
          setStatus('invalid');
          setErrorMsg(
            data?.message ||
              data?.reason ||
              'This invite link is not valid or has expired.',
          );
        }
      } catch (err: unknown) {
        const error = err as Error;
        if (!cancelled) {
          setStatus('error');
          setErrorMsg(
            error?.name === 'AbortError'
              ? 'Network timeout. Please try again.'
              : 'Something went wrong while validating.',
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, chainName]);

  if (status === 'invalid') {
    return <Navigate to="/404" replace />;
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-400" />
            <h1 className="text-2xl font-heading text-white">
              Claim your Access Token
            </h1>
          </div>
        </CardHeader>

        <CardContent>
          {status === 'loading' && (
            <div className="space-y-4">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          )}

          {status === 'error' && (
            <Alert variant="destructive" className="border-red-500/40">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Validation failed</AlertTitle>
              <AlertDescription>
                {errorMsg ||
                  'We couldn’t validate your token right now. Please refresh and try again.'}
              </AlertDescription>
            </Alert>
          )}

          {status === 'valid' && (
            <div className="space-y-6">
              <ClaimButton
                tokenRef={validatedTokenRef}
                connectedWalletAddress={address}
              />
            </div>
          )}
        </CardContent>

        <CardFooter className="justify-center text-center text-sublabel text-xs">
          {status === 'loading' && <span>Validating your invite…</span>}
        </CardFooter>
      </Card>
    </div>
  );
}

function ClaimButton({
  tokenRef,
  connectedWalletAddress,
}: {
  tokenRef: React.MutableRefObject<string>;
  connectedWalletAddress: string | null;
}) {
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState<string>('');

  const [userWallet, setUserWallet] = useState<string>('');

  const { chainName } = useWalletManager();

  console.log('chainName', chainName);

  useEffect(() => {
    if (connectedWalletAddress) {
      setUserWallet(prev => (prev ? prev : connectedWalletAddress));
    }
  }, [connectedWalletAddress]);

  const addressPresent = userWallet.trim().length > 0;
  const looksValid =
    addressPresent &&
    (userWallet.startsWith('agoric1') || userWallet.length > 20);

  const disabled = claiming || !looksValid;

  const handleClaim = async () => {
    if (!looksValid) return;
    setError('');
    setClaiming(true);
    try {
      // TODO: change this link to `https://followmain.agoric.net/claim-ymax-access` once it is up

      const baseApiUrl =
        chainName === 'agoric-devnet'
          ? 'https://devnet.agoric.net'
          : 'https://followmain.agoric.net';

      const { res, data } = await jsonFetch(`${baseApiUrl}/claim-ymax-access`, {
        method: 'POST',
        body: JSON.stringify({
          access_token: tokenRef.current,
          walletAddress: userWallet,
        }),
      });

      if (res.ok && res.status === 200) {
        setClaimed(true);
      } else {
        const reason = data?.reason;
        const message =
          reason === 'already_used'
            ? 'This invite link has already been used.'
            : data?.message || 'Unable to claim at this time.';
        setError(message);
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(
        error?.name === 'AbortError'
          ? 'Network timeout. Please try again.'
          : 'Something went wrong while claiming.',
      );
    } finally {
      setClaiming(false);
    }
  };

  if (claimed) {
    return (
      <>
        <div className="space-y-6">
          <Alert className="border-green-500/40 mt-10">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Success</AlertTitle>
            <AlertDescription>
              Your Ymax access token has been claimed.
            </AlertDescription>
          </Alert>
        </div>
        {nextStepsChecklist()}
      </>
    );
  }

  return (
    <div className="space-y-3">
      <div className="mt-4">
        <label className="block text-sm text-sublabel mb-1">
          Input wallet address
        </label>
        <Input
          value={userWallet}
          onChange={e => setUserWallet(e.target.value)}
          placeholder="agoric1..."
          className="bg-transparent text-white"
        />
        {!addressPresent && (
          <p className="text-sublabel text-xs mt-1">
            Enter an address or connect your wallet.
          </p>
        )}
        {addressPresent && !looksValid && (
          <p className="text-yellow-400 text-xs mt-1">
            This doesn’t look like a valid Agoric address; please double-check.
          </p>
        )}
      </div>

      <Button
        className="w-full h-12 text-base rounded-button"
        onClick={handleClaim}
        disabled={disabled}
        title={
          !looksValid ? 'Please enter or connect a wallet address' : undefined
        }
      >
        {claiming ? 'Claiming…' : 'Claim Ymax Access'}
      </Button>

      {nextStepsChecklist()}

      {error && (
        <p className="text-red-400 text-sm text-center" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
