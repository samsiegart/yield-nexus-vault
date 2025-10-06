import { useYmaxVersionStore } from '@/store/ymaxVersion';

export const useYmaxVersion = () => {
  const version = useYmaxVersionStore(state => state.version);
  const setVersion = useYmaxVersionStore(state => state.setVersion);

  return { version, setVersion };
};
