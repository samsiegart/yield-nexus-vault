import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { useWalletManager } from '@/hooks/useWalletManager';

/**
 * ClaimYmaxGate
 *
 * Reads a `token` from the URL query string, validates it with your API,
 * and conditionally renders the "Claim Ymax" page. If invalid/missing,
 * it redirects to /404.
 *
 * Expected API:
 *   GET `${API_BASE}/ymax/validate?token=...` -> { ok: true } when valid
 *   POST `${API_BASE}/ymax/claim` with JSON { token } -> { ok: true }
 *
 * Configure API base via Vite env:
 *   VITE_API_BASE_URL=https://api.example.com
 */

const TOKEN_AUTHENTICATOR_API_URL = 'http://localhost:8787';
const CLAIM_BACKEND_URL = 'https://followmain.agoric.net';


// Utility: fetch with AbortController & JSON response
async function jsonFetch(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 15_000); // 15s timeout
  try {
    const res = await fetch(input, { ...init, signal: controller.signal, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
    const data = await res
      .json()
      .catch(() => ({}));
    return { res, data } as { res: Response; data: any };
  } finally {
    clearTimeout(id);
  }
}

export default function ClaimYmaxGate() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";

  const [status, setStatus] = useState<"idle" | "loading" | "valid" | "invalid" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const validatedTokenRef = useRef<string>("");
  const { address } = useWalletManager();

  console.log("address", address);

  // kick off validation when token changes
  useEffect(() => {
    if (!token) {
      setStatus("invalid");
      return;
    }

    let cancelled = false;
    (async () => {
      setStatus("loading");
      setErrorMsg("");
      try {
        const { res, data } = await jsonFetch(`${TOKEN_AUTHENTICATOR_API_URL}/verify`, {
          method: "POST",
          credentials: "include",
          body: JSON.stringify({ token, requireOneTime: true }),
        });
        if (!cancelled && res.ok && (data?.ok === true)) {
          validatedTokenRef.current = token;
          setStatus("valid");
          return;
        }
        if (!cancelled) {
          setStatus("invalid");
          setErrorMsg(data?.message || data?.reason || "This invite link is not valid or has expired.");
          return;
        }
      } catch (err: any) {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(err?.name === "AbortError" ? "Network timeout. Please try again." : "Something went wrong while validating.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Navigate to 404 for invalid/missing token
  if (status === "invalid") {
    return <Navigate to="/404" replace />;
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-400" />
            <h1 className="text-2xl font-heading text-white">Claim Ymax</h1>
          </div>
          <p className="text-sublabel mt-2">Redeem your invite to get access.</p>
        </CardHeader>

        <CardContent>
          {status === "loading" && (
            <div className="space-y-4">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          )}

          {status === "error" && (
            <Alert variant="destructive" className="border-red-500/40">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Validation failed</AlertTitle>
              <AlertDescription>
                {errorMsg || "We couldn’t validate your token right now. Please refresh and try again."}
              </AlertDescription>
            </Alert>
          )}

          {status === "valid" && (
            <div className="space-y-6">
              <p className="text-white/80">
                Your invite looks good. Click the button below to claim your access.
              </p>
              <ClaimButton tokenRef={validatedTokenRef} walletAddress={address} />
            </div>
          )}
        </CardContent>

        <CardFooter className="justify-center text-center text-sublabel text-xs">
          {/* Avoid leaking the token anywhere in the UI/logs */}
          {status === "loading" && <span>Validating your invite…</span>}
        </CardFooter>
      </Card>
    </div>
  );
}

/**
 * ClaimButton – isolated so it can hold its own local state without re-running validation.
 */
function ClaimButton({ tokenRef, walletAddress }: { tokenRef: React.MutableRefObject<string>; walletAddress: string | null }) {
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState<string>("");

  const handleClaim = async () => {
    setError("");
    setClaiming(true);
    try {

      // Claim will hit our backend api which will first consume the token and then give access (upoc, ubld and wallet provision)


      const { res, data } = await jsonFetch(`${CLAIM_BACKEND_URL}/claim-ymax-access`, {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ token: tokenRef.current, walletAddress: walletAddress }),
      });

      if (res.ok && (data?.ok === true)) {
        setClaimed(true);
      } else {
        const reason = data?.reason;
        const message =
          reason === "already_used"
            ? "This invite link has already been used."
            : data?.message || "Unable to claim at this time.";
        setError(message);
      }
    } catch (err: any) {
      setError(err?.name === "AbortError" ? "Network timeout. Please try again." : "Something went wrong while claiming.");
    } finally {
      setClaiming(false);
    }
  };

  if (claimed) {
    return (
      <Alert className="border-green-500/40">
        <CheckCircle2 className="h-4 w-4" />
        <AlertTitle>Success</AlertTitle>
        <AlertDescription>Your Ymax access has been claimed.</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      <Button className="w-full h-12 text-base rounded-button" onClick={handleClaim} disabled={claiming}>
        {claiming ? "Claiming…" : "Claim Ymax"}
      </Button>
      {error && (
        <p className="text-red-400 text-sm text-center" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
