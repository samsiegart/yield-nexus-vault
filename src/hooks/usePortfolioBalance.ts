import { usePortfolioStore } from "@/store";

export const usePortfolioBalance = () => {
  const { positions } = usePortfolioStore();

  // Calculate total portfolio balance from all positions
  const totalBalance = Object.values(positions).reduce((sum, position) => {
    if (position.data?.netTransfers?.value) {
      return sum + (position.data.netTransfers.value as bigint);
    }
    return sum;
  }, 0n);

  return totalBalance;
};
