/* [UPDATED] components.zip/components/SetItem.js */
// src/components/SetItem.js
// import './SetItem.css'; // Removed: Styles are in main.css
// [MODIFIED] Added handleCmToMBlur
import { fmtTH, fmtDimension, debounce, toNum, handleCmToMBlur } from '../lib/utils.js';
import { CALC } from '../lib/calculations.js';
import { SELECTORS } from '../lib/config.js'; // Assuming SELECTORS are needed

export function createSetItem(data = {}) {
    const template = document.querySelector(SELECTORS.setTpl); // Use SELECTORS
    if (!template) {
        console.error('Set template not found');
        return null;
    }

    const clone = template.content.cloneNode(true);
    const itemEl = clone.firstElementChild; // Should be the <div class="item-card set-item">
    itemEl.dataset.type = 'set';

    // --- Element Querying ---
    const widthInput = itemEl.querySelector('input[name="width_m"]');
    const heightInput = itemEl.querySelector('input[name="height_m"]');
    const styleSelect = itemEl.querySelector('select[name="set_style"]');
    const fabricVariantSelect = itemEl.querySelector('select[name="fabric_variant"]');
    const pricePerMSelect = itemEl.querySelector('select[name="set_price_per_m"]');
    const sheerPricePerMSelect = itemEl.querySelector('select[name="sheer_price_per_m"]');
    const louisPricePerMSelect = itemEl.querySelector('select[name="louis_price_per_m"]'); // [NEW]
    const fabricCodeInput = itemEl.querySelector('input[name="fabric_code"]');
    const sheerCodeInput = itemEl.querySelector('input[name="sheer_fabric_code"]');
    const openingStyleSelect = itemEl.querySelector('select[name="opening_style"]');
    const adjustmentSideSelect = itemEl.querySelector('select[name="adjustment_side"]'); // Added
    const notesInput = itemEl.querySelector('input[name="notes"]');

    // Control Wrappers
    const openingStyleWrap = itemEl.querySelector('[data-set-control="opening_style_wrap"]');
    const adjustmentSideWrap = itemEl.querySelector('[data-set-control="adjustment_side_wrap"]');
    const louisPriceWrap = itemEl.querySelector('[data-set-control="louis_price_wrap"]'); // [NEW]
    const fabricPriceWrap = itemEl.querySelector('[data-set-control="fabric_price_wrap"]'); // [NEW] Wrapper needed
    const fabricCodeWrap = itemEl.querySelector('[data-set-control="fabric_code_wrap"]'); // [NEW] Wrapper needed

    const sheerWrap = itemEl.querySelector('[data-sheer-wrap]');
    const sheerCodeWrap = itemEl.querySelector('[data-sheer-code-wrap]');

    const summaryEl = itemEl.querySelector('[data-set-summary]');
    const detailsEl = itemEl.querySelector('.item-details-more');
    const moreBtnWrapper = itemEl.querySelector('[data-act="toggle-more-details"]')?.parentElement; // Get wrapper div


    // --- Functions ---
    const getValues = () => ({
        width_m: widthInput.value,
        height_m: heightInput.value,
        style: styleSelect.value,
        fabric_variant: fabricVariantSelect.value,
        price_per_m_raw: pricePerMSelect.value,
        sheer_price_per_m: sheerPricePerMSelect.value,
        louis_price_per_m: louisPricePerMSelect.value, // [NEW]
        is_suspended: itemEl.classList.contains('is-suspended'),
    });

    const recalc = () => {
        const values = getValues();
        const price = CALC.calculateSetPrice(values);
        itemEl.dataset.totalPrice = price.total; // Store total price for global recalc

        let summaryHtml = `ราคา: <b>${fmtTH(price.total)}</b> บ.`;

        // Add details based on style and components
        if (values.style === 'หลุยส์') {
            const parts = [];
            if (price.opaque > 0) parts.push(`ทึบ: ${fmtTH(price.opaque)}`);
            if (price.sheer > 0) parts.push(`โปร่ง: ${fmtTH(price.sheer)}`);
            if (price.louis > 0) parts.push(`หลุยส์: ${fmtTH(price.louis)}`);
            if (parts.length > 0) summaryHtml += ` <small>(${parts.join(', ')})</small>`;
        } else if (price.opaque > 0 && price.sheer > 0) {
            summaryHtml += ` <small>(ทึบ: ${fmtTH(price.opaque)}, โปร่ง: ${fmtTH(price.sheer)})</small>`;
        }

        // [MODIFIED] Use the style value to check for fabricYardage
        const yardage = CALC.fabricYardage(values.style, values.width_m);
        if (yardage > 0) {
             summaryHtml += ` &bull; ใช้ผ้า: ${yardage.toFixed(2)} หลา`;
        }

        if (summaryEl) {
             summaryEl.innerHTML = summaryHtml;
        } else {
             console.warn("Summary element not found for set item.");
        }
    };

    // Debounced recalc for performance, triggers global update via event
    const debouncedRecalcAndUpdate = debounce(() => {
        recalc();
        itemEl.dispatchEvent(new CustomEvent('item-update', { bubbles: true }));
    }, 200);

    const updateFabricVariantUI = () => {
        const style = styleSelect.value;
        const variant = fabricVariantSelect.value;
        const isLouis = style === 'หลุยส์';
        const hasSheer = variant.includes("โปร่ง"); // Check if variant includes sheer
        const isSheerOnly = variant === 'โปร่ง' && !isLouis;
        const isOpaqueOnly = variant === 'ทึบ' && !isLouis;

        // Toggle standard sheer fields (hide for Louis)
        sheerWrap?.classList.toggle('hidden', !hasSheer || isLouis);
        sheerCodeWrap?.classList.toggle('hidden', !hasSheer || isLouis);

        // Standard Opaque Price/Code enable/disable (disable if sheer only OR louis)
        const disableOpaque = isSheerOnly || isLouis;
        if (pricePerMSelect) {
            pricePerMSelect.disabled = disableOpaque;
            if (disableOpaque) pricePerMSelect.value = '';
        }
        if (fabricCodeInput) {
            fabricCodeInput.disabled = disableOpaque;
            if (disableOpaque) fabricCodeInput.value = '';
        }

        // Standard Sheer Price/Code enable/disable (disable if opaque only OR louis)
        const disableSheer = isOpaqueOnly || isLouis;
        if (sheerPricePerMSelect) {
            sheerPricePerMSelect.disabled = disableSheer;
            if (disableSheer) sheerPricePerMSelect.value = '';
        }
        if (sheerCodeInput) {
            sheerCodeInput.disabled = disableSheer;
            if (disableSheer) sheerCodeInput.value = '';
        }
    };

     /** Handles showing/hiding controls based on the selected curtain style. */
    const updateSetControlsVisibility = () => {
        const style = styleSelect.value;
        const isRomanBlind = style === 'ม่านพับ';
        const isLouis = style === 'หลุยส์';
        // [MODIFIED] Also hide opening style for 'ม่านแป๊บ'
        const hideOpeningStyle = isRomanBlind || isLouis || style === 'ม่านแป๊บ';

        // Opening Style: Hide for Roman, Louis, and Rod Pocket
        if (openingStyleWrap) openingStyleWrap.classList.toggle('hidden', hideOpeningStyle);
        // Adjustment Side: Show ONLY for Roman
        if (adjustmentSideWrap) adjustmentSideWrap.classList.toggle('hidden', !isRomanBlind);

        // Louis Price: Show ONLY for Louis
        if (louisPriceWrap) louisPriceWrap.classList.toggle('hidden', !isLouis);

        // Standard Fabric Price/Code: Hide for Louis (it uses its own price)
        if (fabricPriceWrap) fabricPriceWrap.classList.toggle('hidden', isLouis);
        if (fabricCodeWrap) fabricCodeWrap.classList.toggle('hidden', isLouis);

        // Update fabric variant UI based on the new style
        updateFabricVariantUI();
    }


    // --- Event Listeners (Internal to the component's setup) ---
    itemEl.addEventListener('input', (e) => {
        if (e.target === fabricVariantSelect) {
            updateFabricVariantUI();
        }
         if (e.target === styleSelect) {
            updateSetControlsVisibility();
        }
        debouncedRecalcAndUpdate(); // Recalculate and notify global listener
    });

    // [NEW] Add blur listeners for CM -> M conversion
    const handleDimensionBlur = (e) => {
        handleCmToMBlur(e); // Format the value
        debouncedRecalcAndUpdate(); // Trigger recalc after formatting
    };

    widthInput.addEventListener('blur', handleDimensionBlur);
    heightInput.addEventListener('blur', handleDimensionBlur);
    // --- End [NEW] ---


     // Move 'More Details' button to correct place based on initial state (should be hidden)
    if (detailsEl && moreBtnWrapper) {
         const mainGrid = itemEl.querySelector('.item-grid');
         if(mainGrid) mainGrid.appendChild(moreBtnWrapper);
    }

    // --- Initialization ---
    widthInput.value = fmtDimension(data.width_m);
    heightInput.value = fmtDimension(data.height_m);
    styleSelect.value = data.style || 'ลอน';
    fabricVariantSelect.value = data.fabric_variant || 'ทึบ';
    pricePerMSelect.value = data.price_per_m_raw || ''; // Use price_per_m_raw
    sheerPricePerMSelect.value = data.sheer_price_per_m || '';
    louisPricePerMSelect.value = data.louis_price_per_m || ''; // [NEW]
    fabricCodeInput.value = data.fabric_code || '';
    sheerCodeInput.value = data.sheer_fabric_code || '';
    openingStyleSelect.value = data.opening_style || 'แยกกลาง';
    adjustmentSideSelect.value = data.adjustment_side || 'ปรับขวา'; // Added
    notesInput.value = data.notes || '';

    // Set hidden hardware values from data or defaults
    itemEl.querySelector('input[name="track_color"]').value = data.track_color || 'ขาว';
    itemEl.querySelector('input[name="bracket_color"]').value = data.bracket_color || 'ขาว';
    itemEl.querySelector('input[name="finial_color"]').value = data.finial_color || 'ขาว';
    itemEl.querySelector('input[name="grommet_color"]').value = data.grommet_color || 'เงิน'; // Default changed
    itemEl.querySelector('input[name="louis_valance"]').value = data.louis_valance || 'กล่องหลุยส์'; // [NEW] Default value
    itemEl.querySelector('input[name="louis_tassels"]').value = data.louis_tassels || 'สีเข้ากับผ้า'; // [NEW] Default value


    if (data.is_suspended) {
        itemEl.classList.add('is-suspended');
    }

    //updateFabricVariantUI(); // Called by updateSetControlsVisibility
    updateSetControlsVisibility(); // Set initial UI state based on style
    recalc(); // Initial calculation

    return itemEl;
}