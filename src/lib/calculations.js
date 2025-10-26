/* [UPDATED] lib.zip/lib/calculations.js */
// src/lib/calculations.js
// --- CALCULATION LOGIC (REFACTORED & CENTRALIZED) ---
import { PRICING, SQM_TO_SQYD, WALLPAPER_SPECS } from './config.js';
import { toNum } from './utils.js';

/**
 * A collection of centralized calculation functions.
 * This is the single source of truth for all pricing and measurement logic.
 */
export const CALC = {
    /**
     * Calculates the style surcharge based on the curtain style.
     * @param {string} style - The style of the curtain (e.g., "ลอน", "ตาไก่", "ม่านพับ", "หลุยส์").
     * @returns {number} The surcharge amount.
     */
    stylePlus: s => PRICING.style_surcharge[s] ?? 0, // Uses config which now includes หลุยส์ and ม่านแป๊บ (with value 0)

    /**
     * Calculates the height surcharge based on the curtain height.
     * @param {number} h - The height of the curtain in meters.
     * @returns {number} The surcharge amount per meter.
     */
    heightPlus: h => {
        // Ensure PRICING.height is sorted descending by threshold if not already
        const sorted = [...PRICING.height].sort((a, b) => b.threshold - a.threshold); //
        for (const entry of sorted) {
            if (h > entry.threshold) return entry.add_per_m; //
        }
        return 0; //
    },

    /**
     * Calculates the fabric yardage required based on style and width.
     * Assumes fabric width of 2.80m is handled by the price_per_m,
     * this calculation is (Width * Multiplier) * 1.09361 (m to yard conversion).
     * @param {string} style - The style of the curtain.
     * @param {number|string} width_m - The width in meters.
     * @returns {number} The required fabric in yards (หลา).
     */
    fabricYardage: (style, width_m) => {
        const w = toNum(width_m);
        if (w <= 0) return 0;
        let multiplier = 0;
        switch (style) {
            case 'ลอน':
            case 'ตาไก่':
            case 'จีบ':
            // case 'ม่านแป๊บ': // [REMOVED] Yardage calculation not relevant for direct pricing
                multiplier = 2.5; // 2.5x fullness
                break;
            case 'ม่านพับ':
                multiplier = 1.2; // 1.2x for Roman blinds
                break;
            case 'หลุยส์':
                // Yardage for Louis is included in its specific price, not calculated separately here.
                // However, the base opaque/sheer layers *might* still use standard yardage.
                // Assuming base layers use standard 2.5x for now.
                multiplier = 2.5;
                break;
             // [NEW] Rod pocket (ม่านแป๊บ) doesn't use standard yardage calc for price
             case 'ม่านแป๊บ':
                 multiplier = 0; // Price calculated directly from width
                 break;
        }
         // If a multiplier applies (not ม่านแป๊บ or invalid), calculate yardage
        if (multiplier > 0) {
            const fabricWidthM = (w * multiplier);
            const fabricYardage = fabricWidthM * 1.09361; // Convert meters to yards
            return fabricYardage;
        }
        return 0; // Return 0 yardage if no multiplier applies
    },

    /**
     * Calculates the number of grommets needed for a curtain set.
     * Based on width, typically even number per panel, around 10-15cm spacing.
     * @param {object} set - The curtain set item data.
     * @returns {number} The total number of grommets.
     */
     calculateGrommets: (set) => {
        const w = toNum(set.width_m);
        if (w <= 0 || set.style !== 'ตาไก่') return 0;

        // Estimate based on width * multiplier / spacing
        const estimatedFabricWidth = w * 2.5; // Assume 2.5x multiplier for grommets
        const approxSpacingCm = 12; // Approximate spacing between grommets
        let count = Math.ceil((estimatedFabricWidth * 100) / approxSpacingCm);

        // Ensure total count is even
        if (count % 2 !== 0) {
            count++;
        }
        // Ensure minimum count (e.g., at least 4 per meter of *original* width)
        count = Math.max(count, Math.ceil(w * 4) * 2); // Ensure even minimum
        return count;
    },


    /**
     * Calculates the price for a single set component (opaque or sheer),
     * applying style and height surcharges, **except for ม่านแป๊บ**.
     * @param {object} p - Parameters object { style, width, height, price_per_m }
     * @returns {number} The calculated price for this component.
     */
    _calculateComponentPrice: (p) => {
        const w = toNum(p.width);
        const h = toNum(p.height);
        const pricePerM = toNum(p.price_per_m);

        if (w <= 0 || h <= 0 || pricePerM <= 0) {
            return 0;
        }

        // --- [NEW] Handle ม่านแป๊บ (Rod Pocket) separately ---
        if (p.style === 'ม่านแป๊บ') {
            const directPrice = w * pricePerM;
            // No multiplier, no style surcharge, no height surcharge for this style
            return Math.round(directPrice / 10) * 10; // Round to nearest 10
        }
        // --- [END NEW] ---

        // --- Standard Calculation for other styles ---
        const styleSurcharge = CALC.stylePlus(p.style);
        const heightSurcharge = CALC.heightPlus(h);

        let multiplier = 0;
        switch (p.style) {
            case 'ลอน':
            case 'ตาไก่':
            case 'จีบ':
                multiplier = 2.5;
                break;
            case 'ม่านพับ':
                multiplier = 1.2; // Roman blinds use less fabric
                break;
            case 'หลุยส์':
                 multiplier = 2.5; // Opaque/Sheer base for Louis still uses 2.5x
                 break;
        }

        if (multiplier === 0) return 0; // Should only happen for invalid styles now

        const basePrice = pricePerM;
        const totalSurcharges = styleSurcharge + heightSurcharge;

        // Final calculation: (BasePrice + Surcharges) * Width (m) * Multiplier
        const finalPrice = (basePrice + totalSurcharges) * w * multiplier;

        // Round to nearest 10
        return Math.round(finalPrice / 10) * 10;
    },

    /**
     * Calculates the total price for a curtain set (ผ้าม่าน), applying minimum price.
     * @param {object} set - A set object from getValues().
     * @returns {object} An object containing total, opaque, sheer, and louis prices.
     */
    calculateSetPrice: function(set) {
        // --- [NEW] Define Minimum Price ---
        const MINIMUM_SET_PRICE = 1000;
        // --- [END NEW] ---

        if (!set || set.is_suspended) {
            return { total: 0, opaque: 0, sheer: 0, louis: 0 };
        }

        const variant = set.fabric_variant || 'ทึบ';
        const style = set.style || 'ลอน';
        const w = toNum(set.width_m);
        const h = toNum(set.height_m);

        let opaquePrice = 0;
        let sheerPrice = 0;
        let louisPrice = 0;

        // --- Calculate Louis Price (if applicable) ---
        if (style === 'หลุยส์') {
            const louisPricePerM = toNum(set.louis_price_per_m);
            if (w > 0 && louisPricePerM > 0) {
                louisPrice = louisPricePerM * w;
                louisPrice = Math.round(louisPrice / 10) * 10;
            }
            // Calculate base layers using _calculateComponentPrice
             if (variant.includes('ทึบ')) {
                 opaquePrice = this._calculateComponentPrice({
                    style: style, // Use 'หลุยส์' for multiplier in base
                    width: w,
                    height: h,
                    price_per_m: set.price_per_m_raw
                });
            }
             if (variant.includes('โปร่ง')) {
                sheerPrice = this._calculateComponentPrice({
                    style: style, // Use 'หลุยส์' for multiplier in base
                    width: w,
                    height: h,
                    price_per_m: set.sheer_price_per_m
                });
            }

        } else {
            // --- Standard Calculation (Non-Louis, including ม่านแป๊บ handled by _calculateComponentPrice) ---
            if (variant.includes('ทึบ')) {
                opaquePrice = this._calculateComponentPrice({
                    style: style,
                    width: w,
                    height: h,
                    price_per_m: set.price_per_m_raw
                });
            }
            if (variant.includes('โปร่ง')) {
                sheerPrice = this._calculateComponentPrice({
                    style: style,
                    width: w,
                    height: h,
                    price_per_m: set.sheer_price_per_m
                });
            }
        }

        const calculatedTotal = opaquePrice + sheerPrice + louisPrice;

        // --- [NEW] Apply Minimum Price ---
        let finalTotal = calculatedTotal;
        if (calculatedTotal > 0 && calculatedTotal < MINIMUM_SET_PRICE) {
            finalTotal = MINIMUM_SET_PRICE;
        }
        // --- [END NEW] ---

        return {
            total: finalTotal, // Return the potentially adjusted total
            opaque: opaquePrice,
            sheer: sheerPrice,
            louis: louisPrice
        };
    },

    /**
     * Calculates the number of wallpaper rolls needed.
     * @param {number} totalWidth - Total width of all walls in meters.
     * @param {number} height - Height of the room in meters.
     * @returns {number} The number of rolls.
     */
    wallpaperRolls: (totalWidth, height) => {
        if (totalWidth <= 0 || height <= 0) return 0; //

        const { ROLL_WIDTH_M, ROLL_LENGTH_M, STRIPS_PER_ROLL_UNDER_2_5M } = WALLPAPER_SPECS; //

        // Calculate strips needed
        const stripsNeeded = Math.ceil(totalWidth / ROLL_WIDTH_M); //

        // Calculate strips per roll
        let stripsPerRoll; //
        if (height <= 2.5) { //
            stripsPerRoll = STRIPS_PER_ROLL_UNDER_2_5M; // 3
        } else if (height <= 3.3) { //
            stripsPerRoll = 2; //
        } else { //
            stripsPerRoll = 1; //
        }

        // Calculate rolls needed
        const rollsNeeded = Math.ceil(stripsNeeded / stripsPerRoll); //
        return rollsNeeded; //
    },

    /**
     * Calculates the total price for an area-based item (blinds, partitions, etc.).
     * @param {object} item - An area-based item object.
     * @returns {object} An object containing total price and area.
     */
    calculateAreaBasedPrice: function(item) {
        if (!item || item.is_suspended) { //
            return { total: 0, sqm: 0, sqyd: 0 }; //
        }
        const w = toNum(item.width_m); //
        const h = toNum(item.height_m); //
        const pricePerSqyd = toNum(item.price_sqyd); //

        if (w <= 0 || h <= 0 || pricePerSqyd <= 0) { //
            return { total: 0, sqm: 0, sqyd: 0 }; //
        }

        const totalSqm = w * h; //
        let totalSqyd = totalSqm * SQM_TO_SQYD; //

        // Minimum area charge: 1 ตร.หลา (1 SqYd)
        if (totalSqyd < 1) { //
            totalSqyd = 1; //
        } else {
             // Round up to the nearest 0.5 sqyd
             totalSqyd = Math.ceil(totalSqyd * 2) / 2;
        }

        const price = totalSqyd * pricePerSqyd; //

        return { //
            total: Math.round(price), // Round final price
            sqm: totalSqm, //
            sqyd: totalSqyd //
        };
    },

    /**
     * Calculates the total price for a wallpaper item.
     * @param {object} wp - A wallpaper object.
     * @returns {object} An object containing detailed price and material calculations.
     */
    calculateWallpaperPrice: function(wp) {
        if (!wp || wp.is_suspended) { //
             return { total: 0, material: 0, install: 0, rolls: 0, sqm: 0 }; //
        }
        const totalWidth = wp.widths?.reduce((sum, w) => sum + toNum(w), 0) || 0; //
        if (totalWidth <= 0) {
            return { total: 0, material: 0, install: 0, rolls: 0, sqm: 0 };
        }

        const height = toNum(wp.height_m); //
        const rolls = this.wallpaperRolls(totalWidth, height); //
        const materialPrice = rolls * toNum(wp.price_per_roll); //

        // Use default 300 only if field is blank/invalid. Respect 0 if entered.
        let installCostPerRoll = 300; // Default
        const savedInstallCost = wp.install_cost_per_roll;
        if (savedInstallCost === 0) { // Explicitly check for 0
            installCostPerRoll = 0;
        } else if (typeof savedInstallCost === 'number' && savedInstallCost > 0) {
            installCostPerRoll = savedInstallCost;
        } else if (toNum(savedInstallCost) > 0) { // Handle string numbers > 0
             installCostPerRoll = toNum(savedInstallCost);
        }
        // If it's undefined, null, empty string, or negative, the default 300 remains.

        const installPrice = rolls * installCostPerRoll; //

        return { //
            total: Math.round(materialPrice + installPrice), //
            material: Math.round(materialPrice), //
            install: Math.round(installPrice), //
            rolls: rolls, //
            sqm: totalWidth * height //
        };
    },
};