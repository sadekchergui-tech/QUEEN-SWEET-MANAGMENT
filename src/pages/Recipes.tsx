import { useEffect, useState } from 'react';
import { Plus, Trash2, Calculator } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { updateRow, deleteRow, insertRow, insertRows, query } from '@/lib/db';
import { money, num } from '@/lib/format';
import { PageHeader, Empty } from '@/components/ui';
import { Modal } from '@/components/Modal';
import type { Recipe, RecipeItem } from '@/lib/types';

interface RecipeFull extends Recipe {
  items: RecipeItem[];
}

export function Recipes() {
  const { t, toast } = useApp();
  const { products, materials, refresh } = useData();
  const [recipes, setRecipes] = useState<Record<number, RecipeFull>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [yieldQty, setYieldQty] = useState('');
  const [items, setItems] = useState<{ material_id: number; qty: string }[]>([]);

  const load = async () => {
    const rs = await query<Recipe>('recipes');
    const ris = await query<RecipeItem>('recipe_items');
    const map: Record<number, RecipeFull> = {};
    for (const r of rs) map[r.product_id] = { ...r, items: ris.filter((i) => i.recipe_id === r.id) };
    setRecipes(map);
  };

  useEffect(() => { load(); }, []);

  const product = products.find((p) => p.id === selected);

  const openRecipe = (productId: number) => {
    const existing = recipes[productId];
    setSelected(productId);
    setYieldQty(existing ? String(existing.yield_qty) : '');
    setItems(existing && existing.items.length > 0
      ? existing.items.map((i) => ({ material_id: i.material_id, qty: String(i.qty) }))
      : [{ material_id: materials[0]?.id ?? 0, qty: '' }]);
  };

  const materialCost = (materialId: number, qty: number) => {
    const m = materials.find((m2) => m2.id === materialId);
    if (!m) return 0;
    return (m.avg_cost || m.purchase_price) * qty;
  };

  const totalCost = items.reduce((s, i) => s + materialCost(Number(i.material_id), Number(i.qty) || 0), 0);
  const yq = Number(yieldQty) || 0;
  const unitCost = yq > 0 ? totalCost / yq : 0;

  const save = async () => {
    if (!selected || !product) return;
    const y = Number(yieldQty) || 0;
    if (y <= 0) { toast(t('yieldQty')); return; }
    let recipeId: number;
    if (recipes[selected]) {
      recipeId = recipes[selected].id;
      await updateRow('recipes', recipeId, { yield_qty: y });
      await Promise.all(recipes[selected].items.map((i) => deleteRow('recipe_items', i.id)));
    } else {
      recipeId = await insertRow('recipes', { product_id: selected, yield_qty: y });
    }
    await insertRows('recipe_items', items
      .filter((i) => Number(i.material_id) > 0 && Number(i.qty) > 0)
      .map((i) => ({ recipe_id: recipeId, material_id: Number(i.material_id), qty: Number(i.qty) })));
    await updateRow('products', selected, { cost: unitCost });
    await load();
    await refresh('products');
    toast(t('save') + ' ✓');
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title={t('recipes')} />

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="space-y-2">
          {products.length === 0 && <Empty />}
          {products.map((p) => (
            <button
              key={p.id}
              onClick={() => openRecipe(p.id)}
              className={`w-full card p-3.5 flex items-center justify-between text-start transition-all hover:shadow-md ${
                selected === p.id ? 'ring-2 ring-brand-600' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {p.image ? (
                  <img src={p.image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                ) : (
                  <span className="text-xl">🍪</span>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-sm text-stone-800 truncate">{p.name_ar}</div>
                  <div className="text-xs text-stone-400 font-semibold">
                    {recipes[p.id] ? `${t('unitCost')}: ${money(recipeCostOf(recipes[p.id], materials) / (recipes[p.id].yield_qty || 1))}` : t('noRecipe')}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2">
          {!product ? (
            <div className="card p-10 text-center text-stone-400 text-sm font-semibold h-full flex items-center justify-center">
              {t('recipeFor')}
            </div>
          ) : (
            <div className="card p-5">
              <h2 className="font-extrabold text-stone-800 mb-4">🍪 {product.name_ar} — {t('recipe')}</h2>

              <div className="grid sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="label">{t('yieldQty')}</label>
                  <input className="input" type="number" min="0" step="1" value={yieldQty} onChange={(e) => setYieldQty(e.target.value)} />
                </div>
              </div>

              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-stone-600">{t('ingredients')}</h3>
                <button
                  className="btn-secondary !py-1.5 !px-3 text-xs"
                  onClick={() => setItems([...items, { material_id: materials[0]?.id ?? 0, qty: '' }])}
                  disabled={materials.length === 0}
                >
                  <Plus size={14} />{t('addIngredient')}
                </button>
              </div>

              {materials.length === 0 ? (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 font-semibold">
                  {t('materials')} — {t('noData')}
                </p>
              ) : (
                <div className="space-y-2 mb-4">
                  {items.map((item, idx) => {
                    const m = materials.find((m2) => m2.id === Number(item.material_id));
                    return (
                      <div key={idx} className="flex gap-2 items-center">
                        <select
                          className="input flex-1"
                          value={item.material_id}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, material_id: Number(e.target.value) };
                            setItems(next);
                          }}
                        >
                          {materials.map((m2) => <option key={m2.id} value={m2.id}>{m2.name_ar}</option>)}
                        </select>
                        <input
                          className="input w-24"
                          type="number" min="0" step="0.001" placeholder={t('qty')}
                          value={item.qty}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, qty: e.target.value };
                            setItems(next);
                          }}
                        />
                        <span className="text-xs font-bold text-stone-500 w-12">{m ? t(m.unit) : ''}</span>
                        <span className="text-xs font-bold text-stone-600 w-24 text-end">{money(materialCost(Number(item.material_id), Number(item.qty) || 0))}</span>
                        <button
                          onClick={() => setItems(items.filter((_, i) => i !== idx))}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 bg-stone-50 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2">
                  <Calculator size={16} className="text-brand-700" />
                  <div>
                    <div className="text-[11px] font-semibold text-stone-500">{t('recipeCost')}</div>
                    <div className="font-extrabold text-stone-800 text-sm">{money(totalCost)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calculator size={16} className="text-emerald-700" />
                  <div>
                    <div className="text-[11px] font-semibold text-stone-500">{t('unitCost')}</div>
                    <div className="font-extrabold text-emerald-700 text-sm">{money(unitCost)}</div>
                  </div>
                </div>
              </div>

              <button className="btn-primary w-full" onClick={save} disabled={materials.length === 0}>{t('save')}</button>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-stone-400 font-semibold mt-4 text-center">
        {t('recipe')} — {t('production')} ✓
      </p>
    </div>
  );
}

function recipeCostOf(r: RecipeFull, mats: { id: number; avg_cost: number; purchase_price: number }[]): number {
  return r.items.reduce((s, i) => {
    const m = mats.find((m2) => m2.id === i.material_id);
    return s + (m ? (m.avg_cost || m.purchase_price) * i.qty : 0);
  }, 0);
}
