// src/lib/config.js
// --- CONFIGURATION & CONSTANTS ---
export const APP_VERSION = "vite-refactor/6.1.0"; // Updated Version
export const WEBHOOK_URL = "https://your-make-webhook-url.com/your-unique-path";
export const STORAGE_KEY = "marnthara.input.v6.1"; // Updated Storage Key
export const PDF_EXPORT_DELAY_MS = 500;

export const SHOP_CONFIG = {
    name: "ม่านธารา ผ้าม่านและของตกแต่ง",
    address: "65/8 หมู่ 2 ต.ท่าศาลา อ.เมือง จ.ลพบุรี 15000",
    phone: "092-985-9395, 082-552-5595",
    taxId: "1600668000020", // Updated Tax ID from Sandbox02/config.js
    logoUrl: "./assets/logo.png", // [MODIFIED] To disable, set to: ""
    baseVatRate: 0.07, // The standard 7% VAT rate.
    pdf: {
        paymentTerms: "ชำระมัดจำ 50%",
        priceValidity: "30 วัน",
        notes: [
            "ราคานี้รวมค่าติดตั้งแล้ว",
            "ชำระมัดจำ 50% เพื่อยืนยืนการสั่งผลิตสินค้า",
            "ใบเสนอราคานี้มีอายุ 30 วัน นับจากวันที่เสนอราคา"
        ]
    }
};

export const SQM_TO_SQYD = 1.19599;

export const WALLPAPER_SPECS = {
    ROLL_WIDTH_M: 0.53,
    ROLL_LENGTH_M: 10,
    STRIPS_PER_ROLL_UNDER_2_5M: 3
};

export const PRICING = {
    fabric: [1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900, 3000],
    sheer: [1000, 1100, 1200, 1300, 1400, 1500],
    louis: [2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900, 3000, 3100, 3200, 3300, 3400, 3500],
    style_surcharge: { "ลอน": 200, "ตาไก่": 0, "จีบ": 0, "ม่านพับ": 0, "ม่านแป๊บ": 0, "หลุยส์": 0 },
    height: [
        { threshold: 3.2, add_per_m: 300 },
        { threshold: 2.8, add_per_m: 200 },
        { threshold: 2.5, add_per_m: 100 }
    ],
};

export const ITEM_CONFIG = {
    'set': { templateId: '#setTpl', name: 'ผ้าม่าน' },
    'wallpaper': { templateId: '#wallpaperTpl', name: 'วอลล์เปเปอร์' },
    'wooden_blind': { templateId: '#areaBasedTpl', name: 'มู่ลี่ไม้' },
    'roller_blind': { templateId: '#areaBasedTpl', name: 'ม่านม้วน' },
    'vertical_blind': { templateId: '#areaBasedTpl', name: 'ม่านปรับแสง' },
    'partition': { templateId: '#areaBasedTpl', name: 'ฉากกั้นห้อง' },
    'pleated_screen': { templateId: '#areaBasedTpl', name: 'มุ้งจีบ' },
    'aluminum_blind': { templateId: '#areaBasedTpl', name: 'มู่ลี่อลูมิเนียม' }
};

