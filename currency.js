// Converter.js - Extracted from Converter.html
// All JavaScript logic for the Currency Converter app

// API Configuration - Using exchangerate.host (free, no CORS issues)
const API_BASE_URL = 'https://api.exchangerate.host/latest?base=';

// DOM Elements
const fromCurrencySelect = document.getElementById('fromCurrency');
const toCurrencySelect = document.getElementById('toCurrency');
const amountInput = document.getElementById('amount');
const convertBtn = document.getElementById('convertBtn');
const resultText = document.getElementById('resultText');
const errorContainer = document.getElementById('errorContainer');
const currencyForm = document.getElementById('currencyForm');
const swapBtn = document.getElementById('swapBtn');

// Global variables
let currencyData = {};
let exchangeRates = {};

// Common currencies to display first
const commonCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'SGD'];

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', function() {
    loadCurrencies();
    setupEventListeners();
});

/**
 * Set up event listeners for form interactions
 */
function setupEventListeners() {
    // Form submission
    currencyForm.addEventListener('submit', handleConversion);
    // Swap currencies button
    swapBtn.addEventListener('click', swapCurrencies);
    // Real-time conversion when amount changes
    amountInput.addEventListener('input', debounce(handleConversion, 500));
}

/**
 * Load available currencies from API and populate dropdowns
 */
