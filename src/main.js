// src/main.js
// --- MAIN APPLICATION ENTRY POINT (VITE ARCHITECTURE) ---
import './styles/main.css';

import { STORAGE_KEY, SELECTORS, PRICING } from './lib/config.js';
import {
    applyInitialTheme,
    initializeGlobalEventListeners,
    loadPayload,
    recalcAll,
    updateLockState,
    updateToggleAllButtonState,
    updateRoomObserver,
    updateUndoButtonState,
    addRoom // Import addRoom for initial setup if no data exists
} from './lib/ui.js';

/**
 * Populates the price selection dropdowns within the set template.
 * [FIXED] Now includes louis_price_per_m.
 */
function populatePriceDropdowns() {
    const setTemplate = document.querySelector(SELECTORS.setTpl);
    if (!setTemplate) return;

    const fabricSelect = setTemplate.content.querySelector(SELECTORS.setPricePerMSelect);
    const sheerSelect = setTemplate.content.querySelector(SELECTORS.setSheerPricePerMSelect);
    // [ADDED] Query the louis price select
    const louisSelect = setTemplate.content.querySelector(SELECTORS.setLouisPricePerMSelect);

    const createOptions = (prices) => {
        let optionsHtml = '<option value="" hidden>เลือกราคา</option>';
        // Ensure prices is an array before iterating
        if (!Array.isArray(prices)) {
            console.error("Price data for dropdown is not available or not an array.", prices);
            return optionsHtml;
        }
        prices.forEach(price => {
            optionsHtml += `<option value="${price}">${price.toLocaleString('th-TH')}</option>`;
        });
        return optionsHtml;
    };

    if (fabricSelect) fabricSelect.innerHTML = createOptions(PRICING.fabric);
    if (sheerSelect) sheerSelect.innerHTML = createOptions(PRICING.sheer);
    // [ADDED] Populate the louis price select
    if (louisSelect) louisSelect.innerHTML = createOptions(PRICING.louis);
}

/**
 * Initializes the main application.
 */
function init() {
    populatePriceDropdowns(); // Populate ALL price dropdowns first
    applyInitialTheme();
    initializeGlobalEventListeners(); // Set up all event listeners

    // --- INITIAL LOAD ---
    try {
        const storedData = localStorage.getItem(STORAGE_KEY);
        // Check for valid stored data (more robust than just length > 2)
        if (storedData && storedData !== "null" && storedData !== "{}") {
            const parsedData = JSON.parse(storedData);
            // Basic check if it looks like our payload (has rooms array)
            if (parsedData && Array.isArray(parsedData.rooms)) {
                loadPayload(parsedData, false); // Load existing data
            } else {
                 console.warn("Stored data structure seems invalid, starting fresh.");
                 localStorage.removeItem(STORAGE_KEY); // Clear invalid data
                 addRoom(); // Start with one room
                 const customerCard = document.querySelector(SELECTORS.customerCard);
                 if (customerCard) customerCard.open = true;
            }
        } else {
            addRoom(); // Start with one room if nothing is stored
            const customerCard = document.querySelector(SELECTORS.customerCard);
            if (customerCard) customerCard.open = true; // Open customer details for new sessions
        }
    } catch(err) {
        console.error("Failed to load or parse data from localStorage:", err);
        localStorage.removeItem(STORAGE_KEY); // Clear potentially corrupted data
        addRoom(); // Start fresh
         const customerCard = document.querySelector(SELECTORS.customerCard);
         if (customerCard) customerCard.open = true;
    }

    // Initial UI updates after loading or starting fresh
    recalcAll(); // Calculate totals based on loaded/initial state
    updateLockState(); // Apply initial lock state (should be unlocked)
    updateToggleAllButtonState(); // Set correct state for expand/collapse all
    updateRoomObserver(); // Set up intersection observer for quick nav
    updateUndoButtonState(); // Update undo button based on initial state (usually disabled)

    console.log("Marnthara App Initialized (Vite Refactor)");
}

// --- START THE APP ---
// Use DOMContentLoaded to ensure the DOM is ready before interacting with it
document.addEventListener('DOMContentLoaded', init);