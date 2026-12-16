import { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, X } from 'lucide-react';
import { extractApiErrorMessage } from '../../api/axiosClient';
import { useProducts, useSuppliers, useWarehouses } from '../../hooks/useInventory';
import { useCreatePurchaseOrder } from '../../hooks/usePurchaseOrders';

const poSchema = z.object({
  supplierId: z.string().min(1, 'Supplier wajib dipilih'),
  targetWarehouseId: z.string().min(1, 'Gudang tujuan wajib dipilih'),
  taxPercentage: z.number().min(0, 'Minimal 0%').max(100, 'Maksimal 100%'),
  submitImmediately: z.boolean(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Produk wajib dipilih'),
        quantity: z.number().int().min(1, 'Minimal 1'),
        unitCost: z.number().min(0, 'Tidak boleh negatif'),
      })
    )
    .min(1, 'Minimal harus ada 1 item barang'),
});

type PoFormValues = z.infer<typeof poSchema>;

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

interface CreatePurchaseOrderModalProps {
  onClose: () => void;
}

export function CreatePurchaseOrderModal({ onClose }: CreatePurchaseOrderModalProps) {
  const { data: suppliers = [] } = useSuppliers();
  const { data: warehouses = [] } = useWarehouses();
  const { data: products = [] } = useProducts();

  const createPoMutation = useCreatePurchaseOrder();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PoFormValues>({
    resolver: zodResolver(poSchema),
    defaultValues: {
      supplierId: '',
      targetWarehouseId: '',
      taxPercentage: 11,
      submitImmediately: true,
      items: [{ productId: '', quantity: 1, unitCost: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const watchedItems = useWatch({ control, name: 'items' }) ?? [];
  const watchedTaxPct = useWatch({ control, name: 'taxPercentage' }) ?? 11;

  // Kalkulasi otomatis real-time (selaras dengan rumus backend RecalculateTotals)
  const subTotal = watchedItems.reduce((acc, item) => {
    const qty = Number(item?.quantity) || 0;
    const cost = Number(item?.unitCost) || 0;
    return acc + qty * cost;
  }, 0);

  const taxAmount = Math.round(subTotal * ((Number(watchedTaxPct) || 0) / 100));
  const grandTotal = subTotal + taxAmount;

  const handleProductSelect = (index: number, productId: string) => {
    setValue(`items.${index}.productId`, productId, { shouldValidate: true });
    const selectedProduct = products.find((p) => p.id === productId);
    if (selectedProduct) {
      setValue(`items.${index}.unitCost`, selectedProduct.unitPrice, { shouldValidate: true });
    }
  };

  const onSubmit = async (values: PoFormValues) => {
    setServerError(null);

    try {
      await createPoMutation.mutateAsync({
        supplierId: values.supplierId,
        targetWarehouseId: values.targetWarehouseId,
        taxRate: values.taxPercentage / 100,
        submitImmediately: values.submitImmediately,
        items: values.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitCost: item.unitCost,
        })),
      });
      onClose();
    } catch (err) {
      setServerError(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="my-8 w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Buat Purchase Order (B2B)</h2>
            <p className="text-xs text-slate-500">
              Pemesanan barang multi-item ke supplier dengan kalkulasi pajak PPN otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5">
          {serverError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
              {serverError}
            </div>
          )}

          {/* Informasi Header PO */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Supplier / Vendor
              </label>
              <select
                {...register('supplierId')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
              >
                <option value="">-- Pilih Supplier --</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
              {errors.supplierId && (
                <p className="mt-1 text-xs text-red-600">{errors.supplierId.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Gudang Penerima
              </label>
              <select
                {...register('targetWarehouseId')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
              >
                <option value="">-- Pilih Gudang --</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.code} — {wh.name}
                  </option>
                ))}
              </select>
              {errors.targetWarehouseId && (
                <p className="mt-1 text-xs text-red-600">{errors.targetWarehouseId.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tarif Pajak PPN (%)
              </label>
              <input
                type="number"
                step="0.1"
                {...register('taxPercentage', { valueAsNumber: true })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
              />
              {errors.taxPercentage && (
                <p className="mt-1 text-xs text-red-600">{errors.taxPercentage.message}</p>
              )}
            </div>
          </div>

          {/* Tabel Item Dinamis */}
          <div className="rounded-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                Daftar Item Pesanan ({fields.length})
              </span>
              <button
                type="button"
                onClick={() => append({ productId: '', quantity: 1, unitCost: 0 })}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Baris Barang
              </button>
            </div>

            <div className="divide-y divide-slate-100 p-3">
              {fields.map((field, index) => {
                const lineQty = Number(watchedItems[index]?.quantity) || 0;
                const lineCost = Number(watchedItems[index]?.unitCost) || 0;
                const lineTotal = lineQty * lineCost;

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-1 gap-3 py-3 first:pt-1 last:pb-1 sm:grid-cols-12 sm:items-start"
                  >
                    {/* Pilih Produk */}
                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-[11px] font-medium text-slate-500">
                        Produk
                      </label>
                      <select
                        value={watchedItems[index]?.productId ?? ''}
                        onChange={(e) => handleProductSelect(index, e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
                      >
                        <option value="">-- Pilih Produk --</option>
                        {products.map((prod) => (
                          <option key={prod.id} value={prod.id}>
                            {prod.sku} — {prod.name} ({prod.unit})
                          </option>
                        ))}
                      </select>
                      {errors.items?.[index]?.productId && (
                        <p className="mt-1 text-[11px] text-red-600">
                          {errors.items[index]?.productId?.message}
                        </p>
                      )}
                    </div>

                    {/* Kuantitas */}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-slate-500">
                        Qty
                      </label>
                      <input
                        type="number"
                        min={1}
                        {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
                      />
                      {errors.items?.[index]?.quantity && (
                        <p className="mt-1 text-[11px] text-red-600">
                          {errors.items[index]?.quantity?.message}
                        </p>
                      )}
                    </div>

                    {/* Harga Satuan */}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-medium text-slate-500">
                        Harga Beli (IDR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        {...register(`items.${index}.unitCost`, { valueAsNumber: true })}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-blue-500 focus:outline-hidden"
                      />
                    </div>

                    {/* Subtotal Baris & Hapus */}
                    <div className="flex items-center justify-between sm:col-span-3 sm:pt-5">
                      <div className="text-right">
                        <span className="block text-[10px] text-slate-400 sm:hidden">Subtotal</span>
                        <span className="font-mono text-xs font-semibold text-slate-800">
                          {formatRupiah(lineTotal)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                        title="Hapus baris"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ringkasan Kalkulasi Pajak & Opsi Submit */}
          <div className="flex flex-col justify-between gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-end">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 select-none">
              <input
                type="checkbox"
                {...register('submitImmediately')}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Langsung ajukan ke supplier (Status: Submitted)
            </label>

            <div className="w-full space-y-1.5 text-xs sm:w-72">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono font-medium text-slate-900">
                  {formatRupiah(subTotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>PPN ({watchedTaxPct || 0}%):</span>
                <span className="font-mono font-medium text-slate-900">
                  {formatRupiah(taxAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-blue-700">
                <span>Grand Total:</span>
                <span className="font-mono">{formatRupiah(grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Footer Modal */}
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={createPoMutation.isPending}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
            >
              {createPoMutation.isPending ? 'Menyimpan PO...' : 'Simpan Purchase Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
