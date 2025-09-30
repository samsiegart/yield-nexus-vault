import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useWalletManager } from '@/hooks/useWalletManager';
import { AlertTriangle } from 'lucide-react';
import jsonFetch from '@/utils/jsonFetch';
import { TOKEN_AUTHENTICATOR_API_URLS } from '@/constants/ymax';

type VisualiseRecord = {
  key: string;
  email: string;
  exp: number;
  used: boolean;
  created: number;
};

const VisualiseTokens: React.FC = () => {
  const [accessToken, setAccessToken] = useState('');
  const [records, setRecords] = useState<VisualiseRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const { chainName } = useWalletManager();

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg('');
    setRecords([]);
    try {
      const { res, data } = await jsonFetch(
        `${TOKEN_AUTHENTICATOR_API_URLS[chainName]}/visualise?limit=500`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken.trim()}`,
          },
        },
      );

      if (res.ok && data?.ok) {
        setRecords(data.tokens || []);
      } else {
        setErrorMsg(data?.reason || data?.message || 'Failed to fetch tokens.');
      }
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMsg(
        error?.name === 'AbortError'
          ? 'Request timed out. Please try again.'
          : 'Unexpected error while fetching tokens.',
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (unixSec: number) => {
    const d = new Date(unixSec * 1000);
    return d.toISOString().replace('T', ' ').substring(0, 19);
  };

  return (
    <div className="container mx-auto px-4 py-10">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <h1 className="text-2xl font-heading text-white">Issued Tokens</h1>
          <p className="text-sublabel mt-2 mb-4">
            Enter your admin access key to see issued tokens.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-6">
            <div className="flex-1">
              <Label htmlFor="access" className="text-white">
                Access Key
              </Label>
              <Input
                id="access"
                type="password"
                value={accessToken}
                onChange={e => setAccessToken(e.target.value)}
                placeholder="••••••••••"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={fetchData}
                disabled={loading || !accessToken.trim()}
              >
                {loading ? 'Loading…' : 'Get Issued Tokens'}
              </Button>
            </div>
          </div>

          {loading && (
            <div className="space-y-3">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-6 w-3/4" />
            </div>
          )}

          {errorMsg && !loading && (
            <Alert variant="destructive" className="mb-4 border-red-500/40">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Failed to load tokens</AlertTitle>
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          )}

          {!loading && records.length > 0 && (
            <div className="overflow-x-auto text-white">
              <table className="min-w-full border border-borderCard text-sm">
                <thead>
                  <tr className="bg-muted/20 text-left">
                    <th className="px-4 py-2 border-b border-borderCard">
                      Email
                    </th>
                    <th className="px-4 py-2 border-b border-borderCard">
                      Token ID
                    </th>
                    <th className="px-4 py-2 border-b border-borderCard">
                      Created
                    </th>
                    <th className="px-4 py-2 border-b border-borderCard">
                      Used
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => (
                    <tr key={r.key} className="hover:bg-muted/10">
                      <td className="px-4 py-2 border-b border-borderCard">
                        {r.email}
                      </td>
                      <td className="px-4 py-2 border-b border-borderCard font-mono text-xs">
                        {r.key.replace('tok:', '')}
                      </td>
                      <td className="px-4 py-2 border-b border-borderCard">
                        {formatDateTime(r.created)}
                      </td>
                      <td className="px-4 py-2 border-b border-borderCard">
                        {r.used ? '✅ Yes' : '❌ No'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VisualiseTokens;
