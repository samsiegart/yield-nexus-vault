import { useAgoric } from "@agoric/react-components";

export const useUSDCBalance = () => {
  const { purses } = useAgoric();

  if (!purses) return 0n;
  const usdcPurse = purses.find(
    (p) => p.brandPetname?.toLowerCase() === "usdc"
  );
  return usdcPurse ? (usdcPurse.currentAmount.value as bigint) : 0n;
};
