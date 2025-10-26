/* [UPDATED] lib.zip/lib/documentGenerator.js */
// src/lib/documentGenerator.js
// --- DOCUMENT & TEXT SUMMARY GENERATION (REFACTORED) ---
import { SHOP_CONFIG, ITEM_CONFIG } from './config.js'; // Added ITEM_CONFIG
import { bahttext, fmt, fmtTH, sanitizeHTML, sanitizeForFilename, toNum } from './utils.js';
import { CALC } from './calculations.js';

// Use ITEM_CONFIG for display names
const ITEM_TYPE_DISPLAY_NAMES = Object.entries(ITEM_CONFIG).reduce((acc, [key, value]) => {
    acc[key] = value.name;
    return acc;
}, {});
// Add specific display name for Louis style within 'set'
ITEM_TYPE_DISPLAY_NAMES['set_louis'] = 'ม่านหลุยส์';


/**
 * [HELPER] Generates the surrounding frame and dimension lines for a visual SVG.
 * @param {object} dimensions - Object with { width, height }.
 * @returns {object} Object with SVG parameters and the dimension lines HTML string.
 */
function _getSvgFrame(dimensions) {
    const { width = 0, height = 0 } = dimensions;
    const PADDING = 15;
    const MAX_W = 100 - PADDING * 2;
    const MAX_H = 100 - PADDING * 2;

    const scale = (width > 0 && height > 0) ? Math.min(MAX_W / width, MAX_H / height) : 1;
    const svgWidth = width * scale;
    const svgHeight = height * scale;

    const x = (100 - svgWidth) / 2;
    const y = (100 - svgHeight) / 2;

    const lines = `
        <line x1="${x}" y1="${y + svgHeight + 5}" x2="${x + svgWidth}" y2="${y + svgHeight + 5}" class="dimension-line" />
        <line x1="${x}" y1="${y + svgHeight + 3}" x2="${x}" y2="${y + svgHeight + 7}" class="dimension-tick" />
        <line x1="${x + svgWidth}" y1="${y + svgHeight + 3}" x2="${x + svgWidth}" y2="${y + svgHeight + 7}" class="dimension-tick" />
        <text x="50" y="${y + svgHeight + 14}" class="dimension-text">${width.toFixed(2)} ม.</text>

        <line x1="${x - 5}" y1="${y}" x2="${x - 5}" y2="${y + svgHeight}" class="dimension-line" />
        <line x1="${x - 7}" y1="${y}" x2="${x - 3}" y2="${y}" class="dimension-tick" />
        <line x1="${x - 7}" y1="${y + svgHeight}" x2="${x - 3}" y2="${y + svgHeight}" class="dimension-tick" />
        <text x="${x - 9}" y="50" class="dimension-text" transform="rotate(-90, ${x - 9}, 50)">${height.toFixed(2)} ม.</text>
    `;

    return { x, y, svgWidth, svgHeight, lines };
}

/** [NEW] Helper to generate opening style indicator */
function _getOpeningIndicatorSvg(item, { y, svgHeight }) {
    // Updated to match select value 'เก็บข้างเดียว'
    if (!item.opening_style || item.opening_style === 'สไลด์เดี่ยว') return ''; // Should not happen often for relevant types
    // Exclude Rod Pocket from showing opening indicator
    if (item.type === 'set' && item.style === 'ม่านแป๊บ') return '';
    const symbol = item.opening_style === 'แยกกลาง' ? '< >' : '→';
    return `
        <rect x="40" y="${y + svgHeight / 2 - 8}" width="20" height="16" rx="3" class="opening-text-bg" />
        <text x="50" y="${y + svgHeight / 2 + 1}" class="opening-text">${symbol}</text>
    `;
}

/** [NEW] Helper to generate adjustment cord indicator */
function _getAdjustmentCordSvg(item, { x, y, svgWidth }) {
    if (!item.adjustment_side) return '';
    const isLeft = item.adjustment_side === 'ปรับซ้าย';
    const cordX = isLeft ? x + 8 : x + svgWidth - 8;
    return `
        <g class="adjustment-cord">
            <circle cx="${cordX}" cy="${y + 3}" r="2"/>
            <line x1="${cordX}" y1="${y + 5}" x2="${cordX}" y2="${y + 15}"/>
        </g>
    `;
}


/**
 * Generates an SVG visualization for a standard curtain set (non-Louis, non-RodPocket, non-Roman).
 * @param {object} item - The curtain set item data.
 * @returns {string} An SVG string.
 */
function _generateStandardCurtainSvg(item) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);

    if (width <= 0 || height <= 0) {
        return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;
    }

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let panels = '';
    const hasSheer = item.fabric_variant.includes('โปร่ง');
    const hasOpaque = item.fabric_variant.includes('ทึบ');

    const drawPanels = (className, yOffset) => {
        const openingStyle = item.opening_style || 'แยกกลาง';
        if (openingStyle === 'แยกกลาง') {
            return `
                <rect x="${x}" y="${y + yOffset}" width="${svgWidth / 2 - 1}" height="${svgHeight}" class="${className}" />
                <rect x="${x + svgWidth / 2 + 1}" y="${y + yOffset}" width="${svgWidth / 2 - 1}" height="${svgHeight}" class="${className}" />
            `;
        }
        return `<rect x="${x}" y="${y + yOffset}" width="${svgWidth}" height="${svgHeight}" class="${className}" />`;
    };

    if (hasSheer) panels += drawPanels('curtain-panel-sheer', 0);
    if (hasOpaque) panels += drawPanels('curtain-panel-opaque', hasSheer ? -2 : 0);

    let styleDecor = '';
    if (item.style === 'ตาไก่') {
        const grommetCount = CALC.calculateGrommets(item) / ((item.opening_style || 'แยกกลาง') === 'แยกกลาง' ? 2 : 1);
        const displayCount = Math.min(Math.floor(grommetCount), Math.max(8, Math.floor(svgWidth / 8)));
        for (let i = 0; i < displayCount; i++) {
            const gx = x + (svgWidth / (displayCount > 1 ? displayCount - 1 : 1)) * i;
            styleDecor += `<circle cx="${gx}" cy="${y + 2}" r="2" class="style-grommet" />`;
        }
    } else if (item.style === 'ลอน') {
        const waveCount = Math.max(4, Math.floor(svgWidth / 10));
        let path = `M ${x},${y}`;
        for (let i = 0; i < waveCount; i++) path += ` q 5,-4 10,0`;
        styleDecor = `<path d="${path}" class="style-ripplefold-path" />`;
    } else if (item.style === 'จีบ') {
         styleDecor = `<text x="${x + 2}" y="${y+5}" class="style-pleat-text">||| ||| ||| ||| |||</text>`;
    }

    const openingNode = _getOpeningIndicatorSvg(item, { x, y, svgWidth, svgHeight });

    return `<svg viewBox="0 0 100 100">${panels}${styleDecor}${openingNode}${lines}</svg>`;
}

/**
 * Generates an SVG visualization for a Louis curtain set.
 * @param {object} item - The curtain set item data.
 * @returns {string} An SVG string.
 */
function _generateLouisCurtainSvg(item) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);

    if (width <= 0 || height <= 0) {
        return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;
    }

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let panels = '';
    const hasSheer = item.fabric_variant.includes('โปร่ง');
    const hasOpaque = item.fabric_variant.includes('ทึบ');

    const drawBasePanels = (className, yOffset) => `
        <rect x="${x}" y="${y + yOffset}" width="${svgWidth / 2 - 1}" height="${svgHeight}" class="${className}" />
        <rect x="${x + svgWidth / 2 + 1}" y="${y + yOffset}" width="${svgWidth / 2 - 1}" height="${svgHeight}" class="${className}" />
    `;

    if (hasSheer) panels += drawBasePanels('curtain-panel-sheer', 0);
    if (hasOpaque) panels += drawBasePanels('curtain-panel-opaque', hasSheer ? -2 : 0);

    const loopCount = Math.max(3, Math.floor(svgWidth / 15));
    const loopWidth = svgWidth / loopCount;
    let valance = '';
    for (let i = 0; i < loopCount; i++) {
        const loopX = x + i * loopWidth;
        valance += `<path d="M ${loopX},${y} Q ${loopX + loopWidth / 2},${y + 10} ${loopX + loopWidth},${y}" class="louis-swag" />`;
    }
    valance += `
        <polygon points="${x},${y} ${x+8},${y} ${x},${y+15}" class="louis-tail" />
        <polygon points="${x + svgWidth},${y} ${x + svgWidth - 8},${y} ${x + svgWidth},${y+15}" class="louis-tail" />
    `;

    let tassels = '';
    if (item.louis_tassels && item.louis_tassels !== 'ไม่มี') {
        tassels += `<circle cx="${x + 5}" cy="${y + 18}" r="2" class="louis-tassel" />`;
        tassels += `<circle cx="${x + svgWidth - 5}" cy="${y + 18}" r="2" class="louis-tassel" />`;
        for (let i = 1; i < loopCount; i++) {
            tassels += `<circle cx="${x + i * loopWidth}" cy="${y + 8}" r="2" class="louis-tassel" />`;
        }
    }

    // Louis doesn't typically show opening indicator in the same way
    // const openingNode = _getOpeningIndicatorSvg(item, { x, y, svgWidth, svgHeight });

    return `<svg viewBox="0 0 100 100">${panels}${valance}${tassels}${lines}</svg>`;
}


/**
 * Generates an SVG for a Roman Blind.
 * @param {object} item - The item data.
 * @returns {string} An SVG string.
 */
function _generateRomanBlindSvg(item) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);
    if (width <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let panels = `<rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="blind-frame" />`;
    const slatCount = 5;
    const slatHeight = svgHeight / slatCount;
    for (let i = 0; i < slatCount; i++) {
        panels += `<rect x="${x + 1}" y="${y + i * slatHeight}" width="${svgWidth - 2}" height="${slatHeight - 1.5}" class="blind-slat" />`;
    }

    const cordNode = _getAdjustmentCordSvg(item, { x, y, svgWidth });
    return `<svg viewBox="0 0 100 100">${panels}${lines}${cordNode}</svg>`;
}

