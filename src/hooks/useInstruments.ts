import { useMemo } from 'react';
import { useYdsClient } from '@/services/yds';
import {
  type InstrumentsResponseDataItem,
  type InstrumentsResponse,
  InstrumentsResponseDataItemVisibility,
} from '@/services/yds/mainnetYmax1/schemas';
import type { getInstrumentsResponse } from '@/services/yds/mainnetYmax1/client';
import { useUIStore } from '@/store/ui';

interface InstrumentsResult {
  raw: getInstrumentsResponse | undefined;
  instruments: InstrumentsResponseDataItem[];
  byId: Record<string, InstrumentsResponseDataItem>;
  protocols: Record<string, string>;
  networks: Record<string, string>;
  apyById: Record<string, number>;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
}

export const useInstruments = (): InstrumentsResult => {
  const ydsClient = useYdsClient();
  const query = ydsClient.useGetInstruments({
    query: {
      staleTime: 5 * 60 * 1000,
      refetchInterval: 60 * 1000,
    },
  });
  const { ymaxVersion } = useUIStore();

  return useMemo<InstrumentsResult>(() => {
    const status =
      query.data && 'status' in query.data ? query.data.status : undefined;
    const isErrorResponse = status !== undefined && status !== 200;

    const instrumentsResponse =
      !isErrorResponse && status === 200
        ? (query.data?.data as InstrumentsResponse)
        : undefined;

    const allInstruments = instrumentsResponse?.data ?? [];
    console.log('instruments', allInstruments);

    const instruments =
      ymaxVersion === 'ymax1'
        ? allInstruments.filter(instrument => {
            return [
              InstrumentsResponseDataItemVisibility.beta as string,
              InstrumentsResponseDataItemVisibility.public as string,
            ].includes(instrument.visibility);
          })
        : allInstruments;

    const byId: Record<string, InstrumentsResponseDataItem> = {};
    const protocols: Record<string, string> = {};
    const networks: Record<string, string> = {};
    const apyById: Record<string, number> = {};

    instruments.forEach(instrument => {
      byId[instrument.id] = instrument;
      if (instrument.protocol?.id) {
        protocols[instrument.id] = instrument.protocol.id;
      }
      if (instrument.caipChainId) {
        networks[instrument.id] = instrument.caipChainId;
      }
      if (typeof instrument.baseApy === 'number') {
        apyById[instrument.id] = instrument.baseApy;
      }
    });

    const errorMessage =
      (query.data as { data?: { message?: string; error?: string } })?.data
        ?.message ??
      (query.data as { data?: { message?: string; error?: string } })?.data
        ?.error ??
      (isErrorResponse ? `Request failed with status ${status}` : undefined);

    const combinedError =
      query.error ?? (errorMessage ? new Error(errorMessage) : undefined);
    const hasError = query.isError || isErrorResponse;

    return {
      raw: query.data,
      instruments: hasError ? [] : instruments,
      byId: hasError ? {} : byId,
      protocols,
      networks,
      apyById,
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      isError: hasError,
      error: hasError ? combinedError : undefined,
    };
  }, [
    query.data,
    query.error,
    query.isError,
    query.isFetching,
    query.isLoading,
    ymaxVersion,
  ]);
};
