
export const LATEST_SCRIPT_VERSION = "22.0";

export const GOOGLE_SCRIPT_CODE = `/**
 * STREET MONKEY BACKEND V22.0 - ESTRUCTURA INTEGRAL "TITAN"
 * - Maneja: Productos, Pedidos, Mesas, Clientes, Finanzas, Choferes, Banners y Duelos RPG.
 * - Estructura: 12 Hojas de Cálculo vinculadas.
 */

const SHEETS = {
  PRODUCTS: 'Productos',
  CONFIG: 'Configuracion',
  ORDERS: 'Pedidos',
  TABLES: 'Mesas',
  CLIENTS: 'Clientes',
  FINANCE: 'Finanzas',
  DRIVERS: 'Choferes',
  REQUESTS: 'Solicitudes',
  BANNERS: 'Banners',
  LOCATIONS: 'UbicacionesMotos',
  PROMOS: 'Promociones',
  DUELS: 'DuelosRPG'
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(15000);
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    let response = { success: false, message: "Acción no reconocida" };
    
    // RUTAS DE MANTENIMIENTO Y DATOS
    if (action === 'get_products') response = getProducts();
    else if (action === 'save_product') response = saveProduct(data.product);
    else if (action === 'get_business_info') response = getBusinessInfo();
    else if (action === 'save_business_info') response = saveBusinessInfo(data.businessInfo);
    else if (action === 'read_orders') response = readOrders();
    else if (action === 'save_order') response = saveOrder(data);
    else if (action === 'update_order_status') response = updateOrderStatus(data.timestamp, data.status);
    else if (action === 'login_client') response = loginClient(data.phone, data.pin);
    else if (action === 'get_banners') response = getBanners();
    else if (action === 'save_banner') response = saveBanner(data.banner);
    else if (action === 'get_finance_summary') response = getFinanceSummary();
    else if (action === 'find_and_resolve_rps_duel') response = findAndResolveRpsDuel(data);
    
    return ContentService.createTextOutput(JSON.stringify(response)).setMimeType(ContentService.MimeType.JSON);
  } catch (e) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: e.toString() })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) { 
  return ContentService.createTextOutput(JSON.stringify({ status: "Online", version: "22.0", timestamp: new Date().toISOString() })).setMimeType(ContentService.MimeType.JSON); 
}

function getSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    // Inicialización automática de cabeceras segun estructura
    if (name === SHEETS.PRODUCTS) sheet.appendRow(['ID', 'Nombre', 'Descripción', 'Precio', 'Categoría', 'Imagen', 'Disponible', 'Stock', 'Destacado', 'Etiquetas', 'Opciones', 'PrecioPorCantidad']);
    if (name === SHEETS.CONFIG) sheet.appendRow(['Key', 'Value']);
    if (name === SHEETS.ORDERS) sheet.appendRow(['ID', 'Fecha', 'Cliente', 'Direccion', 'Telefono', 'Detalle', 'Total', 'Pago', 'Notas', 'Entrega', 'Estado', 'DriverID']);
  }
  return sheet;
}

// FUNCIONES DE ESTRUCTURA (Ejemplos de lectura/escritura)
function getBusinessInfo() {
  const data = getSheet(SHEETS.CONFIG).getDataRange().getValues();
  let info = {}; data.forEach(r => { if (r[0]) info[r[0]] = r[1]; });
  return { success: true, data: info };
}

function saveBusinessInfo(info) {
  const sheet = getSheet(SHEETS.CONFIG); sheet.clear(); sheet.appendRow(['Key', 'Value']);
  Object.keys(info).forEach(key => {
    let val = info[key];
    if (typeof val === 'object') val = JSON.stringify(val);
    sheet.appendRow([key, val]);
  });
  return { success: true };
}

function getProducts() {
  const data = getSheet(SHEETS.PRODUCTS).getDataRange().getValues();
  data.shift(); // Quitar cabecera
  return { success: true, data: data.map(r => ({ id: String(r[0]), name: r[1], price: Number(r[3]) })) };
}
`;