/**
 * [NEW] Generates an SVG for a Rod Pocket Blind (ม่านแป๊บ).
 * @param {object} item - The item data.
 * @returns {string} An SVG string.
 */
function _generateRodPocketSvg(item) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);
    if (width <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let panels = '';
    const hasSheer = item.fabric_variant.includes('โปร่ง');
    const hasOpaque = item.fabric_variant.includes('ทึบ');
    const panelClass = hasOpaque ? 'curtain-panel-opaque' : (hasSheer ? 'curtain-panel-sheer' : 'blind-slat'); // Fallback class

    // Main Panel
    panels += `<rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="${panelClass}" />`;

    // Simulate Top/Bottom Pockets (simple lines)
    const pocketHeight = 3;
    panels += `<line x1="${x}" y1="${y + pocketHeight / 2}" x2="${x + svgWidth}" y2="${y + pocketHeight / 2}" class="style-pleat-line" stroke-width="0.8"/>`; // Top seam
    panels += `<line x1="${x}" y1="${y + pocketHeight}" x2="${x + svgWidth}" y2="${y + pocketHeight}" class="style-pleat-line"/>`; // Bottom of top pocket
    panels += `<line x1="${x}" y1="${y + svgHeight - pocketHeight}" x2="${x + svgWidth}" y2="${y + svgHeight - pocketHeight}" class="style-pleat-line"/>`; // Top of bottom pocket
     panels += `<line x1="${x}" y1="${y + svgHeight - pocketHeight / 2}" x2="${x + svgWidth}" y2="${y + svgHeight - pocketHeight / 2}" class="style-pleat-line" stroke-width="0.8"/>`; // Bottom seam

    // Simulate Gathering (Vertical lines)
    const lineCount = Math.max(8, Math.floor(svgWidth / 4));
    for (let i = 1; i < lineCount; i++) {
        const lineX = x + (svgWidth / lineCount) * i;
        panels += `<line x1="${lineX}" y1="${y + pocketHeight}" x2="${lineX}" y2="${y + svgHeight - pocketHeight}" class="style-pleat-line" opacity="0.5"/>`;
    }

    // Simulate Tie-back (similar to image)
    const tieY = y + svgHeight * 0.5;
    const tieHeight = 8;
    panels += `<rect x="${x + svgWidth * 0.1}" y="${tieY - tieHeight / 2}" width="${svgWidth * 0.8}" height="${tieHeight}" rx="2" class="blind-slat" filter="brightness(0.95)" />`;
    panels += `<rect x="${x + svgWidth * 0.12}" y="${tieY - tieHeight / 2 + 1.5}" width="${svgWidth * 0.76}" height="${tieHeight-3}" rx="1" class="blind-frame" opacity="0.3" />`;

    // No opening indicator needed for Rod Pocket generally
    // const openingNode = _getOpeningIndicatorSvg(item, { x, y, svgWidth, svgHeight });

    return `<svg viewBox="0 0 100 100">${panels}${lines}</svg>`;
}


/**
 * Generates an SVG for blinds (horizontal or vertical).
 * @param {object} item - The item data.
 * @param {boolean} isVertical - True for vertical blinds.
 * @returns {string} An SVG string.
 */
function _generateBlindSvg(item, isVertical = false) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);
    if (width <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let slats = `<rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="blind-frame" />`;
    if (isVertical) {
        const slatCount = Math.max(4, Math.floor(svgWidth / 8));
        const slatWidth = svgWidth / slatCount;
        for (let i = 0; i < slatCount; i++) {
            slats += `<rect x="${x + i * slatWidth + 1}" y="${y}" width="${slatWidth - 2}" height="${svgHeight}" class="blind-slat" />`;
        }
    } else { // Horizontal
        const slatCount = Math.max(3, Math.floor(svgHeight / 6)); // Fewer slats for aluminum/standard
        const slatHeight = svgHeight / slatCount;
        for (let i = 0; i < slatCount; i++) {
            slats += `<rect x="${x + 1}" y="${y + i * slatHeight + 0.5}" width="${svgWidth - 2}" height="${slatHeight - 1}" class="blind-slat" />`;
        }
    }

    const cordNode = _getAdjustmentCordSvg(item, { x, y, svgWidth });
    return `<svg viewBox="0 0 100 100">${slats}${lines}${cordNode}</svg>`;
}

/**
 * Generates a specific SVG for wooden blinds with thicker slats.
 * @param {object} item - The item data.
 * @returns {string} An SVG string.
 */
function _generateWoodenBlindSvg(item) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);
    if (width <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let slats = `<rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="blind-frame" />`;
    const slatCount = Math.max(3, Math.floor(svgHeight / 8)); // Thicker slats, potentially fewer
    const slatHeight = svgHeight / slatCount;
    for (let i = 0; i < slatCount; i++) {
        slats += `<rect x="${x + 1}" y="${y + i * slatHeight}" width="${svgWidth - 2}" height="${slatHeight - 1.5}" rx="0.5" class="wooden-blind-slat" />`;
    }

    const stripWidth = Math.max(2, svgWidth * 0.05);
    const strip1_x = x + svgWidth * 0.25 - stripWidth / 2;
    const strip2_x = x + svgWidth * 0.75 - stripWidth / 2;
    const strips = `
        <rect x="${strip1_x}" y="${y}" width="${stripWidth}" height="${svgHeight}" class="wooden-blind-strip" />
        <rect x="${strip2_x}" y="${y}" width="${stripWidth}" height="${svgHeight}" class="wooden-blind-strip" />
    `;

    const cordNode = _getAdjustmentCordSvg(item, { x, y, svgWidth });
    return `<svg viewBox="0 0 100 100">${slats}${strips}${lines}${cordNode}</svg>`;
}


/**
 * Generates an SVG for a roller blind.
 * @param {object} item - The item data.
 * @returns {string} An SVG string.
 */
function _generateRollerBlindSvg(item) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);
    if (width <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    const content = `
        <rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="roller-fabric" />
        <rect x="${x - 1}" y="${y - 4}" width="${svgWidth + 2}" height="5" rx="2" class="roller-roll" />
        <line x1="${x}" y1="${y + svgHeight}" x2="${x + svgWidth}" y2="${y + svgHeight}" class="roller-bar" />
    `;
    const cordNode = _getAdjustmentCordSvg(item, { x, y: y - 2, svgWidth }); // Adjust cord position relative to roll
    return `<svg viewBox="0 0 100 100">${content}${lines}${cordNode}</svg>`;
}

/**
 * Generates an SVG for partitions or pleated screens.
 * @param {object} item - The item data.
 * @param {boolean} isPleated - True for pleated screens.
 * @returns {string} An SVG string.
 */
function _generatePartitionSvg(item, isPleated = false) {
    const width = toNum(item.width_m);
    const height = toNum(item.height_m);
    if (width <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width, height });

    let content = '';
    if (isPleated) {
        content = `
            <defs>
                <pattern id="pleated-mesh" width="6" height="6" patternUnits="userSpaceOnUse">
                    <path d="M -1 1 L 1 -1 M 0 6 L 6 0" class="pleated-screen-mesh" />
                </pattern>
            </defs>
            <rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="blind-frame" />
            <rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" fill="url(#pleated-mesh)" />
        `;
    } else { // Partition
        const panelCount = Math.max(4, Math.floor(svgWidth / 10)); // More panels for partition
        const panelWidth = svgWidth / panelCount;
        for (let i = 0; i < panelCount; i++) {
            content += `<rect x="${x + i * panelWidth}" y="${y}" width="${panelWidth}" height="${svgHeight}" class="partition-panel" />`;
            if (i > 0) content += `<line x1="${x + i * panelWidth}" y1="${y}" x2="${x + i * panelWidth}" y2="${y + svgHeight}" class="partition-hinge" />`;
        }
    }
    const openingNode = _getOpeningIndicatorSvg(item, { x, y, svgWidth, svgHeight });
    return `<svg viewBox="0 0 100 100">${content}${openingNode}${lines}</svg>`;
}

/**
 * Generates an SVG for wallpaper.
 * @param {object} item - The item data.
 * @returns {string} An SVG string.
 */
function _generateWallpaperSvg(item) {
    const totalWidth = (item.widths || []).reduce((sum, w) => sum + toNum(w), 0);
    const height = toNum(item.height_m);
    if (totalWidth <= 0 || height <= 0) return `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">ไม่มีขนาด</text></svg>`;

    const { x, y, svgWidth, svgHeight, lines } = _getSvgFrame({ width: totalWidth, height });

    // Simple repeating pattern
    let pattern = '';
    const cols = Math.floor(svgWidth / 10);
    const rows = Math.floor(svgHeight / 10);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            pattern += `<circle cx="${x + c*10 + 5}" cy="${y + r*10 + 5}" r="1.5" class="wallpaper-pattern" />`;
        }
    }
    const content = `<rect x="${x}" y="${y}" width="${svgWidth}" height="${svgHeight}" class="blind-frame" /> ${pattern}`;
    return `<svg viewBox="0 0 100 100">${content}${lines}</svg>`;
}


/**
 * Chooses the correct placeholder visualization based on item type and style.
 * Includes specific cases for Roman Blinds, Louis Curtains, and Rod Pocket Curtains.
 * @param {object} item - The item data.
 * @param {string} roomId - The ID of the parent room.
 * @param {number} itemIndex - The index of the item within the room.
 * @returns {string} An HTML string for the placeholder.
 */
