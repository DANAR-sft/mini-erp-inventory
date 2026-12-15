namespace MiniErp.Domain.Enums;

public enum StockMovementType
{
    Inbound = 1,      // Barang masuk dari Purchase Order
    Outbound = 2,     // Barang keluar ke klien/cabang
    TransferOut = 3,  // Mutasi keluar antar gudang
    TransferIn = 4,   // Mutasi masuk antar gudang
    Adjustment = 5    // Stock opname / penyesuaian manual
}
