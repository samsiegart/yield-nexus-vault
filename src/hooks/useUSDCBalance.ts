import { useAgoric } from "@agoric/react-components";

export const useUSDCBalance = () => {
  const { purses } = useAgoric();

  if (!purses) return 0;
  const usdcPurse = purses.find(
    (p) => p.brandPetname?.toLowerCase() === "usdc"
  );
  return usdcPurse ? Number(usdcPurse.currentAmount.value) / 1_000_000 : 0;
};