async function loadCurrencies() {
    try {
        showLoading('Loading currencies...');
        // Try primary API first
        let data;
        try {
            const response = await fetch(`${API_BASE_URL}USD`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            data = await response.json();
        } catch (apiError) {
            console.warn('Primary API failed, using fallback currencies:', apiError);
            // Fallback with common currencies if API fails
            data = getFallbackCurrencyData();
        }
        currencyData = data;
        exchangeRates = data.rates;
        // Get all currency codes
        const currencies = Object.keys(data.rates);
        if (data.base) {
            currencies.unshift(data.base); // Add base currency to the beginning
        }
        // Remove duplicates and sort
        const uniqueCurrencies = [...new Set(currencies)];
        const sortedCurrencies = sortCurrencies(uniqueCurrencies);
        // Populate both dropdowns
        populateSelect(fromCurrencySelect, sortedCurrencies);
        populateSelect(toCurrencySelect, sortedCurrencies);
        // Set default values
        fromCurrencySelect.value = 'USD';
        toCurrencySelect.value = 'EUR';
        clearError();
        showResult('Select currencies and enter amount to convert');
    } catch (error) {
        console.error('Error loading currencies:', error);
        // Use offline fallback
        loadFallbackCurrencies();
    }
}

/**
 * Get fallback currency data when API is unavailable
 */
function getFallbackCurrencyData() {
    // Common exchange rates (approximate, for demo purposes)
    return {
        base: 'USD',
        rates: {
            'EUR': 0.85,
            'GBP': 0.73,
            'JPY': 110.0,
            'AUD': 1.35,
            'CAD': 1.25,
            'CHF': 0.92,
            'CNY': 6.45,
            'INR': 74.5,
            'SGD': 1.35,
            'KRW': 1180.0,
            'BRL': 5.2,
            'MXN': 20.1,
            'RUB': 73.5,
            'ZAR': 14.8,
            'SEK': 8.5,
            'NOK': 8.6,
            'DKK': 6.3,
            'PLN': 3.9,
            'CZK': 21.5,
            'HUF': 295.0
        }
    };
}

/**
 * Load fallback currencies when all APIs fail
 */
function loadFallbackCurrencies() {
    showError('Unable to fetch live exchange rates. Using approximate rates for demo purposes.');
    const fallbackData = getFallbackCurrencyData();
    currencyData = fallbackData;
    exchangeRates = fallbackData.rates;
    const currencies = Object.keys(fallbackData.rates);
    currencies.unshift(fallbackData.base);
    const sortedCurrencies = sortCurrencies(currencies);
    populateSelect(fromCurrencySelect, sortedCurrencies);
    populateSelect(toCurrencySelect, sortedCurrencies);
    fromCurrencySelect.value = 'USD';
    toCurrencySelect.value = 'EUR';
    showResult('Select currencies and enter amount to convert (using demo rates)');
}

/**
 * Sort currencies with common ones first, then alphabetically
 */
function sortCurrencies(currencies) {
    const common = currencies.filter(curr => commonCurrencies.includes(curr))
                           .sort((a, b) => commonCurrencies.indexOf(a) - commonCurrencies.indexOf(b));
    const others = currencies.filter(curr => !commonCurrencies.includes(curr))
                           .sort();
    return [...common, ...others];
}

/**
 * Populate a select element with currency options
 */
function populateSelect(selectElement, currencies) {
    // Clear existing options except the first one
    selectElement.innerHTML = '<option value="">Select Currency</option>';
    currencies.forEach(currency => {
        const option = document.createElement('option');
        option.value = currency;
        option.textContent = `${currency} - ${getCurrencyName(currency)}`;
        selectElement.appendChild(option);
    });
}

/**
 * Get currency full name (basic implementation)
 */
function getCurrencyName(code) {
    const currencyNames = {
        'USD': 'US Dollar',
        'EUR': 'Euro',
        'GBP': 'British Pound',
        'JPY': 'Japanese Yen',
        'AUD': 'Australian Dollar',
        'CAD': 'Canadian Dollar',
        'CHF': 'Swiss Franc',
        'CNY': 'Chinese Yuan',
        'INR': 'Indian Rupee',
        'SGD': 'Singapore Dollar',
        'KRW': 'South Korean Won',
        'BRL': 'Brazilian Real',
        'MXN': 'Mexican Peso',
        'RUB': 'Russian Ruble',
        'ZAR': 'South African Rand'
    };
    return currencyNames[code] || code;
}

/**
 * Handle currency conversion
 */
async function handleConversion(event) {
    if (event) {
        event.preventDefault();
    }
    // Get form values
    const fromCurrency = fromCurrencySelect.value;
    const toCurrency = toCurrencySelect.value;
    const amount = parseFloat(amountInput.value);
    // Validate inputs
    if (!validateInputs(fromCurrency, toCurrency, amount)) {
        return;
    }
    try {
        // Show loading state
        convertBtn.disabled = true;
        convertBtn.innerHTML = '<span class="loading"></span>Converting...';
        // Get exchange rate and convert
        const convertedAmount = await convertCurrency(fromCurrency, toCurrency, amount);
        // Display result
        const formattedResult = formatCurrency(convertedAmount, toCurrency);
        showResult(`${formatCurrency(amount, fromCurrency)} = ${formattedResult}`);
        clearError();
    } catch (error) {
        console.error('Conversion error:', error);
        showError('Conversion failed. Please try again.');
    } finally {
        // Reset button state
        convertBtn.disabled = false;
        convertBtn.innerHTML = 'Convert';
    }
}

/**
 * Validate form inputs
 */
function validateInputs(fromCurrency, toCurrency, amount) {
    if (!fromCurrency) {
        showError('Please select a source currency.');
        return false;
    }
    if (!toCurrency) {
        showError('Please select a target currency.');
        return false;
    }
    if (isNaN(amount) || amount <= 0) {
        showError('Please enter a valid positive amount.');
        return false;
    }
    if (fromCurrency === toCurrency) {
        showResult(`${formatCurrency(amount, fromCurrency)} = ${formatCurrency(amount, toCurrency)}`);
        return false;
    }
    return true;
}

/**
 * Convert currency using exchange rates
 */
async function convertCurrency(fromCurrency, toCurrency, amount) {
    try {
        // If we don't have rates for the source currency, fetch them
        if (currencyData.base !== fromCurrency) {
            try {
                const response = await fetch(`${API_BASE_URL}${fromCurrency}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                currencyData = await response.json();
                exchangeRates = currencyData.rates;
            } catch (apiError) {
                console.warn('API call failed, using cross-calculation with existing rates');
                // Use cross-calculation if direct API call fails
                return convertUsingCrossCalculation(fromCurrency, toCurrency, amount);
            }
        }
        // Get exchange rate
        const rate = exchangeRates[toCurrency];
        if (!rate) {
            throw new Error(`Exchange rate not found for ${toCurrency}`);
        }
        // Calculate converted amount
        return amount * rate;
    } catch (error) {
        console.error('Conversion error:', error);
        // Try cross-calculation as fallback
        return convertUsingCrossCalculation(fromCurrency, toCurrency, amount);
    }
}

/**
 * Convert using cross-calculation when direct rates aren't available
 */
function convertUsingCrossCalculation(fromCurrency, toCurrency, amount) {
    // Get rates relative to the base currency
    const baseToFrom = getRate(currencyData.base, fromCurrency);
    const baseToTo = getRate(currencyData.base, toCurrency);
    if (!baseToFrom || !baseToTo) {
        throw new Error('Unable to find exchange rates for conversion');
    }
    // Convert: amount in fromCurrency -> base currency -> toCurrency
    const amountInBase = amount / baseToFrom;
    return amountInBase * baseToTo;
}

/**
 * Get exchange rate between two currencies
 */
function getRate(fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) return 1;
    // If from is base currency
    if (currencyData.base === fromCurrency) {
        return exchangeRates[toCurrency] || null;
    }
    // If to is base currency
    if (currencyData.base === toCurrency) {
        const rate = exchangeRates[fromCurrency];
        return rate ? (1 / rate) : null;
    }
    // Both are not base currency, use cross calculation
    const fromRate = exchangeRates[fromCurrency];
    const toRate = exchangeRates[toCurrency];
    if (fromRate && toRate) {
        return toRate / fromRate;
    }
    return null;
}

/**
 * Format currency with symbol and proper decimals
 */
function formatCurrency(amount, currencyCode) {
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currencyCode,
            minimumFractionDigits: 2,
            maximumFractionDigits: 4
        }).format(amount);
    } catch (error) {
        // Fallback formatting if currency code is not recognized
        return `${amount.toFixed(4)} ${currencyCode}`;
    }
}

/**
 * Swap the selected currencies
 */
function swapCurrencies() {
    const fromValue = fromCurrencySelect.value;
    const toValue = toCurrencySelect.value;
    fromCurrencySelect.value = toValue;
    toCurrencySelect.value = fromValue;
    // Re-convert if there's an amount
    if (amountInput.value) {
        handleConversion();
    }
}

/**
 * Show loading message in result area
 */
function showLoading(message) {
    resultText.innerHTML = `<span class="loading"></span>${message}`;
}

/**
 * Show result in the result area
 */
function showResult(message) {
    resultText.textContent = message;
}

/**
 * Show error message
 */
function showError(message) {
    errorContainer.innerHTML = `<div class="error-message">${message}</div>`;
}

/**
 * Clear error message
 */
function clearError() {
    errorContainer.innerHTML = '';
}

/**
 * Debounce function to limit API calls
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Handle network errors gracefully
 */
window.addEventListener('offline', function() {
    showError('You are offline. Please check your internet connection.');
});
window.addEventListener('online', function() {
    clearError();
    showResult('Connection restored. You can now convert currencies.');
});