import { useMemo } from 'react';
import {
  useGetInstruments,
  type getInstrumentsResponse,
} from '@/services/yds/client';
import type {
  InstrumentsResponseDataItem,
  InstrumentsResponse,
} from '@/services/yds/schemas';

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
  const query = useGetInstruments({
    query: {
      staleTime: 5 * 60 * 1000,
    },
  });

  return useMemo<InstrumentsResult>(() => {
    const instrumentsResponse =
      query.data && 'status' in query.data && query.data.status === 200
        ? (query.data.data as InstrumentsResponse)
        : undefined;

    const instruments = instrumentsResponse?.data ?? [];

    const byId: Record<string, InstrumentsResponseDataItem> = {};
    const protocols: Record<string, string> = {};
    const networks: Record<string, string> = {};
    const apyById: Record<string, number> = {};

    instruments.forEach(instrument => {
      byId[instrument.id] = instrument;
      if (instrument.protocol?.id) {
        protocols[instrument.id] = instrument.protocol.id;
      }
      if (instrument.network?.id) {
        networks[instrument.id] = instrument.network.id;
      }
      if (typeof instrument.baseApy === 'number') {
        apyById[instrument.id] = instrument.baseApy;
      }
    });

    console.log('instruments', instruments);

    return {
      raw: query.data,
      instruments,
      byId,
      protocols,
      networks,
      apyById,
      isLoading: query.isLoading,
      isFetching: query.isFetching,
      isError: query.isError,
      error: query.error,
    };
  }, [
    query.data,
    query.error,
    query.isError,
    query.isFetching,
    query.isLoading,
  ]);
};
