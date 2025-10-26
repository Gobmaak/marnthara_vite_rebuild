// src/components/AreaBasedItem.js
// import './AreaBasedItem.css'; // Removed: Styles in main.css
// [MODIFIED] Added handleCmToMBlur
import { fmtTH, toNum, fmt, fmtDimension, debounce, handleCmToMBlur } from '../lib/utils.js';
import { CALC } from '../lib/calculations.js';
import { SELECTORS, ITEM_CONFIG } from '../lib/config.js'; // Import config

// Use ITEM_CONFIG for dynamic class names and display names
// const ITEM_TYPE_CONFIG moved to config.js

export function createAreaBasedItem(type, data = {}) {
    const template = document.querySelector(SELECTORS.areaBasedTpl);
    if (!template) {
        console.error('AreaBased template not found');
        return null;
    }

    const clone = template.content.cloneNode(true);
    const itemEl = clone.firstElementChild; // Should be the <div class="item-card area-based-item">
    itemEl.dataset.type = type;

    // Get config for this specific type
    const config = ITEM_CONFIG[type] || { name: 'ของตกแต่ง', className: 'default-item' };
    itemEl.classList.add(`${type.replace(/_/g, '-')}-item`); // Add specific class based on type


    // --- Element Querying ---
    const typeDisplay = itemEl.querySelector('.item-type-display');
    const widthInput = itemEl.querySelector('[name="area_width_m"]');
    const heightInput = itemEl.querySelector('[name="area_height_m"]');
    const priceSqydInput = itemEl.querySelector('[name="area_price_sqyd"]');
    const codeInput = itemEl.querySelector('[name="area_code"]');
    const notesInput = itemEl.querySelector('[name="area_notes"]');
    const favButton = itemEl.querySelector('.btn-favorite');
    const showFavsButton = itemEl.querySelector('.btn-show-favs'); // Added
    const summaryEl = itemEl.querySelector('[data-area-summary]');
    const detailsEl = itemEl.querySelector('.item-details-more');
     const moreBtnWrapper = itemEl.querySelector('[data-act="toggle-more-details"]')?.parentElement;


    // --- Dynamic Fields ---
    const detailsGrid = detailsEl?.querySelector('.item-grid'); // Find grid within details
    const priceGroup = detailsGrid?.querySelector('[name="area_price_sqyd"]')?.closest('.form-group');
    let openingStyleSelect, adjustmentSideSelect;

    // Add dynamic fields before the price input group if detailsGrid and priceGroup exist
    if (detailsGrid && priceGroup) {
        if (type === 'partition' || type === 'pleated_screen') {
            const group = document.createElement('div');
            group.className = 'form-group';
            group.innerHTML = `
                <label>รูปแบบเปิด
                    <select name="opening_style">
                        <option value="แยกกลาง">แยกกลาง</option>
                        <option value="เก็บข้างเดียว">เก็บข้างเดียว</option>
                    </select>
                </label>
            `;
            detailsGrid.insertBefore(group, priceGroup); // Insert *before* price
            openingStyleSelect = group.querySelector('select');
        } else if (['wooden_blind', 'roller_blind', 'vertical_blind', 'aluminum_blind'].includes(type)) {
            const group = document.createElement('div');
            group.className = 'form-group';
            group.innerHTML = `
                <label>เชือกปรับ
                    <select name="adjustment_side">
                        <option value="ปรับขวา">ปรับขวา</option>
                        <option value="ปรับซ้าย">ปรับซ้าย</option>
                    </select>
                </label>
            `;
            detailsGrid.insertBefore(group, priceGroup); // Insert *before* price
            adjustmentSideSelect = group.querySelector('select');
        }
        // Make price group NOT full width if a dynamic field was added
        if (openingStyleSelect || adjustmentSideSelect) {
             // Find the code input group to potentially make it not full width either
             // const codeGroup = detailsGrid.querySelector('[name="area_code"]')?.closest('.form-group-with-favorites'); // [REMOVED]

            // Check if priceGroup exists before removing class
             if (priceGroup) priceGroup.classList.remove('full-width-item');
             // [FIXED] Do not remove full-width from code group, keep it full width
             // if (codeGroup) codeGroup.classList.remove('full-width-item');
        }
    }


    // --- Functions ---
    const getValues = () => ({
        width_m: widthInput.value,
        height_m: heightInput.value,
        price_sqyd: priceSqydInput.value,
        is_suspended: itemEl.classList.contains('is-suspended'),
    });

    const recalc = () => {
        const values = getValues();
        // **IMPORTANT: Use calculateAreaBasedPrice**
        const price = CALC.calculateAreaBasedPrice(values);
        itemEl.dataset.totalPrice = price.total; // Store total price

        const areaSummary = price.sqyd > 0 ? ` &bull; พื้นที่: ${fmt(price.sqyd, 2)} ตร.หลา` : '';
        if (summaryEl) summaryEl.innerHTML = `ราคา: <b>${fmtTH(price.total)}</b> บ.${areaSummary}`;
    };

    const debouncedRecalcAndUpdate = debounce(() => {
        recalc();
        itemEl.dispatchEvent(new CustomEvent('item-update', { bubbles: true }));
    }, 200);


    // --- Event Listeners (Internal) ---
    itemEl.addEventListener('input', debouncedRecalcAndUpdate);

    // [NEW] Add blur listeners for CM -> M conversion
    const handleDimensionBlur = (e) => {
        handleCmToMBlur(e); // Format the value
        debouncedRecalcAndUpdate(); // Trigger recalc after formatting
    };

    widthInput.addEventListener('blur', handleDimensionBlur);
    heightInput.addEventListener('blur', handleDimensionBlur);
    // --- End [NEW] ---


     // Move 'More Details' button to correct place based on initial state
    if (detailsEl && moreBtnWrapper) {
         const mainGrid = itemEl.querySelector('.item-grid');
         if(mainGrid) mainGrid.appendChild(moreBtnWrapper);
    }


    // --- Initialization ---
    if (typeDisplay) typeDisplay.textContent = config.name; // Set display name

    // Set data attributes for favorite functionality
    if (codeInput) codeInput.dataset.favoriteType = type;
    if (favButton) favButton.dataset.type = type;
    if (showFavsButton) showFavsButton.dataset.type = type; // Added

    // Set values from data or defaults
    widthInput.value = fmtDimension(data.width_m);
    heightInput.value = fmtDimension(data.height_m);
    priceSqydInput.value = data.price_sqyd > 0 ? fmtTH(data.price_sqyd) : '';
    codeInput.value = data.code || '';
    notesInput.value = data.notes || '';

    // Set dynamic field values if they exist
    if (openingStyleSelect) openingStyleSelect.value = data.opening_style || 'แยกกลาง';
    if (adjustmentSideSelect) adjustmentSideSelect.value = data.adjustment_side || 'ปรับขวา';

    if (data.is_suspended) {
        itemEl.classList.add('is-suspended');
    }

    recalc(); // Initial calculation

    return itemEl;
}