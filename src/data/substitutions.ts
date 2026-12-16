import { SubstitutionEntry } from '@/types';

export const SUBSTITUTION_DATASET: SubstitutionEntry[] = [
  {
    id: 'sub-spinach',
    ingredient: 'Fresh Spinach',
    normalizedKey: 'spinach',
    category: 'Produce',
    substitutes: [
      {
        name: 'Baby Kale',
        ratio: '1 : 1 by weight',
        notes: 'Slightly heartier texture; sauté 1–2 minutes longer than spinach.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Swiss Chard',
        ratio: '1 : 1 by weight (chop stems finely)',
        notes: 'Mild earthy flavor; cook stems briefly before adding leaves.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Arugula',
        ratio: '1 : 1 in salads or finished warm dishes',
        notes: 'Adds a peppery bite; stir in off heat so it wilts gently.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-milk',
    ingredient: 'Whole Milk',
    normalizedKey: 'milk',
    category: 'Dairy',
    substitutes: [
      {
        name: 'Unsweetened Oat Milk',
        ratio: '1 : 1 by volume',
        notes: 'Creamy body ideal for porridge, baking, and savory sauces.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Nut-Free'],
      },
      {
        name: 'Unsweetened Soy Milk',
        ratio: '1 : 1 by volume',
        notes: 'Closest protein structure for custards, batters, and curries.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Nut-Free'],
      },
      {
        name: 'Evaporated Milk + Water',
        ratio: '1 part evaporated milk + 1 part water',
        notes: 'Pantry-stable backup for cooked soups, mashed dishes, and baking.',
        dietaryFit: ['Vegetarian', 'Gluten-Free'],
      },
    ],
  },
  {
    id: 'sub-butter',
    ingredient: 'Butter',
    normalizedKey: 'butter',
    category: 'Dairy',
    substitutes: [
      {
        name: 'Olive Oil',
        ratio: '3 tbsp oil per 4 tbsp (55 g) butter',
        notes: 'Ideal for sautéing vegetables, roasting, and savory skillet dishes.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Gluten-Free'],
      },
      {
        name: 'Ghee',
        ratio: '1 : 1 by weight or volume',
        notes: 'High smoke point with rich nutty flavor; suitable for frying and roasting.',
        dietaryFit: ['Vegetarian', 'Gluten-Free'],
      },
      {
        name: 'Neutral Coconut Oil',
        ratio: '1 : 1 in baking',
        notes: 'Refined coconut oil avoids coconut aroma while preserving tender crumb.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Gluten-Free'],
      },
    ],
  },
  {
    id: 'sub-eggs',
    ingredient: 'Eggs (for baking & binding)',
    normalizedKey: 'eggs',
    category: 'Protein',
    substitutes: [
      {
        name: 'Ground Flaxseed + Water',
        ratio: '1 tbsp ground flax + 3 tbsp warm water per egg',
        notes: 'Let sit 5 minutes until gelled. Works best in pancakes, muffins, and patties.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Gluten-Free'],
      },
      {
        name: 'Mashed Ripe Banana',
        ratio: '1/4 cup (60 g) mashed banana per egg',
        notes: 'Best for sweet baked goods such as oat pancakes and quick breads.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Gluten-Free'],
      },
      {
        name: 'Plain Yogurt',
        ratio: '1/4 cup (60 g) per egg',
        notes: 'Adds moisture and lift in muffins, cakes, and flatbreads.',
        dietaryFit: ['Vegetarian', 'Gluten-Free'],
      },
    ],
  },
  {
    id: 'sub-yogurt',
    ingredient: 'Plain Yogurt',
    normalizedKey: 'yogurt',
    category: 'Dairy',
    substitutes: [
      {
        name: 'Sour Cream',
        ratio: '1 : 1 by volume',
        notes: 'Great for sauces, marinades, and baked goods.',
        dietaryFit: ['Vegetarian', 'Gluten-Free'],
      },
      {
        name: 'Unsweetened Coconut Yogurt',
        ratio: '1 : 1 by volume',
        notes: 'Maintains tangy creaminess in dressings and breakfast bowls.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Gluten-Free'],
      },
      {
        name: 'Buttermilk',
        ratio: '3/4 cup buttermilk per 1 cup yogurt in batters',
        notes: 'Slightly thinner consistency; reduce other liquids slightly.',
        dietaryFit: ['Vegetarian', 'Gluten-Free'],
      },
    ],
  },
  {
    id: 'sub-lemon',
    ingredient: 'Lemon Juice',
    normalizedKey: 'lemon',
    category: 'Produce',
    substitutes: [
      {
        name: 'Lime Juice',
        ratio: '1 : 1 by volume',
        notes: 'Comparable acidity and brightness for dressings, grains, and greens.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Apple Cider Vinegar',
        ratio: '1/2 tbsp vinegar per 1 tbsp lemon juice',
        notes: 'Sharper acidity—use half and adjust to taste.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'White Wine Vinegar',
        ratio: '1 : 1 in pan sauces and vinaigrettes',
        notes: 'Clean bright acidity without citrus peel aromatics.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-garlic',
    ingredient: 'Fresh Garlic',
    normalizedKey: 'garlic',
    category: 'Produce',
    substitutes: [
      {
        name: 'Garlic Powder',
        ratio: '1/8 tsp garlic powder per 1 fresh clove',
        notes: 'Add during simmering or with spices so it hydrates cleanly without scorching.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Shallots',
        ratio: '1 small minced shallot per 2 cloves garlic',
        notes: 'Milder allium sweetness suitable for sautés and dressings.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-cilantro',
    ingredient: 'Fresh Cilantro',
    normalizedKey: 'cilantro',
    category: 'Produce',
    substitutes: [
      {
        name: 'Flat-Leaf Parsley + Lemon Zest',
        ratio: '1 : 1 parsley + a pinch of citrus zest',
        notes: 'Freshens bowls, grain salads, and curries without soapy notes.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Fresh Mint + Scallion Greens',
        ratio: '1/2 mint + 1/2 thinly sliced scallion',
        notes: 'Bright herbal lift for yogurt dips and rice bowls.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-tomatoes',
    ingredient: 'Fresh Tomatoes',
    normalizedKey: 'tomatoes',
    category: 'Produce',
    substitutes: [
      {
        name: 'Canned Diced Tomatoes (drained)',
        ratio: '1 cup canned per 2 medium fresh tomatoes',
        notes: 'Ideal for cooked skillets, shakshuka, soups, and pasta sauces.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Roasted Red Bell Peppers',
        ratio: '1 : 1 chopped in salads or sauces',
        notes: 'Provides sweetness and juicy color; add a splash of vinegar for acidity.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-rice',
    ingredient: 'White or Brown Rice',
    normalizedKey: 'rice',
    category: 'Grains',
    substitutes: [
      {
        name: 'Quinoa',
        ratio: '1 : 1 cooked volume',
        notes: 'Higher protein and faster cooking time (~15 minutes).',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Couscous',
        ratio: '1 : 1 cooked volume',
        notes: 'Steams in 5 minutes; contains wheat gluten.',
        dietaryFit: ['Vegan', 'Dairy-Free'],
      },
      {
        name: 'Riced Cauliflower',
        ratio: '1 : 1 in stir-fries and bowls',
        notes: 'Quick 5-minute sauté; ideal for using up cauliflower florets.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-chickpeas',
    ingredient: 'Cooked Chickpeas',
    normalizedKey: 'chickpeas',
    category: 'Pantry',
    substitutes: [
      {
        name: 'Cannellini or Great Northern Beans',
        ratio: '1 : 1 by weight',
        notes: 'Creamier texture in stews, pasta, and warm skillets.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
      {
        name: 'Cooked Brown or Green Lentils',
        ratio: '1 : 1 by weight',
        notes: 'Holds shape well in salads, curries, and grain bowls.',
        dietaryFit: ['Vegan', 'Gluten-Free', 'Dairy-Free'],
      },
    ],
  },
  {
    id: 'sub-cheese',
    ingredient: 'Shredded Cheddar / Hard Cheese',
    normalizedKey: 'cheese',
    category: 'Dairy',
    substitutes: [
      {
        name: 'Feta Cheese (crumbled)',
        ratio: '3/4 cup feta per 1 cup shredded cheddar',
        notes: 'Salty, tangy finish for omelettes, roasted vegetables, and grain bowls.',
        dietaryFit: ['Vegetarian', 'Gluten-Free'],
      },
      {
        name: 'Nutritional Yeast',
        ratio: '2–3 tbsp per 1/2 cup cheese (for savory finishing)',
        notes: 'Adds savory umami to pasta, soups, and roasted greens without melting.',
        dietaryFit: ['Vegan', 'Dairy-Free', 'Gluten-Free'],
      },
    ],
  },
];