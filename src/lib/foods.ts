// Fixed food chart. Rough estimates per unit. Used by the "Changed" meal sheet to calculate kcal and protein.
export interface Food {
  id: string;
  name: string;      // shown after the quantity, e.g. "2 roti", "150 g chicken"
  unit: "count" | "100g";
  kcal: number;      // per unit
  protein: number;   // per unit
  step: number;      // quantity step
  group: "Staples" | "Protein" | "Dairy and eggs" | "Fruit and extras" | "Dishes";
  // Added once per dish when quantity > 0, independent of quantity (e.g. the gravy and potato of an egg curry).
  base?: { kcal: number; protein: number; note: string };
  // First tap jumps to this quantity instead of one step (e.g. 2.5 = 250 g).
  defaultQty?: number;
  // For "100g" dishes: what the weight refers to, e.g. "chicken with bone".
  qtyLabel?: string;
}

export const FOODS: Food[] = [
  { id: "roti", name: "roti", unit: "count", kcal: 100, protein: 3, step: 1, group: "Staples" },
  { id: "rice", name: "cup rice", unit: "count", kcal: 200, protein: 4, step: 0.5, group: "Staples" },
  { id: "dal", name: "bowl dal", unit: "count", kcal: 150, protein: 9, step: 0.5, group: "Staples" },
  { id: "bread", name: "slice brown bread", unit: "count", kcal: 80, protein: 3, step: 1, group: "Staples" },
  { id: "sabzi", name: "bowl sabzi", unit: "count", kcal: 120, protein: 3, step: 0.5, group: "Staples" },
  { id: "salad", name: "bowl salad", unit: "count", kcal: 40, protein: 1, step: 1, group: "Staples" },
  { id: "oats", name: "bowl oats", unit: "count", kcal: 300, protein: 10, step: 0.5, group: "Staples" },
  { id: "poha", name: "bowl poha or upma", unit: "count", kcal: 250, protein: 5, step: 0.5, group: "Staples" },
  { id: "sweetpotato", name: "sweet potato", unit: "count", kcal: 110, protein: 2, step: 1, group: "Staples" },

  { id: "chicken", name: "chicken", unit: "100g", kcal: 165, protein: 31, step: 0.5, group: "Protein" },
  { id: "fish", name: "fish", unit: "100g", kcal: 130, protein: 22, step: 0.5, group: "Protein" },
  { id: "mutton", name: "mutton", unit: "100g", kcal: 250, protein: 25, step: 0.5, group: "Protein" },
  { id: "paneer", name: "paneer", unit: "100g", kcal: 290, protein: 18, step: 0.5, group: "Protein" },
  { id: "whey", name: "scoop whey", unit: "count", kcal: 120, protein: 24, step: 1, group: "Protein" },

  { id: "egg", name: "whole egg", unit: "count", kcal: 75, protein: 6, step: 1, group: "Dairy and eggs" },
  { id: "eggwhite", name: "egg white", unit: "count", kcal: 17, protein: 4, step: 1, group: "Dairy and eggs" },
  { id: "milk", name: "glass milk", unit: "count", kcal: 150, protein: 8, step: 1, group: "Dairy and eggs" },
  { id: "dahi", name: "bowl dahi", unit: "count", kcal: 100, protein: 5, step: 1, group: "Dairy and eggs" },

  { id: "banana", name: "banana", unit: "count", kcal: 105, protein: 1, step: 1, group: "Fruit and extras" },
  { id: "seeds", name: "spoon seeds", unit: "count", kcal: 60, protein: 2, step: 1, group: "Fruit and extras" },
  { id: "pb", name: "spoon peanut butter", unit: "count", kcal: 95, protein: 4, step: 1, group: "Fruit and extras" },
  { id: "sweet", name: "sweet", unit: "count", kcal: 150, protein: 2, step: 1, group: "Fruit and extras" },
  { id: "coffee", name: "black coffee", unit: "count", kcal: 5, protein: 0, step: 1, group: "Fruit and extras" },

  // Eggs scale; the gravy and potato are a fixed serving: ~¾ medium potato (100 kcal, 2 g) + onion-tomato gravy with ~1 tbsp oil (120 kcal, 2 g).
  { id: "eggcurry", name: "egg in egg curry", unit: "count", kcal: 75, protein: 6, step: 1, group: "Dishes", base: { kcal: 220, protein: 4, note: "gravy + ¾ potato" } },
  // Curries: the weight is the raw meat as bought (with bone), so the per-100 g value already discounts bone.
  // The gravy (onion, tomato, spices, oil) is a fixed serving added once.
  // Chicken, skinless bone-in curry cut: ~85-110 kcal and 14-17 g protein per 100 g raw as weighed. Gravy: onion-tomato pot with ~2 tbsp oil.
  { id: "chickencurry", name: "chicken curry", unit: "100g", kcal: 95, protein: 15, step: 0.5, defaultQty: 2.5, qtyLabel: "chicken with bone", group: "Dishes", base: { kcal: 250, protein: 4, note: "gravy" } },
  // Mutton (goat), bone-in: ~70% edible; goat is a little fattier than chicken breast and the gravy is cooked longer with more oil.
  { id: "muttoncurry", name: "mutton curry", unit: "100g", kcal: 100, protein: 14, step: 0.5, defaultQty: 2, qtyLabel: "mutton with bone", group: "Dishes", base: { kcal: 280, protein: 4, note: "gravy" } },
  // Fish (rohu or similar steaks): ~75% edible after bones; raw rohu ~100 kcal, 19 g protein per 100 g. Gravy includes the oil for frying the pieces first.
  { id: "fishcurry", name: "fish curry", unit: "100g", kcal: 80, protein: 15, step: 0.5, defaultQty: 2, qtyLabel: "fish with bone", group: "Dishes", base: { kcal: 200, protein: 3, note: "gravy, frying oil" } },
  { id: "biryani", name: "plate chicken biryani", unit: "count", kcal: 650, protein: 28, step: 0.5, group: "Dishes" },
  { id: "noodles", name: "plate chicken noodles", unit: "count", kcal: 550, protein: 20, step: 0.5, group: "Dishes" },
  { id: "canteen", name: "canteen thali (dal, 2 roti, rice, sabzi)", unit: "count", kcal: 650, protein: 20, step: 1, group: "Dishes" },
];

