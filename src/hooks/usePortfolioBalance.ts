import { usePortfolioData } from './usePortfolioData';

export const usePortfolioBalance = () => {
  const { positions } = usePortfolioData();

  // Calculate total portfolio balance from all positions
  const totalBalance = Object.values(positions).reduce((sum, position) => {
    if (position.data) {
      // Use Spectrum balance if available, otherwise fall back to netTransfers
      if (position.data.balance) {
        return sum + position.data.balance.netBalance; // Already in micro units
      } else if (position.data.netTransfers?.value) {
        return sum + (position.data.netTransfers.value as bigint);
      }
    }
    return sum;
  }, 0n);

  return totalBalance;
};
