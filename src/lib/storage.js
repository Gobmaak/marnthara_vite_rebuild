// src/lib/storage.js
// --- DATA STORAGE & PAYLOAD MANAGEMENT ---
import { APP_VERSION, STORAGE_KEY, SELECTORS } from './config.js';
import { toNum } from './utils.js';
import { getFavorites } from './favorites.js'; // Assuming favorites management is separate

export function buildPayload() {
    const favorites = getFavorites(); // Get current favorites state

    const payload = {
        app_version: APP_VERSION,
        customer_name: document.querySelector(SELECTORS.customerNameInput)?.value || '',
        customer_phone: document.querySelector(SELECTORS.customerPhoneInput)?.value || '',
        customer_address: document.querySelector(SELECTORS.customerAddressInput)?.value || '',
        customer_card_open: document.querySelector(SELECTORS.customerCard)?.open,
        discount: {
            type: document.querySelector(SELECTORS.discountTypeInput)?.value || 'amount',
            value: toNum(document.querySelector(SELECTORS.discountValueInput)?.value)
        },
        rooms: [],
        favorites: favorites // Include favorites in the payload
    };

    document.querySelectorAll(SELECTORS.room).forEach(roomEl => {
        const roomData = {
            id: roomEl.id,
            room_name: roomEl.querySelector(SELECTORS.roomNameInput)?.value || '',
            is_suspended: roomEl.classList.contains('is-suspended'),
            is_open: roomEl.open,
            room_defaults: JSON.parse(roomEl.dataset.roomDefaults || '{}'), // [NEW] Get defaults from dataset
            items: []
        };

        roomEl.querySelector(SELECTORS.allItemsContainer)?.childNodes.forEach(itemEl => {
            // Ensure it's an element node and has the .item-card class
            if (itemEl.nodeType !== 1 || !itemEl.matches(SELECTORS.itemCard)) return;

            // [MODIFIED] Check for placeholder item
            if (itemEl.classList.contains('placeholder-item')) {
                 // Save placeholder data
                 const placeholderData = {
                     type: 'placeholder',
                     is_suspended: itemEl.classList.contains('is-suspended'),
                     width_m: toNum(itemEl.dataset.widthM),
                     height_m: toNum(itemEl.dataset.heightM)
                 };
                 roomData.items.push(placeholderData);
                 return; // Skip to next item
            }
            // --- [END MODIFIED] ---


            const itemType = itemEl.dataset.type;
            if (!itemType) return; // Skip if type is somehow missing

            let itemData = {
                type: itemType,
                is_suspended: itemEl.classList.contains('is-suspended')
            };

            // --- Populate itemData based on type ---
            if (itemType === 'set') {
                Object.assign(itemData, {
                    width_m: toNum(itemEl.querySelector(SELECTORS.setWidthInput)?.value),
                    height_m: toNum(itemEl.querySelector(SELECTORS.setHeightInput)?.value),
                    style: itemEl.querySelector(SELECTORS.setStyleSelect)?.value || '',
                    fabric_variant: itemEl.querySelector(SELECTORS.setFabricVariantSelect)?.value || '',
                    price_per_m_raw: toNum(itemEl.querySelector(SELECTORS.setPricePerMSelect)?.value), // Use raw price for saving
                    sheer_price_per_m: toNum(itemEl.querySelector(SELECTORS.setSheerPricePerMSelect)?.value),
                    louis_price_per_m: toNum(itemEl.querySelector('select[name="louis_price_per_m"]')?.value), // [MODIFIED] Use direct query
                    fabric_code: itemEl.querySelector(SELECTORS.setFabricCodeInput)?.value || '',
                    sheer_fabric_code: itemEl.querySelector(SELECTORS.setSheerCodeInput)?.value || '',
                    opening_style: itemEl.querySelector(SELECTORS.setOpeningStyleSelect)?.value || '',
                    adjustment_side: itemEl.querySelector(SELECTORS.setAdjustmentSideSelect)?.value || 'ปรับขวา', // Added field
                    track_color: itemEl.querySelector(SELECTORS.setTrackColorInput)?.value || 'ขาว',
                    bracket_color: itemEl.querySelector(SELECTORS.setBracketColorInput)?.value || 'ขาว',
                    finial_color: itemEl.querySelector(SELECTORS.setFinialColorInput)?.value || 'ขาว',
                    grommet_color: itemEl.querySelector(SELECTORS.setGrommetColorInput)?.value || 'เงิน', // Updated default
                    louis_valance: itemEl.querySelector('input[name="louis_valance"]')?.value || 'กล่องหลุยส์', // [MODIFIED] Use direct query
                    louis_tassels: itemEl.querySelector('input[name="louis_tassels"]')?.value || 'สีเข้ากับผ้า', // [MODIFIED] Use direct query
                    notes: itemEl.querySelector(SELECTORS.setNotesInput)?.value || '',
                });
            } else if (itemType === 'wallpaper') {
                
                // [MODIFIED] Fix Bug 1: Handle install_cost_per_roll saving correctly
                const installCostEl = itemEl.querySelector(SELECTORS.wallInstallCostInput);
                const rawInstallCost = installCostEl ? installCostEl.value : ''; // Get raw string value
                let finalInstallCost;
                
                if (rawInstallCost === '0') {
                    finalInstallCost = 0; // Explicitly save 0
                } else if (toNum(rawInstallCost) > 0) {
                    finalInstallCost = toNum(rawInstallCost); // Save positive number
                } else {
                    finalInstallCost = undefined; // Save empty/invalid as undefined
                }

                Object.assign(itemData, {
                    height_m: toNum(itemEl.querySelector(SELECTORS.wallHeightInput)?.value),
                    wallpaper_code: itemEl.querySelector(SELECTORS.wallCodeInput)?.value || '',
                    price_per_roll: toNum(itemEl.querySelector(SELECTORS.wallPriceRollInput)?.value),
                    install_cost_per_roll: finalInstallCost, // [FIXED]
                    notes: itemEl.querySelector(SELECTORS.wallNotesInput)?.value || '',
                    // Get all wall widths associated with this item
                    widths: Array.from(itemEl.querySelectorAll(SELECTORS.wallWidthInput)).map(el => toNum(el.value)),
                });
            } else if (itemEl.matches(SELECTORS.areaBasedItem)) { // All other types use the area-based form
                 Object.assign(itemData, {
                    width_m: toNum(itemEl.querySelector(SELECTORS.areaWidthInput)?.value),
                    height_m: toNum(itemEl.querySelector(SELECTORS.areaHeightInput)?.value),
                    price_sqyd: toNum(itemEl.querySelector(SELECTORS.areaPriceSqydInput)?.value),
                    code: itemEl.querySelector(SELECTORS.areaCodeInput)?.value || '',
                    notes: itemEl.querySelector(SELECTORS.areaNotesInput)?.value || '',
                });
                // Add specific fields for certain area-based types
                if (itemType === 'partition' || itemType === 'pleated_screen') {
                    itemData.opening_style = itemEl.querySelector('select[name="opening_style"]')?.value || 'แยกกลาง'; // Use direct query
                }
                if (['wooden_blind', 'roller_blind', 'vertical_blind', 'aluminum_blind'].includes(itemType)) {
                    itemData.adjustment_side = itemEl.querySelector('select[name="adjustment_side"]')?.value || 'ปรับขวา'; // Use direct query
                }
            }
            // --- End populate itemData ---

            roomData.items.push(itemData);
        });
        payload.rooms.push(roomData);
    });
    return payload;
}

export function saveData() {
    try {
        const currentPayload = buildPayload();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentPayload));
        // console.log("Data saved:", currentPayload); // Optional: for debugging
    } catch (error) {
        console.error("Failed to save data to localStorage:", error);
        // Maybe show a user-facing error here if saving is critical
    }
}