function _generateVisualPlaceholder(item, roomId, itemIndex) {
    let svgContent = '';
    let displayName = ITEM_TYPE_DISPLAY_NAMES[item.type] || 'ของตกแต่ง'; // Default display name

    switch (item.type) {
        case 'set':
            // Specific check for style within 'set' type
            if (item.style === 'ม่านพับ') {
                svgContent = _generateRomanBlindSvg(item);
            } else if (item.style === 'หลุยส์') {
                svgContent = _generateLouisCurtainSvg(item);
                displayName = ITEM_TYPE_DISPLAY_NAMES['set_louis'] || 'ม่านหลุยส์'; // Use specific name for Louis
            } else if (item.style === 'ม่านแป๊บ') { // [NEW] Rod Pocket
                svgContent = _generateRodPocketSvg(item);
                 // Keep the default 'ผ้าม่าน' displayName
            } else {
                svgContent = _generateStandardCurtainSvg(item);
                // Keep the default 'ผ้าม่าน' displayName
            }
            break;
        case 'wooden_blind':
            svgContent = _generateWoodenBlindSvg(item);
            break;
        case 'aluminum_blind':
            svgContent = _generateBlindSvg(item, false); // Horizontal
            break;
        case 'vertical_blind':
            svgContent = _generateBlindSvg(item, true); // Vertical
            break;
        case 'roller_blind':
            svgContent = _generateRollerBlindSvg(item);
            break;
        case 'partition':
            svgContent = _generatePartitionSvg(item, false); // Folding panels
            break;
        case 'pleated_screen':
            svgContent = _generatePartitionSvg(item, true); // Pleated look
            break;
        case 'wallpaper':
            svgContent = _generateWallpaperSvg(item);
            break;
        default:
            svgContent = `<svg viewBox="0 0 100 100"><text x="50" y="50" class="fallback-text">${sanitizeHTML(displayName)}</text></svg>`;
            break;
    }
    // Add wrapper div with data attributes for click-to-jump functionality
    return `<div class="visual-placeholder is-clickable"
                 data-act="jump-to-item"
                 data-room-id="${roomId}"
                 data-item-index="${itemIndex}"
                 title="คลิกเพื่อไปยังรายการนี้">${svgContent}</div>`;
}

function _generateSimpleSummary(payload) {
    let summaryText = '\n📃 *สรุปรายการสินค้า*\n';
    let hasItems = false;
    payload.rooms.forEach(room => {
        if (room.is_suspended || !room.items) return;
        const activeItems = room.items.filter(i => {
             if (i.is_suspended) return false;
             if (i.type === 'wallpaper') return (i.widths || []).reduce((a, b) => a + toNum(b), 0) > 0;
             if (i.type === 'set' || ITEM_CONFIG[i.type]?.templateId === '#areaBasedTpl') return toNum(i.width_m) > 0;
             return true;
        });
        if (activeItems.length === 0) return;

        hasItems = true;
        summaryText += `\n*🚪 ห้อง: ${room.room_name || 'ไม่ระบุ'}*\n`;
        let itemCount = 0;
        activeItems.forEach(item => {
            itemCount++;
            let displayName = ITEM_TYPE_DISPLAY_NAMES[item.type] || 'สินค้าตกแต่ง';
            if (item.type === 'set') {
                 if (item.style === 'หลุยส์') {
                    displayName = ITEM_TYPE_DISPLAY_NAMES['set_louis'] || 'ม่านหลุยส์';
                    summaryText += ` ${itemCount}) ${displayName} (${item.fabric_variant || ''})\n`;
                 } else {
                    summaryText += ` ${itemCount}) ${displayName} ${item.style || ''} (${item.fabric_variant || ''})\n`;
                 }
            } else {
                summaryText += ` ${itemCount}) ${displayName}\n`;
            }
        });
    });

    return hasItems ? summaryText + '------------------------------\n' : '';
}


// --- Grand Total Calculation Engine (Centralized) ---
function calculateSubTotal(payload) {
    return payload.rooms.reduce((roomSum, room) => {
        if (room.is_suspended) return roomSum;

        const itemsTotal = room.items?.reduce((itemSum, item) => {
            if (item.is_suspended) return itemSum;

            switch (item.type) {
                case 'set':
                    return itemSum + CALC.calculateSetPrice(item).total;
                case 'wallpaper':
                    return itemSum + CALC.calculateWallpaperPrice(item).total;
                default:
                    if (ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                         return itemSum + CALC.calculateAreaBasedPrice(item).total;
                    }
                    return itemSum; // Ignore items with unknown calculation
            }
        }, 0) || 0;

        return roomSum + itemsTotal;
    }, 0);
}