export const FOOD_GROUPS: Food["group"][] = ["Staples", "Protein", "Dairy and eggs", "Fruit and extras", "Dishes"];

export type Picks = Record<string, number>;

export function describePicks(picks: Picks): string {
  const parts: string[] = [];
  for (const f of FOODS) {
    const q = picks[f.id];
    if (!q) continue;
    const grams = `${Math.round(q * 100)} g`;
    parts.push(f.qtyLabel ? `${f.name} (${grams} ${f.qtyLabel})` : f.unit === "100g" ? `${grams} ${f.name}` : `${fmtQty(q)} ${pluralName(f.name, q)}`);
  }
  return parts.join(", ");
}
export function totalsFromPicks(picks: Picks): { kcal: number; protein: number } {
  let kcal = 0, protein = 0;
  for (const f of FOODS) {
    const q = picks[f.id];
    if (!q) continue;
    kcal += f.kcal * q + (f.base?.kcal ?? 0);
    protein += f.protein * q + (f.base?.protein ?? 0);
  }
  return { kcal: Math.round(kcal), protein: Math.round(protein) };
}
const fmtQty = (q: number) => (Number.isInteger(q) ? String(q) : q === 0.5 ? "½" : q === 1.5 ? "1½" : String(q));
function pluralName(name: string, q: number): string {
  if (q <= 1 || !pluralizable(name)) return name;
  if (name.startsWith("egg in ")) return "eggs in " + name.slice(7);
  return name + "s";
}
const pluralizable = (name: string) => /^(whole egg|egg white|banana|sweet|roti|sweet potato|egg in egg curry)$/.test(name);

/** Quantity after tapping "+" from zero: the dish's usual portion if it has one, else one step. */
export function firstQty(f: Food): number {
  return f.defaultQty ?? f.step;
}
