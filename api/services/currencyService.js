import axios from 'axios';
import NodeCache from 'node-cache';

// Cache rate for 6 hours (21600 seconds) to ensure quick checkout and respect rate limits
const currencyCache = new NodeCache({ stdTTL: 21600 });

// Safe fallback exchange rate in case third-party API is unreachable
const FALLBACK_USD_TO_INR = Number(process.env.DEFAULT_USD_INR_RATE) || 84.5;

/**
 * Fetches the live USD to INR exchange rate with in-memory caching.
 * @returns {Promise<number>} Exchange rate (1 USD = X INR)
 */
export async function getUsdToInrRate() {
  const cachedRate = currencyCache.get('USD_TO_INR');
  if (cachedRate) {
    return cachedRate;
  }

  try {
    const response = await axios.get('https://open.er-api.com/v6/latest/USD', {
      timeout: 3500,
    });
    
    const inrRate = response.data?.rates?.INR;
    if (inrRate && typeof inrRate === 'number' && inrRate > 0) {
      currencyCache.set('USD_TO_INR', inrRate);
      console.log(`[Currency] Live rate updated: 1 USD = ₹${inrRate.toFixed(2)} INR`);
      return inrRate;
    }
  } catch (error) {
    console.warn('[Currency] Live exchange rate fetch failed, falling back to default:', error.message);
  }

  return FALLBACK_USD_TO_INR;
}

/**
 * Converts INR amount to USD based on the current live exchange rate.
 * @param {number|string} amountInINR
 * @returns {Promise<{ amountInUSD: string, exchangeRate: number }>}
 */
export async function convertInrToUsd(amountInINR) {
  const rate = await getUsdToInrRate();
  const numericAmount = Number(amountInINR);
  const amountInUSD = (numericAmount / rate).toFixed(2);

  return {
    amountInUSD,
    exchangeRate: Number(rate.toFixed(2)),
  };
}