// --- TEXT SUMMARY ENGINE ---
	export function generateSummaryText(payload, type) {
    const subTotal = calculateSubTotal(payload);
    let discountAmount = 0;
    let discountText = '';

    if (payload.discount && payload.discount.value > 0) {
        if (payload.discount.type === 'percent') {
            discountAmount = subTotal * (payload.discount.value / 100);
            discountText = `🏷️ ส่วนลด (${payload.discount.value}%): -${fmtTH(discountAmount)} บาท\n`;
        } else {
            discountAmount = payload.discount.value;
            discountText = `🏷️ ส่วนลด: -${fmtTH(discountAmount)} บาท\n`;
        }
    }
    const grandTotal = subTotal - discountAmount;


    let text = `🗓️ สรุปข้อมูล (${new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })})\n`;
    text += `👤 ลูกค้า: ${payload.customer_name || '-'}\n`;
    if (type === 'customer' || type === 'owner') {
        text += `📞 โทร: ${payload.customer_phone || '-'}\n`;
        text += `🏠 ที่อยู่: ${payload.customer_address || '-'}\n`;
    }
    text += '------------------------------\n';

    if (type === 'customer') {
        text += _generateSimpleSummary(payload);
        if (discountAmount > 0) {
            text += `\nยอดรวม: ${fmtTH(subTotal)} บาท\n`;
            text += discountText;
        }
        text += `\n💰 *ยอดสุทธิ: ${fmtTH(grandTotal)} บาท*\n`;
        text += `\nขอบคุณที่ใช้บริการค่ะ\n${SHOP_CONFIG.name}\nโทร: ${SHOP_CONFIG.phone}`;
        return text;
    }

    if (type === 'purchase_order' || type === 'owner') {
        if (type === 'owner') {
             text += _generateSimpleSummary(payload);
        }

        const materials = {
            opaqueFabrics: [],
            sheerFabrics: [],
            wallpapers: [],
            allSets: []
        };

        payload.rooms.forEach(room => {
            if (room.is_suspended || !room.items) return;
            room.items.forEach(item => {
                let isValid = !item.is_suspended;
                if (item.type === 'set' || ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                    isValid = isValid && toNum(item.width_m) > 0 && toNum(item.height_m) > 0;
                } else if (item.type === 'wallpaper') {
                    const totalWidth = (item.widths || []).reduce((a, b) => a + toNum(b), 0);
                    isValid = isValid && totalWidth > 0 && toNum(item.height_m) > 0;
                }
                if (!isValid) return;

                switch (item.type) {
                    case 'set':
                        materials.allSets.push(item);
                        // Don't add fabric yardage for Rod Pocket (ม่านแป๊บ) if its price is calculated directly
                        if (item.style !== 'ม่านแป๊บ') {
                            if (item.fabric_variant.includes('ทึบ')) {
                                materials.opaqueFabrics.push({
                                    code: item.fabric_code || '??',
                                    yards: CALC.fabricYardage(item.style, item.width_m)
                                });
                            }
                            if (item.fabric_variant.includes('โปร่ง')) {
                                materials.sheerFabrics.push({
                                    code: item.sheer_fabric_code || '??',
                                    yards: CALC.fabricYardage(item.style, item.width_m)
                                });
                            }
                        }
                        break;
                    case 'wallpaper':
                        const totalWidth = (item.widths || []).reduce((a, b) => a + toNum(b), 0);
                        const rolls = CALC.wallpaperRolls(totalWidth, item.height_m);
                        if (rolls > 0) {
                           materials.wallpapers.push({
                                code: item.wallpaper_code || 'xxx',
                                rolls: rolls
                           });
                        }
                        break;
                    default:
                        if (ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                            const itemTypeKey = item.type;
                            if (!materials[itemTypeKey]) {
                                materials[itemTypeKey] = [];
                            }
                            materials[itemTypeKey].push({
                                code: item.code || 'xxx',
                                width: toNum(item.width_m),
                                height: toNum(item.height_m),
                                opening_style: item.opening_style,
                                adjustment_side: item.adjustment_side
                            });
                        }
                        break;
                }
            });
        });

        // --- Fabric Summary ---
        const fabricTotals = {};
        [...materials.opaqueFabrics, ...materials.sheerFabrics].forEach(f => {
            if (f.yards > 0) {
                fabricTotals[f.code] = (fabricTotals[f.code] || 0) + f.yards;
            }
        });

        if (Object.keys(fabricTotals).length > 0) {
            text += '✂️ *รายการสั่งซื้อ (ผ้า)*\n';
            text += '------------------------------\n';
            materials.opaqueFabrics.filter(f => f.yards > 0).forEach(f => {
                text += `- ผ้าทึบ (Curtain)\n`;
                text += `  รหัส: #${f.code || '??'}\n`;
                text += `  จำนวน: ${f.yards.toFixed(2)} หลา\n\n`;
            });
             materials.sheerFabrics.filter(f => f.yards > 0).forEach(f => {
                text += `- ผ้าโปร่ง (Sheer)\n`;
                text += `  รหัส: #${f.code || '??'}\n`;
                text += `  จำนวน: ${f.yards.toFixed(2)} หลา\n\n`;
            });
            text += '------------------------------\n';
            text += '📊 *สรุปยอดรวมผ้า (ตามรหัส)*\n';
            text += '------------------------------\n';
            for (const [code, totalYards] of Object.entries(fabricTotals)) {
                text += `  - รหัส #${code}: ${totalYards.toFixed(2)} หลา\n`;
            }
            text += '\n';
        }

        // --- Track/Rod Summary ---
        const louisSets = materials.allSets.filter(s => s.style === 'หลุยส์');
        const romanBlindSets = materials.allSets.filter(s => s.style === 'ม่านพับ');
        const grommetSets = materials.allSets.filter(s => s.style === 'ตาไก่');
        const rodPocketSets = materials.allSets.filter(s => s.style === 'ม่านแป๊บ'); // [NEW] Rod Pocket
        const otherSets = materials.allSets.filter(s => !['ม่านพับ', 'ตาไก่', 'หลุยส์', 'ม่านแป๊บ'].includes(s.style));

        if (louisSets.length > 0) {
             text += '------------------------------\n';
             text += '👑 *รายการสั่งซื้อ ราง (หลุยส์)*\n';
             text += '------------------------------\n\n';
             let louisSetCounter = 1;
             louisSets.forEach(set => {
                 text += `(${louisSetCounter++}) ราง ${set.style}, สี: ${set.track_color || 'ขาว'}\n`;
                 text += `  - รางหลัก (ทึบ/โปร่ง): ${Number(set.width_m).toFixed(2)} ม.\n`;
                 text += `  - หัวหลุยส์: ${set.louis_valance || 'กล่องหลุยส์'}\n`;
                 text += `  - พู่: ${set.louis_tassels || 'สีเข้ากับผ้า'}\n`;
                 if (set.notes && type === 'owner') {
                     text += `  📝 หมายเหตุ: ${set.notes}\n`;
                 }
                 text += `\n`;
             });
             const louisTrackLengths = [];
             louisSets.forEach(set => {
                 louisTrackLengths.push(Number(set.width_m));
                 if (set.fabric_variant === 'ทึบ&โปร่ง') {
                     louisTrackLengths.push(Number(set.width_m));
                 }
             });
             const louisLengthCounts = louisTrackLengths.reduce((acc, length) => {
                 const key = length.toFixed(2);
                 acc[key] = (acc[key] || 0) + 1;
                 return acc;
             }, {});
             const louisSortedCounts = Object.entries(louisLengthCounts).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
             if (louisSortedCounts.length > 0) {
                 text += '--- สรุปยอดรวมรางหลุยส์ ---\n';
                 text += '*จำนวนรางที่ต้องตัด (โดยประมาณ):*\n';
                 for (const [length, count] of louisSortedCounts) text += `  - ขนาด ${length} ม. = ${count} เส้น\n`;
                 text += '\n';
             }
        }

        if (romanBlindSets.length > 0) {
            text += '------------------------------\n';
            text += '📏 *รายการสั่งซื้อ รางม่านพับ*\n';
            text += '------------------------------\n\n';
            let romanSetCounter = 1;
             romanBlindSets.forEach(set => {
                text += `(${romanSetCounter++}) รางม่านพับ\n`;
                text += `  - ขนาด: ${Number(set.width_m).toFixed(2)} ม.\n`;
                text += `  - สีราง: ${set.track_color || 'ขาว'}\n`;
                text += `  - เชือกปรับ: ${set.adjustment_side || 'ปรับขวา'}\n`;
                if (set.notes && type === 'owner') {
                    text += `  📝 หมายเหตุ: ${set.notes}\n`;
                }
                text += `\n`;
            });
            const romanLengthCounts = romanBlindSets.reduce((acc, set) => {
                const key = Number(set.width_m).toFixed(2);
                acc[key] = (acc[key] || 0) + 1;
                return acc;
            }, {});
             const romanSortedCounts = Object.entries(romanLengthCounts).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
             if (romanSortedCounts.length > 0) {
                 text += '--- สรุปยอดรวมรางม่านพับ ---\n';
                 text += '*จำนวนรางที่ต้องตัด:*\n';
                 for (const [length, count] of romanSortedCounts) text += `  - ขนาด ${length} ม. = ${count} เส้น\n`;
                 text += '\n';
             }
        }

        if (otherSets.length > 0) {
            text += '------------------------------\n';
            text += '📏 *รายการสั่งซื้อ ราง (ลอน/จีบ)*\n';
            text += '------------------------------\n\n';
            let trackSetCounter = 1;
            otherSets.forEach(set => {
                text += `(${trackSetCounter++}) ราง ${set.style}, สี: ${set.track_color || 'ขาว'}\n`;
                if (set.fabric_variant.includes('ทึบ')) {
                    text += `  - รางทึบ: ${Number(set.width_m).toFixed(2)} ม.\n`;
                }
                if (set.fabric_variant.includes('โปร่ง')) {
                    text += `  - รางโปร่ง: ${Number(set.width_m).toFixed(2)} ม.\n`;
                }
                if (set.notes && type === 'owner') {
                    text += `  📝 หมายเหตุ: ${set.notes}\n`;
                }
                text += `\n`;
            });
            const otherTrackLengths = [];
            otherSets.forEach(set => {
                if (set.fabric_variant.includes('ทึบ')) otherTrackLengths.push(Number(set.width_m));
                if (set.fabric_variant.includes('โปร่ง')) otherTrackLengths.push(Number(set.width_m));
            });
            const otherLengthCounts = otherTrackLengths.reduce((acc, length) => {
                const key = length.toFixed(2);
                acc[key] = (acc[key] || 0) + 1;
                return acc;
            }, {});
            const otherSortedCounts = Object.entries(otherLengthCounts).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
            if (otherSortedCounts.length > 0) {
                text += '--- สรุปยอดรวมรางลอน/จีบ ---\n';
                text += '*จำนวนรางที่ต้องตัด:*\n';
                for (const [length, count] of otherSortedCounts) text += `  - ขนาด ${length} ม. = ${count} เส้น\n`;
                text += '\n';
            }
        }

        if (grommetSets.length > 0) {
            text += '------------------------------\n';
            text += '📏 *รายการสั่งซื้อ ราง (ตาไก่)*\n';
            text += '------------------------------\n\n';
            let grommetSetCounter = 1;
            grommetSets.forEach(set => {
                text += `(${grommetSetCounter++}) ราง ${set.style}, สี: ${set.track_color || 'ขาว'}\n`;
                 if (set.fabric_variant.includes('ทึบ')) {
                    text += `  - รางทึบ: ${Number(set.width_m).toFixed(2)} ม.\n`;
                }
                if (set.fabric_variant.includes('โปร่ง')) {
                    text += `  - รางโปร่ง: ${Number(set.width_m).toFixed(2)} ม.\n`;
                }
                if (set.notes && type === 'owner') {
                    text += `  📝 หมายเหตุ: ${set.notes}\n`;
                }
                text += `\n`;
            });
            text += '--- สรุปยอดรวมรางตาไก่ ---\n';
            const grommetRodLengths = [];
            grommetSets.forEach(set => {
                if (set.fabric_variant.includes('ทึบ')) grommetRodLengths.push(Number(set.width_m));
                if (set.fabric_variant.includes('โปร่ง')) grommetRodLengths.push(Number(set.width_m));
            });
            const STOCK_ROD_LENGTH = 6.0;
            grommetRodLengths.sort((a, b) => b - a);
            const bins = [];
            for (const length of grommetRodLengths) {
                let placed = false;
                for (let i = 0; i < bins.length; i++) {
                    if (bins[i] >= length - 0.001) {
                        bins[i] -= length;
                        placed = true;
                        break;
                    }
                }
                if (!placed) {
                    bins.push(STOCK_ROD_LENGTH - length);
                }
            }
            text += `ใช้รางเต็ม (6 ม.) ทั้งหมด: *${bins.length} เส้น*\n\n`;
            const lengthCounts = grommetRodLengths.reduce((acc, length) => {
                const key = length.toFixed(2);
                acc[key] = (acc[key] || 0) + 1;
                return acc;
            }, {});
            const sortedCounts = Object.entries(lengthCounts).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
            if (sortedCounts.length > 0) {
                text += '*สรุปจำนวนรางที่ต้องตัด:*\n';
                for (const [length, count] of sortedCounts) text += `  - ขนาด ${length} ม. = ${count} เส้น\n`;
                text += '\n';
            }
        }

        // --- [NEW] Rod Pocket Rod Summary ---
        if (rodPocketSets.length > 0) {
            text += '------------------------------\n';
            text += '📏 *รายการสั่งซื้อ ราง (ม่านแป๊บ)*\n';
            text += '------------------------------\n\n';
            let rodPocketCounter = 1;
            rodPocketSets.forEach(set => {
                text += `(${rodPocketCounter++}) ราง ${set.style}, สี: ${set.track_color || 'ขาว'}\n`;
                // Rod Pocket usually uses one rod regardless of fabric variant
                text += `  - ราง: ${Number(set.width_m).toFixed(2)} ม.\n`;
                if (set.notes && type === 'owner') {
                    text += `  📝 หมายเหตุ: ${set.notes}\n`;
                }
                text += `\n`;
            });

            // Summary for Rod Pocket rod lengths
            const rodPocketLengths = rodPocketSets.map(set => Number(set.width_m));
            const rodPocketLengthCounts = rodPocketLengths.reduce((acc, length) => {
                const key = length.toFixed(2);
                acc[key] = (acc[key] || 0) + 1;
                return acc;
            }, {});
            const rodPocketSortedCounts = Object.entries(rodPocketLengthCounts).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
            if (rodPocketSortedCounts.length > 0) {
                text += '--- สรุปยอดรวมรางม่านแป๊บ ---\n';
                text += '*จำนวนรางที่ต้องตัด:*\n';
                for (const [length, count] of rodPocketSortedCounts) text += `  - ขนาด ${length} ม. = ${count} เส้น\n`;
                text += '\n';
            }
        }
        // --- [END NEW] ---

       // --- Hardware Summary ---
        const hardware_summary = {};
        let louisTassels = {};

        materials.allSets.forEach(set => {
            const trackColor = set.track_color || 'ขาว';
            const style = set.style;
            const isDouble = set.fabric_variant === 'ทึบ&โปร่ง';
            const bracketCount = (toNum(set.width_m) >= 1.6 ? 3 : 2); // Standard bracket calc

            if (!hardware_summary[trackColor]) {
                hardware_summary[trackColor] = { brackets: {}, finials: 0, grommets: {}, rodPocketBrackets: 0 }; // Added rodPocketBrackets
            }

            // --- [MODIFIED] Brackets ---
             // Initialize bracket type if not present
            if (!hardware_summary[trackColor].brackets[style]) {
                hardware_summary[trackColor].brackets[style] = { single: 0, double: 0 };
            }
            // Exclude Roman, Louis, AND Rod Pocket from standard bracket counts
            if (style !== 'ม่านพับ' && style !== 'หลุยส์' && style !== 'ม่านแป๊บ') {
                if (isDouble) {
                    hardware_summary[trackColor].brackets[style].double += bracketCount;
                } else {
                    hardware_summary[trackColor].brackets[style].single += bracketCount;
                }
            } else if (style === 'ม่านแป๊บ') { // [NEW] Count Rod Pocket brackets separately
                 hardware_summary[trackColor].rodPocketBrackets += 4; // Add 4 brackets per set
            }

            // --- Finials (End Caps) - Typically for Grommet style only ---
            if (style === 'ตาไก่') {
                const finialCount = isDouble ? 4 : 2; // 2 per rod
                hardware_summary[trackColor].finials += finialCount;
            }

            // --- Grommets ---
            if (style === 'ตาไก่') {
                const grommetColor = set.grommet_color || 'เงิน';
                const grommetCount = CALC.calculateGrommets(set);
                if (!hardware_summary[trackColor].grommets[grommetColor]) {
                    hardware_summary[trackColor].grommets[grommetColor] = 0;
                }
                hardware_summary[trackColor].grommets[grommetColor] += grommetCount;
            }

            // --- Louis Tassels / Tiebacks ---
            if (style === 'หลุยส์') {
                const tasselType = set.louis_tassels || 'สีเข้ากับผ้า';
                if (tasselType !== 'ไม่มี') {
                    louisTassels[tasselType] = (louisTassels[tasselType] || 0) + 2; // Assume 2 per set
                }
            }
        });

        // --- [MODIFIED] Calculate total standard tieback hooks (Exclude Roman, Louis, AND Rod Pocket) ---
        const totalStandardTiebackHooks = materials.allSets.filter(s => !['ม่านพับ', 'หลุยส์', 'ม่านแป๊บ'].includes(s.style)).length * 2;

        const hasStandardBrackets = Object.values(hardware_summary).some(data =>
             Object.values(data.brackets).some(bData => bData.single > 0 || bData.double > 0));
        const hasRodPocketBrackets = Object.values(hardware_summary).some(data => data.rodPocketBrackets > 0); // [NEW] Check Rod Pocket Brackets
        const hasFinials = Object.values(hardware_summary).some(data => data.finials > 0);
        const hasGrommets = Object.values(hardware_summary).some(data => Object.values(data.grommets).some(count => count > 0));
        const hasLouisTassels = Object.keys(louisTassels).length > 0;
        const hasAnyHardware = hasStandardBrackets || hasRodPocketBrackets || hasFinials || hasGrommets || totalStandardTiebackHooks > 0 || hasLouisTassels; // [MODIFIED] Include Rod Pocket Brackets check


        if (hasAnyHardware) {
            text += '------------------------------\n';
            text += '🔩 *รายการสั่งซื้อ อุปกรณ์ (Hardware)*\n';
            text += '------------------------------\n\n';

            // Standard Hardware
            for (const [color, data] of Object.entries(hardware_summary)) {
                let colorHasItems = false;
                let colorText = `**สี${color}**\n`;

                // Standard Brackets Summary
                const bracketStyles = Object.keys(data.brackets);
                 if (bracketStyles.length > 0) {
                    let bracketText = '';
                    bracketStyles.forEach(style => {
                        // Only list brackets for standard styles (excluding RP, R, L)
                        if (!['ม่านพับ', 'หลุยส์', 'ม่านแป๊บ'].includes(style) && (data.brackets[style].single > 0 || data.brackets[style].double > 0)) {
                           bracketText += `    - ${style} (ชั้นเดียว): ${data.brackets[style].single} ตัว\n`;
                           bracketText += `    - ${style} (2ชั้น): ${data.brackets[style].double} ตัว\n`;
                        }
                    });
                     if (bracketText) {
                         colorHasItems = true;
                         colorText += `  - ขาจับ (มาตรฐาน):\n${bracketText}`; // Clarify "มาตรฐาน"
                     }
                }

                // [NEW] Rod Pocket Brackets Summary
                if (data.rodPocketBrackets > 0) {
                     colorHasItems = true;
                     colorText += `  - ขาจับ (ม่านแป๊บ): ${data.rodPocketBrackets} ตัว\n`;
                }

                // Finials Summary
                if (data.finials > 0) {
                    colorHasItems = true;
                    colorText += `  - หัวราง (ตาไก่): ${data.finials} ตัว\n`;
                }

                // Grommets Summary
                const grommetColors = Object.keys(data.grommets);
                if (grommetColors.length > 0) {
                    let grommetText = '';
                    grommetColors.forEach(gColor => {
                        const count = data.grommets[gColor];
                        if (count > 0) {
                            grommetText += `    - สี${gColor}: ${count} ตัว\n`;
                        }
                    });
                     if (grommetText) {
                         colorHasItems = true;
                         colorText += `  - ตาไก่:\n${grommetText}`;
                     }
                }

                if (colorHasItems) {
                    text += colorText + '\n';
                }
            }

            // Grouped Accessories
            let accessoryText = '';
            if (totalStandardTiebackHooks > 0) {
                 accessoryText += `  - ตะขอรวบม่าน (มาตรฐาน): ${totalStandardTiebackHooks} ตัว\n`;
            }
            if (hasLouisTassels) {
                 accessoryText += `  - พู่/สายรวบ (หลุยส์):\n`;
                 for (const [tasselType, count] of Object.entries(louisTassels)) {
                      accessoryText += `    - ${tasselType}: ${count} ชุด\n`;
                 }
            }
             if(accessoryText) {
                  text += '**อุปกรณ์รวม**\n' + accessoryText + '\n';
             }
        }


        // --- Other Area-Based Items Summary ---
        const otherItemTypes = Object.keys(materials).filter(k => !['opaqueFabrics', 'sheerFabrics', 'wallpapers', 'allSets'].includes(k));
        if (otherItemTypes.length > 0) {
            otherItemTypes.sort().forEach(itemType => {
                const items = materials[itemType];
                const displayName = ITEM_TYPE_DISPLAY_NAMES[itemType] || itemType;
                text += '------------------------------\n';
                text += `📦 *รายการสั่งซื้อ ${displayName}*\n`;
                text += '------------------------------\n\n';
                items.forEach(d => {
                    text += `- รหัส: #${d.code || 'xxx'}\n  ขนาด: ${d.width.toFixed(2)} x ${d.height.toFixed(2)} ม.\n`;
                    if (d.opening_style) {
                        text += `  รูปแบบเปิด: ${d.opening_style}\n`;
                    }
                    if (d.adjustment_side) {
                        text += `  เชือกปรับ: ${d.adjustment_side}\n`;
                    }
                    text += `\n`;
                });
            });
        }

        // --- Wallpaper Summary ---
        const wallpaperTotals = {};
        materials.wallpapers.forEach(w => {
            wallpaperTotals[w.code] = (wallpaperTotals[w.code] || 0) + w.rolls;
        });

        if (Object.keys(wallpaperTotals).length > 0) {
            text += '------------------------------\n';
            text += '🎨 *รายการสั่งซื้อ (Wallpaper)*\n';
            text += '------------------------------\n\n';
            for (const [code, totalRolls] of Object.entries(wallpaperTotals)) {
                text += `  - รหัส #${code}: ${totalRolls} ม้วน\n`;
            }
            text += '\n';
        }

        if (type === 'purchase_order') {
            text += '------------------------------\n';
            return text;
        }
    }

    if (type === 'seamstress' || type === 'owner') {
        text += '\n🧵 *รายละเอียดสำหรับช่างเย็บผ้า*\n';

        let roomCount = 0;
        payload.rooms.forEach(room => {
            if (room.is_suspended || !room.items) return;
            // Filter only valid 'set' items for seamstress
            const activeSets = room.items.filter(s => s.type === 'set' && !s.is_suspended && toNum(s.width_m) > 0 && toNum(s.height_m) > 0);
            if (activeSets.length === 0) return;

            if (roomCount > 0) text += '==============================\n';

            text += `\n*🚪 ห้อง: ${room.room_name || 'ไม่ระบุ'}*\n\n`;
            activeSets.forEach((s, itemIndex) => {
                if (itemIndex > 0) text += '--------------------\n';
                const styleName = s.style === 'หลุยส์' ? ITEM_TYPE_DISPLAY_NAMES['set_louis'] || 'ม่านหลุยส์' : s.style;
                text += `*ชุดที่ ${itemIndex + 1}/${activeSets.length}: ${styleName} ${s.fabric_variant}*\n`;

                if (s.style === 'ม่านพับ') {
                     text += `  - เชือกปรับ: ${s.adjustment_side || 'ปรับขวา'}\n`;
                } else if (s.style === 'หลุยส์') {
                    text += `  - หัวหลุยส์: ${s.louis_valance || 'กล่องหลุยส์'}\n`;
                    text += `  - พู่: ${s.louis_tassels || 'สีเข้ากับผ้า'}\n`;
                } else if (s.style !== 'ม่านแป๊บ') { // Exclude opening style for Rod Pocket
                     text += `  - รูปแบบเปิด: ${s.opening_style || 'แยกกลาง'}\n`;
                }

                if (s.style === 'หลุยส์') {
                    if (s.fabric_variant.includes('ทึบ')) text += `  - ผ้าฐาน (ทึบ): #${s.fabric_code || '-'}\n`;
                    if (s.fabric_variant.includes('โปร่ง')) text += `  - ผ้าฐาน (โปร่ง): #${s.sheer_fabric_code || '-'}\n`;
                } else { // Include Rod Pocket here for fabric codes
                    if (s.fabric_variant.includes('ทึบ')) text += `  - ผ้าทึบ: #${s.fabric_code || '-'}\n`;
                    if (s.fabric_variant.includes('โปร่ง')) text += `  - ผ้าโปร่ง: #${s.sheer_fabric_code || '-'}\n`;
                }

                text += `  - ขนาด: กว้าง ${Number(s.width_m).toFixed(2)} x สูง ${Number(s.height_m).toFixed(2)} ม.\n`;
                if (s.notes && type === 'owner') {
                     text += `  📝 หมายเหตุ: ${s.notes}\n`;
                }
            });
             text += '\n';
             roomCount++;
        });

        if (roomCount > 0) text += '==============================\n';
        else text += 'ไม่มีรายการสำหรับช่าง\n------------------------------\n';

        if (type === 'seamstress') return text;
    }

    if (type === 'owner') {
         text += `\n💰 *สรุปยอดรวม: ${fmtTH(grandTotal)} บาท*\n`;
         if (discountAmount > 0) {
            text += `   (ยอดก่อนลด: ${fmtTH(subTotal)} บาท ${discountText.trim()})\n`;
         }
    }

    return text;
}

