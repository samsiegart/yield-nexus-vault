import { AgoricChainStoragePathKind as Kind } from "@agoric/rpc";
import {
  Position,
  PositionData,
  PortfolioData,
  usePortfolioStore,
} from "./store";

/**
 * Set up watchers to track the user's on-chain portfolio positions.
 *
 * @param offersMap Map from offer IDs to publicSubscriber info (from useAgoric().offerIdsToPublicSubscribers)
 * @param chainStorageWatcher Chain storage watcher (from useAgoric())
 * @returns A cleanup function that stops all active watchers
 */
export function setupPortfolioWatcher(
  offersMapInput:
    | Map<string, Record<string, string>>
    | Record<string, Record<string, string>>
    | undefined,
  chainStorageWatcherInput: unknown
) {
  // ChainStorageWatcher from @agoric/react-components is not exported with a TS type.
  // We treat it as unknown here and cast where required.
  const chainStorageWatcher = chainStorageWatcherInput as {
    watchLatest: <T>(
      path: [typeof Kind.Data | typeof Kind.Children, string],
      cb: (value: T) => void
    ) => () => void;
  };

  if (!chainStorageWatcher) {
    return () => {};
  }

  // Access zustand store outside React.
  const { setData, setPositionData } = usePortfolioStore.getState();

  // ------------------------------------------------------------
  // Step 1: Locate the portfolio vstorage path from walletConnection
  // ------------------------------------------------------------
  const offers = offersMapInput;

  console.debug("[PortfolioWatcher] offerIdsToPublicSubscribers:", offers);

  if (!offers) {
    // Nothing to watch yet
    return () => {};
  }

  let portfolioPath: string | undefined;
  let portfolioOfferId: string | undefined;

  const iterate =
    offers instanceof Map ? offers.entries() : Object.entries(offers);

  for (const [id, entry] of iterate) {
    if (entry && typeof entry === "object" && "portfolio" in entry) {
      portfolioPath = (entry as Record<string, string>).portfolio;
      portfolioOfferId = id;
      console.debug(
        "[PortfolioWatcher] Found portfolio vstorage path:",
        portfolioPath,
        "with offer ID:",
        id
      );
      break;
    }
  }

  if (!portfolioPath) {
    console.debug(
      "[PortfolioWatcher] No portfolio path found – user may have no positions yet."
    );
    // No portfolio found – user likely has no positions yet.
    return () => {};
  }

  // ------------------------------------------------------------
  // Step 2: Watch the portfolio root for portfolio data
  // ------------------------------------------------------------
  const rootWatcherStop = chainStorageWatcher.watchLatest<
    Record<string, unknown>
  >([Kind.Data, portfolioPath], (data) => {
    console.debug("[PortfolioWatcher] Received portfolio data:", data);

    if (data) {
      // Extract target allocations
      const targetAllocations: Record<string, number> = {};
      if (data.targetAllocation && typeof data.targetAllocation === "object") {
        const rawAllocations = data.targetAllocation as Record<string, unknown>;
        for (const [key, value] of Object.entries(rawAllocations)) {
          let numVal: number | undefined;

          if (typeof value === "number") {
            numVal = value;
          } else if (typeof value === "bigint") {
            numVal = Number(value);
          } else if (typeof value === "string") {
            const num = Number(value);
            if (!isNaN(num)) {
              numVal = num;
            }
          } else if (
            value &&
            typeof value === "object" &&
            "value" in value &&
            typeof (value as { value: unknown }).value !== "undefined"
          ) {
            const num = Number((value as { value: unknown }).value);
            if (!isNaN(num)) {
              numVal = num;
            }
          }

          // Convert basis-points to percentage if needed
          if (numVal !== undefined) {
            const percentVal = numVal > 100 ? numVal / 100 : numVal;
            targetAllocations[key] = percentVal;
          }
        }
      }

      // Extract account IDs by chain
      const accountIdByChain: Record<string, string> = {};
      if (data.accountIdByChain && typeof data.accountIdByChain === "object") {
        const rawAccountIds = data.accountIdByChain as Record<string, unknown>;
        for (const [chain, accountId] of Object.entries(rawAccountIds)) {
          if (typeof accountId === "string") {
            accountIdByChain[chain] = accountId;
          }
        }
      }

      // Create portfolio data object
      const portfolioData: PortfolioData = {
        portfolioOfferId,
        targetAllocations,
        accountIdByChain,
      };

      console.debug("[PortfolioWatcher] Parsed portfolio data:", portfolioData);
      setData(portfolioData);
    }
  });

  // ------------------------------------------------------------
  // Step 3: Watch children of the positions node to discover tokens
  // ------------------------------------------------------------
  // Keep inner watchers so we can clean them up.
  const innerStops: Array<() => void> = [];

  const positionsRoot = `${portfolioPath}.positions`;
  console.debug("[PortfolioWatcher] Watching positions root:", positionsRoot);
  let lastTokenPathSet = new Set<string>();

  const childWatcherStop = chainStorageWatcher.watchLatest<
    Array<[string, unknown]>
  >([Kind.Children, positionsRoot], (entries: unknown[]) => {
    console.debug(
      "[PortfolioWatcher] Child entries under positions root:",
      entries
    );

    const tokenPaths = entries.map((entry) => {
      const suffix = Array.isArray(entry)
        ? (entry[0] as string)
        : (entry as string);
      return `${positionsRoot}.${suffix}`;
    });

    console.debug("[PortfolioWatcher] Derived token paths:", tokenPaths);

    const newSet = new Set(tokenPaths);

    // Only skip processing if the token path set is identical
    if (
      newSet.size > 0 &&
      newSet.size === lastTokenPathSet.size &&
      [...newSet].every((p) => lastTokenPathSet.has(p))
    ) {
      return;
    }
    lastTokenPathSet = newSet;

    // Subscribe to individual position nodes
    subscribeToPositionTokens(tokenPaths);
  });

  function subscribeToPositionTokens(tokenPaths: string[]) {
    // Clean up any previous token watchers
    innerStops.splice(0, innerStops.length).forEach((stop) => stop());

    tokenPaths.forEach((path) => {
      const positionKey = path.split(".").pop() || path;

      // Set initial loading state for this position
      setPositionData(positionKey, {
        key: positionKey,
        loading: true,
        error: undefined,
        data: undefined,
      });

      const stop = chainStorageWatcher.watchLatest<unknown>(
        [Kind.Data, path],
        (value) => {
          console.debug("[PortfolioWatcher] Received data for", path, value);

          try {
            if (value && typeof value === "object") {
              const data = value as Record<string, unknown>;

              // Extract position data
              const positionData: PositionData = {
                protocol: (data.protocol as string) || "Unknown",
                accountId: (data.accountId as string) || "",
                netTransfers: (data.netTransfers as {
                  brand: { name: "nat" };
                  value: bigint;
                }) || { brand: { name: "nat" }, value: 0n },
                totalIn: (data.totalIn as {
                  brand: { name: "nat" };
                  value: bigint;
                }) || { brand: { name: "nat" }, value: 0n },
                totalOut: (data.totalOut as {
                  brand: { name: "nat" };
                  value: bigint;
                }) || { brand: { name: "nat" }, value: 0n },
              };

              // Update position with data
              setPositionData(positionKey, {
                loading: false,
                error: undefined,
                data: positionData,
              });
            } else {
              // No data available
              setPositionData(positionKey, {
                loading: false,
                error: undefined,
                data: undefined,
              });
            }
          } catch (error) {
            console.error(
              "[PortfolioWatcher] Error processing position data:",
              error
            );
            setPositionData(positionKey, {
              loading: false,
              error:
                error instanceof Error ? error : new Error("Unknown error"),
              data: undefined,
            });
          }
        }
      );
      innerStops.push(stop);
    });
  }

  // Return cleanup function
  return () => {
    childWatcherStop();
    rootWatcherStop();
    innerStops.forEach((stop) => stop());
  };
}
