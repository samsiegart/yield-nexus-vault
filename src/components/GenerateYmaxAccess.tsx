import React, { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useWalletManager } from '@/hooks/useWalletManager';
import {
  CheckCircle2,
  AlertTriangle,
  Copy,
  Link as LinkIcon,
} from 'lucide-react';
import jsonFetch from '@/utils/jsonFetch';
import { TOKEN_AUTHENTICATOR_API_URLS } from '@/constants/ymax';
import VisualiseTokens from './VisualiseYmaxInvites';

const GenerateYmaxAccessInvite: React.FC = () => {
  const [email, setEmail] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [issuedToken, setIssuedToken] = useState<string>('');
  const [exp, setExp] = useState<number | null>(null);
  const { chainName } = useWalletManager();

  const claimLink = useMemo(() => {
    if (!issuedToken) return '';
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://ymax.app';
    return `${origin}/claim-ymax?token=${encodeURIComponent(issuedToken)}`;
  }, [issuedToken]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setOk(null);
    setErrorMsg('');
    setIssuedToken('');
    setExp(null);

    if (!email.trim()) {
      setLoading(false);
      setOk(false);
      setErrorMsg('Email is required.');
      return;
    }
    if (!accessToken.trim()) {
      setLoading(false);
      setOk(false);
      setErrorMsg('Access Key is required.');
      return;
    }

    try {
      const body: { email: string } = { email: email.trim() };
      const { res, data } = await jsonFetch(
        `${TOKEN_AUTHENTICATOR_API_URLS[chainName]}/token`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken.trim()}`,
          },
          body: JSON.stringify(body),
        },
      );

      if (res.ok && data?.ok) {
        setOk(true);
        setIssuedToken(data.token);
        setExp(typeof data.exp === 'number' ? data.exp : null);
      } else {
        setOk(false);
        setErrorMsg(data?.reason || data?.message || 'Failed to create token.');
      }
    } catch (err: unknown) {
      setOk(false);
      setErrorMsg(
        (err as Error)?.name === 'AbortError'
          ? 'Request timed out. Please try again.'
          : 'Unexpected error while creating token.',
      );
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <div className="container mx-auto px-4 py-10">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-green-400" />
              <h1 className="text-2xl font-heading text-white">
                Create Ymax Invite
              </h1>
            </div>
            <p className="text-sublabel mt-2 mb-4">
              Single-use ymax invite link for a user.
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={onSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="access" className="text-white">
                  Access Key
                </Label>
                <Input
                  id="access"
                  type="password"
                  placeholder=""
                  value={accessToken}
                  onChange={e => setAccessToken(e.target.value)}
                />
                <p className="text-xs text-sublabel">
                  Agoric internal access key to generate invite
                </p>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base rounded-button"
                disabled={loading}
              >
                {loading ? 'Creating…' : 'Create Invite'}
              </Button>
            </form>

            {loading && (
              <div className="mt-6 space-y-3">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-5 w-2/3" />
              </div>
            )}

            {ok === false && !loading && (
              <Alert variant="destructive" className="mt-6 border-red-500/40">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Failed to create invite</AlertTitle>
                <AlertDescription>
                  {errorMsg || 'Unknown error.'}
                </AlertDescription>
              </Alert>
            )}
            {ok === true && !!issuedToken && (
              <div className="mt-6 space-y-3">
                <Alert className="border-green-500/40">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertTitle>Invite link generated for {email}:</AlertTitle>
                  <div className="flex items-center mt-4">
                    <Input readOnly value={claimLink} className="flex-1 mr-2" />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => copy(claimLink)}
                      title="Copy link"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Link
                    </Button>
                  </div>
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <VisualiseTokens />
    </>
  );
};

export default GenerateYmaxAccessInvite;