// Generates the inner HTML for the overview modal
export function generateOverviewHtml(payload) {
    if (!payload.rooms || payload.rooms.length === 0) {
        return '<p class="empty-summary">ไม่มีข้อมูลสำหรับแสดงผล</p>';
    }

    let finalHtml = '';
    const grandTotalSummary = {};
    let totalItemsPriced = 0;

    payload.rooms.forEach(room => {
        if (room.is_suspended || !room.items) return;
        room.items.forEach(item => {
            if (item.is_suspended) return;
            let key = null;
            let price = 0;
            switch (item.type) {
                case 'set':
                    price = CALC.calculateSetPrice(item).total;
                    if (price > 0) {
                        key = item.style === 'หลุยส์' ? 'set_louis' : 'set';
                    }
                    break;
                case 'wallpaper':
                    price = CALC.calculateWallpaperPrice(item).total;
                    if (price > 0) key = item.type;
                    break;
                default:
                    if (ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                         price = CALC.calculateAreaBasedPrice(item).total;
                         if (price > 0) key = item.type;
                    }
                    break;
            }
            if (key) {
                grandTotalSummary[key] = (grandTotalSummary[key] || 0) + 1;
                totalItemsPriced++;
            }
        });
    });

    if (totalItemsPriced > 0) {
        const summaryTags = Object.entries(grandTotalSummary)
            .map(([typeKey, count]) => {
                const displayName = ITEM_TYPE_DISPLAY_NAMES[typeKey] || ITEM_TYPE_DISPLAY_NAMES[typeKey.split('_')[0]] || 'ของตกแต่ง';
                return `
                <span class="summary-tag" data-filter-type="${sanitizeHTML(typeKey)}" title="คลิกเพื่อกรองเฉพาะรายการนี้">
                    ${sanitizeHTML(displayName)} <strong>${count}</strong>
                </span>`;
            })
            .join('');

        if (summaryTags) {
            finalHtml += `
                <div class="overview-summary-group">
                    <h4><i class="ph ph-stack"></i> สรุปประเภทรายการ</h4>
                    <div class="summary-tags-container">
                        ${summaryTags}
                    </div>
                </div>`;
        }
    }

    let roomCardsHtml = '';
    let grandTotalItemsInRooms = 0;
    payload.rooms.forEach(room => {
        if (room.is_suspended || !room.items) return;

        const roomSummary = {};
        let roomItemCountPriced = 0;
        room.items.forEach(item => {
            if (item.is_suspended) return;
            let key = null;
            let price = 0;
            switch (item.type) {
                case 'set':
                    price = CALC.calculateSetPrice(item).total;
                     if (price > 0) {
                        key = item.style === 'หลุยส์' ? 'set_louis' : 'set';
                     }
                    break;
                case 'wallpaper':
                    price = CALC.calculateWallpaperPrice(item).total;
                    if (price > 0) key = item.type;
                    break;
                default:
                     if (ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                         price = CALC.calculateAreaBasedPrice(item).total;
                         if (price > 0) key = item.type;
                    }
                    break;
            }
            if (key) {
                roomSummary[key] = (roomSummary[key] || 0) + 1;
                roomItemCountPriced++;
            }
        });

        if (roomItemCountPriced > 0) {
            grandTotalItemsInRooms += roomItemCountPriced;
            const roomItemsHtml = Object.entries(roomSummary)
                .map(([typeKey, count]) => {
                     const displayName = ITEM_TYPE_DISPLAY_NAMES[typeKey] || ITEM_TYPE_DISPLAY_NAMES[typeKey.split('_')[0]] || 'ของตกแต่ง';
                     return `
                    <div class="overview-item">
                        <span>${sanitizeHTML(displayName)}</span>
                        <span>${count}</span>
                    </div>`;
                 })
                .join('');

            roomCardsHtml += `
                <details class="overview-room-card">
                    <summary class="overview-room-summary">
                        <span class="room-name">${sanitizeHTML(room.room_name) || 'ไม่ระบุชื่อห้อง'}</span>
                        <div class="summary-tags">
                            <span class="room-item-count">${roomItemCountPriced} รายการ</span>
                            <i class="ph ph-caret-down expand-icon"></i>
                        </div>
                    </summary>
                    <div class="overview-room-items">${roomItemsHtml}</div>
                </details>`;
        }
    });

    if (roomCardsHtml) {
        finalHtml += `
            <div class="overview-breakdown-group">
                <h4><i class="ph ph-map-pin-line"></i> แจกแจงตามห้อง</h4>
                ${roomCardsHtml}
            </div>`;
    }

    if (totalItemsPriced === 0 && grandTotalItemsInRooms === 0) {
        return '<p class="empty-summary">ไม่มีรายการที่มีราคาสำหรับแสดงผล</p>';
    }

    return finalHtml;
}