export const SELECTORS = {
	
	// --- [START Central Control Modal] ---
    centralControlModal: '#centralControlModal',
    centralControlModalCloseBtn: '#centralControlModal [data-act="close-modal"]',
    centralControlScope: '.central-control-scope', // Selector for the new button area
    centralControlDefaultsForm: '#centralControlDefaultsForm',
    centralControlDefaultsSubTabs: '#centralControlDefaultsForm .defaults-sub-nav .defaults-tab',
    centralControlDefaultsSubPanels: '#centralControlDefaultsForm .defaults-sub-content-container > .defaults-content',
    centralControlSaveDefaultsBtn: '#centralControlSaveDefaultsBtn',
    centralControlDefaultsRoomName: '#centralControlDefaultsRoomName',

    // Favorites Buttons (1, 2)
    centralControlSelectFavsBtn: '#centralControlSelectFavsBtn',
    centralControlManageFavsBtn: '#centralControlManageFavsBtn',

    // Force Apply Tab (5, 6)
    centralControlSelectForceTypeBtn: '#centralControlSelectForceTypeBtn',
    centralControlForceTypeDisplay: '#centralControlForceTypeDisplay',
    centralControlForceTypeHidden: '#centralControlModal [name="central_control_force_type_hidden"]',
    centralControlForceCodeInput: '#centralControlForceCodeInput', // Changed to use ID (as per conceptual HTML)
    centralControlForcePriceInput: '#centralControlForcePriceInput', // Changed to use ID (as per conceptual HTML)
    centralControlForceApplyBtn: '#centralControlForceApplyBtn',

    // Change Type Tab (7)
    // เปลี่ยนจาก Selectors ของ <select> เป็น Selectors ของปุ่ม/Display/Hidden Input
    centralControlChangeFromBtn: '#centralControlChangeFromTypeBtn', // New
    centralControlChangeFromDisplay: '#centralControlChangeFromTypeDisplay', // New
    centralControlChangeFromHidden: '#centralControlChangeFromTypeHidden', // New
    centralControlChangeToBtn: '#centralControlChangeToTypeBtn', // New
    centralControlChangeToDisplay: '#centralControlChangeToTypeDisplay', // New
    centralControlChangeToHidden: '#centralControlChangeToTypeHidden', // New
    
    // (Optional: Keep the old select selectors commented out or remove if confident in the change)
    // centralControlChangeFromSelect: '#centralControlModal [name="central_control_change_from_type"]',
    // centralControlChangeToSelect: '#centralControlModal [name="central_control_change_to_type"]',

    centralControlChangeTypeBtn: '#centralControlChangeTypeBtn',
	
    // --- App ---
    orderForm: '#orderForm',
    roomsContainer: '#rooms',
    toastContainer: '#toast-container',
    printableContent: '#printable-content',
    filterStatusBar: '#filterStatusBar',

    // --- Header ---
    menuBtn: '#menuBtn',
    menuDropdown: '#menuDropdown',
    undoBtn: '#undoBtn',
    themeToggleBtn: '#themeToggleBtn',
    overviewBtn: '#overviewBtn',
    copyTextBtn: '#copyTextBtn',
    visualReportsBtn: '#visualReportsBtn',
    exportPdfBtn: '#exportPdfBtn',
    submitBtn: '#submitBtn',
    importBtn: '#importBtn',
    exportBtn: '#exportBtn',
    importFavsBtn: '#importFavsBtn',
    exportFavsBtn: '#exportFavsBtn',
    clearItemsBtn: '#clearItemsBtn',
    clearAllBtn: '#clearAllBtn',

    // --- Footer ---
    lockBtn: '#lockBtn',
    quickNavBtn: '#quickNavBtn',
    quickNavDropdown: '#quickNavDropdown',
    quickNavRoomList: '#quickNavRoomList',
    quickNavBtnText: '#quickNavBtnText',
    toggleAllRoomsBtn: '#toggleAllRoomsBtn',
    suspendedItemsBtn: '#suspendedItemsBtn',
    suspendedCountBadge: '#suspendedCountBadge',
    originalTotal: '#originalTotal',
    grandTotal: '#grandTotal',

    // --- File Importers ---
    fileImporter: '#fileImporter',
    favImporter: '#favImporter',

    // --- Customer Card ---
    customerCard: '#customerDetailsCard',
    customerNameInput: '#customer_name',
    customerPhoneInput: '#customer_phone',
    customerAddressInput: '#customer_address',

    // --- Room Card ---
    room: '.room-card',
    roomTpl: '#roomTpl',
    roomNameInput: 'input[name="room_name"]',
    roomNameDisplay: '[data-room-name-display]',
    roomBrief: '[data-room-brief]',
    allItemsContainer: '[data-all-items]',

    // --- Item Card ---
    itemCard: '.item-card',
    itemDetailsMore: '.item-details-more',
    itemGrid: '.item-grid',
    itemTitle: '[data-item-title]',
    toggleDetailsBtn: '[data-act="toggle-more-details"]',

    // --- Set Item (from #setTpl) ---
    setTpl: '#setTpl',
    setWidthInput: 'input[name="width_m"]',
    setHeightInput: 'input[name="height_m"]',
    setStyleSelect: 'select[name="set_style"]',
    setFabricVariantSelect: 'select[name="fabric_variant"]',
    setPricePerMSelect: 'select[name="set_price_per_m"]',
    setSheerPricePerMSelect: 'select[name="sheer_price_per_m"]',
    setLouisPricePerMSelect: 'select[name="louis_price_per_m"]',
    setFabricCodeInput: 'input[name="fabric_code"]',
    setSheerCodeInput: 'input[name="sheer_fabric_code"]',
    setOpeningStyleSelect: 'select[name="opening_style"]',
    setAdjustmentSideSelect: 'select[name="adjustment_side"]',
    setTrackColorInput: 'input[name="track_color"]',
    setBracketColorInput: 'input[name="bracket_color"]',
    setFinialColorInput: 'input[name="finial_color"]',
    setGrommetColorInput: 'input[name="grommet_color"]',
    setLouisValanceInput: 'input[name="louis_valance"]',
    setLouisTasselsInput: 'input[name="louis_tassels"]',
    setNotesInput: 'input[name="notes"]',

    // --- Wallpaper Item (from #wallpaperTpl) ---
    wallpaperTpl: '#wallpaperTpl',
    wallTpl: '#wallTpl',
    wallHeightInput: '[name="wallpaper_height_m"]',
    wallCodeInput: '[name="wallpaper_code"]',
    wallPriceRollInput: '[name="wallpaper_price_roll"]',
    wallInstallCostInput: '[name="wallpaper_install_cost"]',
    wallNotesInput: '[name="wallpaper_notes"]',
    wallWidthInput: '[name="wall_width_m"]',

    // --- Area-Based Item (from #areaBasedTpl) ---
    areaBasedTpl: '#areaBasedTpl',
    areaBasedItem: '.area-based-item',
    areaWidthInput: '[name="area_width_m"]',
    areaHeightInput: '[name="area_height_m"]',
    areaPriceSqydInput: '[name="area_price_sqyd"]',
    areaCodeInput: '[name="area_code"]',
    areaNotesInput: '[name="area_notes"]',

    // --- Modals (General) ---
    modal: '#confirmationModal',
    modalTitle: '#modalTitle',
    modalBody: '#modalBody',

    // --- Discount Modal ---
    discountModal: '#discountModal',
    discountSubtotal: '#discountSubtotal',
    discountPercent: '#discountPercent',
    discountAmount: '#discountAmount',
    discountFinalTotal: '#discountFinalTotal',
    discountTypeInput: '#discount_type',
    discountValueInput: '#discount_value',

    // --- Copy Options Modal ---
    copyOptionsModal: '#copyOptionsModal',

    // --- Visual Reports Modal ---
    visualReportsModal: '#visualReportsModal',
    lookbookModal: '#lookbookModal',
    lookbookModalBody: '#lookbookModalBody',

    // --- Export Options Modal ---
    exportOptionsModal: '#exportOptionsModal',

    // --- Item Type Modal ---
    itemTypeModal: '#itemTypeModal',
    itemTypeModalTitle: '#itemTypeModalTitle',

    // --- Hardware Modal ---
    hardwareModal: '#hardwareModal',
    modalTrackColor: '[name="modal_track_color"]',
    modalBracketColor: '[name="modal_bracket_color"]',
    modalFinialColor: '[name="modal_finial_color"]',
    modalGrommetColor: '[name="modal_grommet_color"]',
    modalLouisValance: '[name="modal_louis_valance"]',
    modalLouisTassels: '[name="modal_louis_tassels"]',
    trackColorGroup: '#trackColorGroup',
    bracketColorGroup: '#bracketColorGroup',
    finialColorGroup: '#finialColorGroup',
    grommetColorGroup: '#grommetColorGroup',
    louisValanceGroup: '#louisValanceGroup',
    louisTasselGroup: '#louisTasselGroup',
    hardwareApplyToRoomBtn: '#hardwareApplyToRoom',

    // --- Favorites Conflict Modal ---
    favoritesConflictModal: '#favoritesConflictModal',

    // --- Favorites Selector Modal ---
    favoritesModal: '#favoritesModal',
    favoritesModalTitle: '#favoritesModalTitle',
    favoritesModalBody: '#favoritesModalBody',
    favSearchInput: '#favSearchInput',
    favSelectorItemTpl: '#favSelectorItemTpl',
    favInput: 'input[data-favorite-type]',

    // --- Favorites Manager Modal ---
    favManagerModal: '#favManagerModal',
    favManagerTitle: '#favManagerTitle',
    favManagerBody: '#favManagerBody',
    favManagerItemTpl: '#favManagerItemTpl',
    favManagerEditBtn: '#favManagerModal [data-act="edit-selected-fav"]',
    favManagerDelBtn: '#favManagerModal [data-act="del-selected-fav"]',
    favAddModal: '#favAddModal',
    favAddCodeInput: '[name="fav_code_add"]',
    favAddPriceInput: '[name="fav_price_add"]',
    favEditModal: '#favEditModal',
    favEditCodeInput: '[name="fav_code_edit"]',
    favEditPriceInput: '[name="fav_price_edit"]',

    // --- Room Defaults / Central Control aliases (for compatibility with ui.js) ---
    roomDefaultsModal: '#centralControlModal',
    roomDefaultsForm: '#centralControlDefaultsForm',

    // --- Force Apply Modal aliases (ui.js expects these IDs) ---
    forceApplyModal: '#forceApplyModal',
    forceApplyTypeModal: '#forceApplyTypeModal',
    forceApplySelectTypeBtn: '#forceApplySelectTypeBtn',

    // --- Manage Fav Types Modal (used by ui.js) ---
    manageFavsTypeModal: '#manageFavsTypeModal',
    manageFavsTypeBody: '#manageFavsTypeBody',

    // --- [NEW] Central Control Modal (explicit selectors also kept) ---
    centralControlModal: '#centralControlModal',
    centralControlScopeRadios: '#centralControlModal input[name="control_scope"]',
    centralControlTabs: '#centralControlModal .central-control-nav .defaults-tab',
    centralControlContentPanels: '#centralControlModal .central-control-content-container > .defaults-content',
    // Defaults Tab
    centralControlDefaultsForm: '#centralControlDefaultsForm',
    centralControlDefaultsSubTabs: '#centralControlDefaultsForm .defaults-sub-nav .defaults-tab',
    centralControlDefaultsSubPanels: '#centralControlDefaultsForm .defaults-sub-content-container > .defaults-content',
    centralControlSaveDefaultsBtn: '#centralControlSaveDefaultsBtn',
    centralControlDefaultsRoomName: '#centralControlDefaultsRoomName',
    // Force Apply Tab
    centralControlSelectForceTypeBtn: '#centralControlSelectForceTypeBtn',
    centralControlForceTypeDisplay: '#centralControlForceTypeDisplay',
    centralControlForceTypeHidden: '#centralControlModal [name="central_control_force_type_hidden"]',
    centralControlForceCodeInput: '#centralControlModal [name="central_control_force_code"]',
    centralControlForcePriceInput: '#centralControlModal [name="central_control_force_price"]',
    centralControlForceApplyBtn: '#centralControlForceApplyBtn',
    // Change Type Tab
    centralControlChangeFromSelect: '#centralControlModal [name="central_control_change_from_type"]',
    centralControlChangeToSelect: '#centralControlModal [name="central_control_change_to_type"]',
    centralControlChangeTypeBtn: '#centralControlChangeTypeBtn',
    // Manage Favs Tab
    centralControlManageFavTypeSelect: '#centralControlModal [name="central_control_manage_fav_type"]',
    centralControlManageFavsBtn: '#centralControlManageFavsBtn',
    // --- [END NEW] Central Control Modal ---
};