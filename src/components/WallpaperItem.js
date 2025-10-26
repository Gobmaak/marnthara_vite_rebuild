// src/components/WallpaperItem.js
// import './WallpaperItem.css'; // Removed: Styles are in main.css
// [MODIFIED] Added handleCmToMBlur
import { fmtTH, fmt, toNum, fmtDimension, debounce, handleCmToMBlur } from '../lib/utils.js';
import { CALC } from '../lib/calculations.js'; //
import { SELECTORS } from '../lib/config.js'; //

// Helper function to create a single wall input row
// [MODIFIED] Added export keyword
export function createWall(data = {}) { //
    const wallTemplate = document.querySelector(SELECTORS.wallTpl); //
    if (!wallTemplate) return null; //

    const clone = wallTemplate.content.cloneNode(true); //
    const wallEl = clone.firstElementChild; // Should be the .wall-input-row
    const input = wallEl.querySelector('input[name="wall_width_m"]'); //
    input.value = fmtDimension(data.width); // Format initial value if provided

    // Unique ID for label association
    const uniqueId = `wall_width_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`; //
    input.id = uniqueId; //
    const label = wallEl.querySelector('label'); //
    if (label) label.setAttribute('for', uniqueId); //

    // [MODIFIED] Removed blur listener from here; will be handled by delegation
    // in createWallpaperItem to ensure recalc is triggered.

    return wallEl; //
}

export function createWallpaperItem(data = {}) { //
    const template = document.querySelector(SELECTORS.wallpaperTpl); //
    if (!template) { //
        console.error('Wallpaper template not found'); //
        return null; //
    }

    const clone = template.content.cloneNode(true); //
    const itemEl = clone.firstElementChild; // Should be the <div class="item-card wallpaper-item">
    itemEl.dataset.type = 'wallpaper'; //

    // --- Element Querying ---
    const heightInput = itemEl.querySelector('[name="wallpaper_height_m"]'); //
    const priceRollInput = itemEl.querySelector('[name="wallpaper_price_roll"]'); //
    const installCostInput = itemEl.querySelector('[name="wallpaper_install_cost"]'); //
    const codeInput = itemEl.querySelector('[name="wallpaper_code"]'); //
    const notesInput = itemEl.querySelector('[name="wallpaper_notes"]'); //
    const wallsContainer = itemEl.querySelector('[data-walls-container]'); // Corrected selector
    const summaryEl = itemEl.querySelector('[data-wallpaper-summary]'); //
    const detailsEl = itemEl.querySelector('.item-details-more'); //
    const moreBtnWrapper = itemEl.querySelector('[data-act="toggle-more-details"]')?.parentElement; //

    // --- Functions ---
    const getValues = () => { //
        return { //
            height_m: heightInput.value, //
            price_per_roll: priceRollInput.value, //
            install_cost_per_roll: installCostInput.value, //
            widths: Array.from(wallsContainer.querySelectorAll('input[name="wall_width_m"]')).map(i => i.value), //
            is_suspended: itemEl.classList.contains('is-suspended'), //
        };
    };

    const recalc = () => { //
        const values = getValues(); //
        const price = CALC.calculateWallpaperPrice(values); //
        itemEl.dataset.totalPrice = price.total; // Store total price

        let summaryHtml = `รวม: <b>${fmtTH(price.total)}</b> บ. `; //
        if(price.material > 0 || price.install > 0) summaryHtml += `<small>(วอลล์: ${fmtTH(price.material)}, ค่าช่าง: ${fmtTH(price.install)})</small>`; //
        if (price.rolls > 0) summaryHtml += ` &bull; พื้นที่: ${fmt(price.sqm, 2)} ตร.ม. &bull; ใช้: ${price.rolls} ม้วน`; //

        if (summaryEl) summaryEl.innerHTML = summaryHtml; //
    };

    const debouncedRecalcAndUpdate = debounce(() => { //
        recalc(); //
        itemEl.dispatchEvent(new CustomEvent('item-update', { bubbles: true })); //
    }, 200);

    // --- Event Listeners (Internal) ---
    itemEl.addEventListener('input', debouncedRecalcAndUpdate); //

    // [NEW] Add blur listeners for CM -> M conversion
    const handleDimensionBlur = (e) => {
        handleCmToMBlur(e); // Format the value
        debouncedRecalcAndUpdate(); // Trigger recalc after formatting
    };

    heightInput.addEventListener('blur', handleDimensionBlur);

    // [NEW] Use event delegation for dynamically added wall inputs
    itemEl.addEventListener('blur', (e) => {
        if (e.target.name === 'wall_width_m') {
            handleDimensionBlur(e);
        }
    }, true); // Use capture phase to handle blur
    // --- End [NEW] ---


     // Move 'More Details' button to correct place based on initial state
    if (detailsEl && moreBtnWrapper) { //
         const mainGrid = itemEl.querySelector('.item-grid'); // Assumes button is initially in details grid
         if(mainGrid) mainGrid.appendChild(moreBtnWrapper); //
    }


    // --- Initialization ---
    if (data.widths && data.widths.length > 0) { //
        data.widths.forEach(width => { //
            const wallEl = createWall({ width }); //
            if (wallEl) wallsContainer.appendChild(wallEl); //
        });
    } else { //
         const wallEl = createWall(); // Add at least one wall input row
         if (wallEl) wallsContainer.appendChild(wallEl); //
    }

    heightInput.value = fmtDimension(data.height_m); //
    priceRollInput.value = data.price_per_roll > 0 ? fmtTH(data.price_per_roll) : ''; //
    
    // [MODIFIED] Respect saved '0' value. Use template default ('300') only if data property is missing.
    // data.install_cost_per_roll comes as number or undefined from storage/payload
    if (data.hasOwnProperty('install_cost_per_roll')) {
         // If 0, display '0'. If > 0, format. If null/undefined/negative, display empty.
         installCostInput.value = data.install_cost_per_roll === 0 ? '0' : (data.install_cost_per_roll > 0 ? fmtTH(data.install_cost_per_roll) : '');
    } else {
        // If property doesn't exist in data, use the template's default value (which should be 300)
         installCostInput.value = installCostInput.value; // Keep template default
    }
        
    codeInput.value = data.wallpaper_code || ''; //
    notesInput.value = data.notes || ''; //

    if (data.is_suspended) { //
        itemEl.classList.add('is-suspended'); //
    }

    recalc(); // Initial calculation

    return itemEl; //
}