// --- DOCUMENT EXPORT ENGINE ---
	export function generateQuotationHtml(payload, options) {
    const { vatRate = SHOP_CONFIG.baseVatRate, pageBreakBuffer = 3, showDetails = true } = options;

    // --- [NEW] Grouping Logic ---
    const groupedLineItems = [];
    payload.rooms.forEach(room => {
        if (room.is_suspended || !room.items) return;

        const roomPricedItemsTemp = []; // Temporary array for items in this room

        room.items.forEach(item => {
            if (item.is_suspended) return;

            let desc = '', unitPrice = 0, width = 0, height = 0, units = 1;
            let displayName = (item.type === 'set' && item.style === 'หลุยส์')
                 ? (ITEM_TYPE_DISPLAY_NAMES['set_louis'] || 'ม่านหลุยส์')
                 : (ITEM_TYPE_DISPLAY_NAMES[item.type] || 'สินค้าตกแต่ง');
            let detailsHtml = '';

            switch (item.type) {
                case 'set':
                    unitPrice = CALC.calculateSetPrice(item).total; // Price is per unit here
                    if (unitPrice > 0) {
                        width = toNum(item.width_m);
                        height = toNum(item.height_m);
                        const styleDesc = item.style === 'หลุยส์' ? '' : ` ${sanitizeHTML(item.style || '')}`;
                        desc = `${displayName}${styleDesc} (${sanitizeHTML(item.fabric_variant || '')})`;
                        if (showDetails) {
                            detailsHtml = `<br><small>ขนาด ${width.toFixed(2)} x ${height.toFixed(2)} ม.${item.notes ? ` - ${sanitizeHTML(item.notes)}`: ''}</small>`;
                        }
                        units = showDetails ? 1.5 : 1;
                    }
                    break;
                case 'wallpaper':
                    unitPrice = CALC.calculateWallpaperPrice(item).total;
                    if (unitPrice > 0) {
                        const totalWidth = (item.widths || []).reduce((a, b) => a + toNum(b), 0);
                        const rolls = CALC.wallpaperRolls(totalWidth, item.height_m);
                        height = toNum(item.height_m);
                        desc = `${displayName}`;
                        if (showDetails) {
                            detailsHtml = `<br><small>รหัส: ${sanitizeHTML(item.wallpaper_code) || '-'}, สูง ${height.toFixed(2)} ม. (ใช้ ${rolls} ม้วน)</small>`;
                        }
                        units = showDetails ? 1.5 : 1;
                    }
                    break;
                default: // Area-based items
                    if (ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                        unitPrice = CALC.calculateAreaBasedPrice(item).total;
                        if (unitPrice > 0) {
                            width = toNum(item.width_m);
                            height = toNum(item.height_m);
                            desc = `${displayName}`;
                            if (showDetails) {
                                detailsHtml = `<br><small>รหัส: ${sanitizeHTML(item.code) || '-'}, ขนาด ${width.toFixed(2)} x ${height.toFixed(2)} ม.</small>`;
                            }
                            units = showDetails ? 1.5 : 1;
                        }
                    }
                    break;
            }
            // Add to temporary list if priced
            if (unitPrice > 0 && desc) {
                roomPricedItemsTemp.push({ description: desc + detailsHtml, unitPrice: unitPrice, units: units });
            }
        });

        // Group items within the current room
        if (roomPricedItemsTemp.length > 0) {
            groupedLineItems.push({ isRoomHeader: true, roomName: sanitizeHTML(room.room_name) || 'ไม่ระบุชื่อห้อง', units: 1.2 });

            const groupedMap = new Map();
            roomPricedItemsTemp.forEach(item => {
                const key = `${item.description}::${item.unitPrice}`; // Group by description and unit price
                if (groupedMap.has(key)) {
                    groupedMap.get(key).quantity += 1;
                } else {
                    groupedMap.set(key, { ...item, quantity: 1 });
                }
            });

            // Add grouped items to the final list
            groupedMap.forEach(groupedItem => {
                 groupedLineItems.push({
                     ...groupedItem,
                     total: groupedItem.quantity * groupedItem.unitPrice // Calculate total for the group
                 });
            });
        }
    });
     // --- [END NEW] Grouping Logic ---

    // Use groupedLineItems for subtotal calculation
    const subTotal = groupedLineItems.reduce((sum, item) => sum + (item.total || 0), 0);

    if (subTotal === 0) {
        return null; // Return null if there are no priced items
    }

    // --- Calculate Totals (Same as before) ---
    let discountAmount = 0;
    let discountRowHtml = '';
    let subTotalAfterDiscount = subTotal;

    if (payload.discount && payload.discount.value > 0) {
        if (payload.discount.type === 'percent') {
            discountAmount = subTotal * (payload.discount.value / 100);
            discountRowHtml = `<tr><td class="pdf-label">ส่วนลด (${payload.discount.value}%)</td><td class="pdf-amount">-${fmt(discountAmount, 2, true)}</td></tr>`;
        } else {
            discountAmount = payload.discount.value;
            discountRowHtml = `<tr><td class="pdf-label">ส่วนลด</td><td class="pdf-amount">-${fmt(discountAmount, 2, true)}</td></tr>`;
        }
        subTotalAfterDiscount = subTotal - discountAmount;
    }

    const vatAmount = subTotalAfterDiscount * vatRate;
    const grandTotal = subTotalAfterDiscount + vatAmount;

    // --- Pagination Logic (Same as before, now uses groupedLineItems) ---
    const UNITS_PER_FIRST_PAGE = showDetails ? 17 : 20;
    const UNITS_PER_SUBSEQUENT_PAGE = showDetails ? 23 : 28;
    const pages = [];
    let currentPageItems = [];
    let currentUnits = 0;

    groupedLineItems.forEach((item, index) => {
        const pageLimit = pages.length === 0 ? UNITS_PER_FIRST_PAGE : UNITS_PER_SUBSEQUENT_PAGE;
        let forceBreak = false;
        const willOverflow = currentUnits + item.units > pageLimit;
        let willOrphanHeader = false;
        if (item.isRoomHeader && (index < groupedLineItems.length - 1)) {
            const nextItemUnits = groupedLineItems[index + 1].units || (showDetails ? 1.5 : 1);
            if (currentUnits + item.units + nextItemUnits > pageLimit) {
                if (currentUnits + item.units <= pageLimit) {
                    willOrphanHeader = true;
                }
            }
        }
        let leavesUnusableSpace = false;
        if (!willOverflow && !willOrphanHeader && (index < groupedLineItems.length - 1)) {
            const spaceRemainingAfterAdd = pageLimit - (currentUnits + item.units);
            const nextItemUnits = groupedLineItems[index + 1].units || (showDetails ? 1.5 : 1);
            if (spaceRemainingAfterAdd > 0 &&
                spaceRemainingAfterAdd < pageBreakBuffer &&
                spaceRemainingAfterAdd < nextItemUnits &&
                !item.isRoomHeader) {
                 leavesUnusableSpace = true;
            }
        }
        if ((willOverflow || willOrphanHeader || leavesUnusableSpace) && currentPageItems.length > 0) {
            pages.push(currentPageItems);
            currentPageItems = [];
            currentUnits = 0;
        }
        currentPageItems.push(item);
        currentUnits += item.units;
    });
    if (currentPageItems.length > 0) {
        pages.push(currentPageItems);
    }
    // --- [END] Pagination Logic ---


    // --- HTML Generation (Mostly same, but table structure updated) ---
    const today = new Date();
    const dateThai = today.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
    const quoteNumber = `QT-${today.getFullYear()}${(today.getMonth() + 1).toString().padStart(2, '0')}${today.getDate().toString().padStart(2, '0')}`;

    let absoluteLogoUrl = '';
    if (SHOP_CONFIG.logoUrl) {
        try { absoluteLogoUrl = new URL(SHOP_CONFIG.logoUrl, document.baseURI).href; } catch (e) { absoluteLogoUrl = SHOP_CONFIG.logoUrl; }
    }

    let allPagesHtml = '';
    let cumulativeTotal = 0;
    let itemNo = 1;

    pages.forEach((pageItems, pageIndex) => {
        const isFirstPage = pageIndex === 0;
        const isLastPage = pageIndex === pages.length - 1;

        const pageHeader = `
            <div class="pdf-page-header">
                <div class="pdf-header">
                     <div class="pdf-shop-info">
                        ${absoluteLogoUrl ? `<img src="${absoluteLogoUrl}" alt="Logo" class="pdf-logo">` : ''}
                        <div class="pdf-shop-address">
                            <strong><i class="ph ph-github-logo"></i> ${sanitizeHTML(SHOP_CONFIG.name)}</strong><br>
                            ${sanitizeHTML(SHOP_CONFIG.address).replace(/\n/g, '<br>')}<br>
                            โทร: ${sanitizeHTML(SHOP_CONFIG.phone)} | เลขประจำตัวผู้เสียภาษี: ${sanitizeHTML(SHOP_CONFIG.taxId)}
                        </div>
                    </div>
                     <div class="pdf-quote-details">
                        <div class="pdf-title-box"><h1>ใบเสนอราคา ${pages.length > 1 ? (isFirstPage ? '' : '(ต่อ)') : ''}</h1></div>
                        <table class="pdf-quote-meta">
                            <tr><td>เลขที่:</td><td>${quoteNumber}</td></tr>
                            <tr><td>วันที่:</td><td>${dateThai}</td></tr>
                        </table>
                    </div>
                </div>
                ${isFirstPage ? `
                <section class="pdf-customer-details">
                     <div class="pdf-customer-info">
                        <strong>ลูกค้า:</strong> ${sanitizeHTML(payload.customer_name) || '-'}<br>
                        <strong>ที่อยู่:</strong> ${sanitizeHTML(payload.customer_address || '-').replace(/\n/g, '<br>')}<br>
                        <strong>โทร:</strong> ${sanitizeHTML(payload.customer_phone) || '-'}
                    </div>
                    <div class="pdf-customer-meta">
                        <strong>เงื่อนไขชำระเงิน:</strong> ${sanitizeHTML(SHOP_CONFIG.pdf.paymentTerms)}<br>
                        <strong>ยืนราคา:</strong> ${sanitizeHTML(SHOP_CONFIG.pdf.priceValidity)}
                    </div>
                </section>` : ''}
            </div>`;

        const pageFooter = `
            <div class="pdf-page-footer">
                <div class="pdf-footer-info">
                    <span><i class="ph ph-github-logo"></i> ${sanitizeHTML(SHOP_CONFIG.name)} | โทร: ${sanitizeHTML(SHOP_CONFIG.phone)}</span>
                    <span>หน้า ${pageIndex + 1} / ${pages.length}</span>
                </div>
            </div>`;

        let tableRows = '';
        if (!isFirstPage) {
            // [MODIFIED] Adjust colspan for new table structure
            tableRows += `<tr class="pdf-subtotal-row"><td colspan="4">ยอดยกมา (Brought Forward)</td><td class="pdf-text-right">${fmt(cumulativeTotal, 2, true)}</td></tr>`;
        }

        pageItems.forEach(item => {
            if (item.isRoomHeader) {
                 // [MODIFIED] Adjust colspan for new table structure
                tableRows += `<tr class="pdf-room-header"><td colspan="5">ห้อง: ${item.roomName}</td></tr>`;
            } else {
                // [MODIFIED] Add quantity and use unitPrice
                tableRows += `<tr>
                    <td class="pdf-text-center">${itemNo++}</td>
                    <td>${item.description}</td>
                    <td class="pdf-text-center">${item.quantity}</td>
                    <td class="pdf-text-right">${fmt(item.unitPrice, 2, true)}</td>
                    <td class="pdf-text-right">${fmt(item.total, 2, true)}</td>
                </tr>`;
                cumulativeTotal += item.total; // Use item.total (which is already quantity * unitPrice)
            }
        });

        let tableFooter = '';
        if (!isLastPage) {
             // [MODIFIED] Adjust colspan for new table structure
            tableFooter = `<tfoot><tr class="pdf-subtotal-row"><td colspan="4">ยอดยกไป (Carried Forward)</td><td class="pdf-text-right">${fmt(cumulativeTotal, 2, true)}</td></tr></tfoot>`;
        }

        let notesHtml = '';
        if (showDetails && SHOP_CONFIG.pdf.notes && SHOP_CONFIG.pdf.notes.length > 0) {
            notesHtml = `
                <strong>หมายเหตุ:</strong>
                <ul>${SHOP_CONFIG.pdf.notes.map(n => `<li>${sanitizeHTML(n)}</li>`).join('')}</ul>
            `;
        }

        const summarySection = isLastPage ? `
            <div class="pdf-summary-wrapper">
                <section class="pdf-summary-section">
                    <div class="pdf-amount-in-words">
                        ${notesHtml}
                        <div class="pdf-amount-text">( ${bahttext(grandTotal)} )</div>
                    </div>
                    <div class="pdf-totals-block">
                        <table>
                            <tr><td class="pdf-label">รวมเป็นเงิน</td><td class="pdf-amount">${fmt(subTotal, 2, true)}</td></tr>
                            ${discountRowHtml}
                            ${vatRate > 0 ? `<tr><td class="pdf-label">ภาษีมูลค่าเพิ่ม ${(vatRate * 100).toFixed(0)}%</td><td class="pdf-amount">${fmt(vatAmount, 2, true)}</td></tr>` : ''}
                            <tr class="pdf-grand-total"><td class="pdf-label">ยอดรวมสุทธิ</td><td class="pdf-amount">${fmt(grandTotal, 2, true)}</td></tr>
                        </table>
                    </div>
                </section>
                <footer class="pdf-footer-section">
                    <div class="pdf-signature-box"><p>.................................................</p><p>ผู้เสนอราคา</p><p>(<i class="ph ph-github-logo"></i> ${sanitizeHTML(SHOP_CONFIG.name)})</p><p>วันที่: ${dateThai}</p></div>
                    <div class="pdf-signature-box"><p>.................................................</p><p>ลูกค้า / ผู้มีอำนาจลงนาม</p><p>&nbsp;</p><p>วันที่: ......./......./............</p></div>
                </footer>
            </div>
        ` : '';

        allPagesHtml += `
            <div class="pdf-page">
                <div class="pdf-page-content">
                    ${pageHeader}
                    <div class="pdf-page-body">
                        <table class="pdf-items-table">
                             {//* [MODIFIED] Updated Table Header *//}
                            <thead><tr><th style="width:5%;">ลำดับ</th><th style="width:45%;">รายการ</th><th style="width:10%;">จำนวน</th><th style="width:17.5%;">ราคา/หน่วย</th><th style="width:17.5%;">รวม (บาท)</th></tr></thead>
                            <tbody>${tableRows}</tbody>
                            ${tableFooter}
                        </table>
                        ${summarySection}
                    </div>
                    ${pageFooter}
                </div>
            </div>`;
    });

    const customerName = payload.customer_name || 'quote';
    const cleanCustomerName = sanitizeForFilename(customerName);

    return {
        html: `<div id="quotation-template">${allPagesHtml}</div>`,
        fileName: `${quoteNumber}_${cleanCustomerName}`
    };
}

/**
 * Generates the inner HTML for the visual "Look Book" report modal.
 * Includes specific SVG for Rod Pocket curtains.
 * @param {object} payload - The application data payload.
 * @returns {string|null} The HTML string for the modal body, or null if no items exist.
 */
	export function generateLookBookModalHtml(payload) {
    const subTotal = calculateSubTotal(payload);
    let discountAmount = 0;
    if (payload.discount?.value > 0) {
        discountAmount = payload.discount.type === 'percent' ? subTotal * (payload.discount.value / 100) : payload.discount.value;
    }
    const grandTotal = subTotal - discountAmount;

    let hasPricedItems = false;

    let roomsHtml = payload.rooms.map(room => {
        if (room.is_suspended) return '';
        const pricedItems = room.items.filter(item => {
             if (item.is_suspended) return false;
             if (item.type === 'set' || ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                return toNum(item.width_m) > 0 && toNum(item.height_m) > 0;
             } else if (item.type === 'wallpaper') {
                const totalWidth = (item.widths || []).reduce((a, b) => a + toNum(b), 0);
                return totalWidth > 0 && toNum(item.height_m) > 0;
             }
             return false;
        });
        if (pricedItems.length === 0) return '';

        const itemsHtml = pricedItems.map((item, index) => {
            let specHtml = '';
            let titleHtml = '';
            let dimensionRow = '';
            let displayName = '';

            // Set title and display name based on type/style
            if (item.type === 'set') {
                 if (item.style === 'หลุยส์') {
                    displayName = ITEM_TYPE_DISPLAY_NAMES['set_louis'] || 'ม่านหลุยส์';
                    titleHtml = `<h5 class="lookbook-item-title">${sanitizeHTML(displayName)}</h5>`;
                 } else if (item.style === 'ม่านแป๊บ') {
                     displayName = ITEM_TYPE_DISPLAY_NAMES['set'] || 'ผ้าม่าน';
                     titleHtml = `<h5 class="lookbook-item-title">${sanitizeHTML(displayName)} ${sanitizeHTML(item.style)}</h5>`; // Add style to title
                 } else {
                    displayName = ITEM_TYPE_DISPLAY_NAMES['set'] || 'ผ้าม่าน';
                    // Keep title empty for standard curtains, style will be in specs
                 }
            } else {
                displayName = ITEM_TYPE_DISPLAY_NAMES[item.type] || 'ของตกแต่ง';
                titleHtml = `<h5 class="lookbook-item-title">${sanitizeHTML(displayName)}</h5>`;
            }


            switch (item.type) {
                case 'set':
                    dimensionRow = `<tr><td>ขนาด</td><td>${(toNum(item.width_m)).toFixed(2)} x ${(toNum(item.height_m)).toFixed(2)} ม.</td></tr>`;
                    if (item.style === 'หลุยส์') {
                         specHtml = `
                            <tr><td>แบบ</td><td>${displayName} (${sanitizeHTML(item.fabric_variant || '')})</td></tr>
                            ${item.fabric_variant.includes('ทึบ') ? `<tr><td>ผ้าฐาน</td><td>#${sanitizeHTML(item.fabric_code) || '-'}</td></tr>` : ''}
                            ${item.fabric_variant.includes('โปร่ง') ? `<tr><td>ผ้าโปร่ง</td><td>#${sanitizeHTML(item.sheer_fabric_code) || '-'}</td></tr>` : ''}
                            <tr><td>หัวหลุยส์</td><td>${sanitizeHTML(item.louis_valance || 'กล่องหลุยส์')}</td></tr>
                            <tr><td>พู่</td><td>${sanitizeHTML(item.louis_tassels || 'สีเข้ากับผ้า')}</td></tr>
                         `;
                    } else if (item.style === 'ม่านแป๊บ') { // [NEW] Rod Pocket Specs
                         specHtml = `
                             <tr><td>แบบ</td><td>${sanitizeHTML(item.style)} (${sanitizeHTML(item.fabric_variant || '')})</td></tr>
                             ${item.fabric_variant.includes('ทึบ') ? `<tr><td>ผ้า</td><td>#${sanitizeHTML(item.fabric_code) || '-'}</td></tr>` : ''}
                             ${item.fabric_variant.includes('โปร่ง') ? `<tr><td>ผ้า</td><td>#${sanitizeHTML(item.sheer_fabric_code) || '-'}</td></tr>` : ''}
                         `;
                         // No opening/adjustment needed
                    } else { // Standard (Pleat, Grommet, Ripple, Roman)
                        specHtml = `
                            <tr><td>แบบ</td><td>${sanitizeHTML(item.style || '')} (${sanitizeHTML(item.fabric_variant || '')})</td></tr>
                            ${item.fabric_variant.includes('ทึบ') ? `<tr><td>ทึบ</td><td>#${sanitizeHTML(item.fabric_code) || '-'}</td></tr>` : ''}
                            ${item.fabric_variant.includes('โปร่ง') ? `<tr><td>โปร่ง</td><td>#${sanitizeHTML(item.sheer_fabric_code) || '-'}</td></tr>` : ''}
                        `;
                        if (item.style === 'ม่านพับ') {
                            specHtml += `<tr><td>เชือก</td><td>${sanitizeHTML(item.adjustment_side || 'ปรับขวา')}</td></tr>`;
                        } else { // Pleat, Grommet, Ripple
                             specHtml += `<tr><td>เปิด</td><td>${sanitizeHTML(item.opening_style || 'แยกกลาง')}</td></tr>`;
                        }
                    }
                    break;
                case 'wallpaper':
                    const totalWidth = (item.widths || []).reduce((a, b) => a + toNum(b), 0);
                    const rolls = CALC.wallpaperRolls(totalWidth, item.height_m);
                    dimensionRow = `<tr><td>ขนาด</td><td>รวม ${totalWidth.toFixed(2)} ม., สูง ${(toNum(item.height_m)).toFixed(2)} ม.</td></tr>`;
                    specHtml = `
                        <tr><td>รหัส</td><td>#${sanitizeHTML(item.wallpaper_code) || '-'}</td></tr>
                        <tr><td>ใช้</td><td>${rolls} ม้วน</td></tr>
                    `;
                    break;
                default: // Area-based items
                    if (ITEM_CONFIG[item.type]?.templateId === '#areaBasedTpl') {
                        dimensionRow = `<tr><td>ขนาด</td><td>${(toNum(item.width_m)).toFixed(2)} x ${(toNum(item.height_m)).toFixed(2)} ม.</td></tr>`;
                        specHtml = `<tr><td>รหัส</td><td>#${sanitizeHTML(item.code) || '-'}</td></tr>`;
                        if (item.opening_style) {
                            specHtml += `<tr><td>เปิด</td><td>${sanitizeHTML(item.opening_style)}</td></tr>`;
                        }
                        if (item.adjustment_side) {
                            specHtml += `<tr><td>เชือก</td><td>${sanitizeHTML(item.adjustment_side)}</td></tr>`;
                        }
                    }
                    break;
            }
             if (specHtml) hasPricedItems = true;

            return `
                 <div class="lookbook-details">
                    ${_generateVisualPlaceholder(item, room.id, index)}
                    <div class="spec-table-wrapper">
                        ${titleHtml}
                        <table class="spec-table">
                            ${specHtml}
                            ${dimensionRow}
                            ${item.notes ? `<tr><td>โน้ต</td><td>${sanitizeHTML(item.notes)}</td></tr>` : ''}
                        </table>
                    </div>
                </div>
            `;
        }).join('<hr class="lookbook-hr">');

        if (!itemsHtml.trim()) return '';

        return `
            <div class="lookbook-room">
                <h4><i class="ph ph-map-pin"></i> ${sanitizeHTML(room.room_name) || 'ไม่ระบุชื่อห้อง'}</h4>
                ${itemsHtml}
            </div>
        `;
    }).join('');

    if (!hasPricedItems) {
        return `<p class="empty-summary">ไม่มีรายการสำหรับสร้างรายงาน</p>`;
    }

    const summaryHtml = `
        <div class="lookbook-summary">
            <div class="lookbook-customer-info">
                <strong>ลูกค้า:</strong> ${sanitizeHTML(payload.customer_name) || '-'}<br/>
                <strong>ที่อยู่:</strong> ${sanitizeHTML(payload.customer_address || '-').replace(/\n/g, '<br/>')}
            </div>
            <div class="lookbook-totals">
                <span>ยอดรวม (ก่อนส่วนลด): ${fmtTH(subTotal)} บาท</span>
                ${discountAmount > 0 ? `<span>ส่วนลด: -${fmtTH(discountAmount)} บาท</span>` : ''}
                <span class="grand-total">ยอดสุทธิ: ${fmtTH(grandTotal)} บาท</span>
            </div>
        </div>
    `;

    return summaryHtml + roomsHtml;
}