# Environmental Calculation Methodology

EcoPlate presents estimated food waste mass and greenhouse gas (CO2e) impact using transparent, documented assumptions. These figures are directional household estimates rather than certified lifecycle audits for specific brands or farms.

## 1. Mass Normalization (`src/utils/units.ts`)

Because household ingredients are tracked in mixed units, EcoPlate normalizes quantities to kilograms (`kg`) as follows:

| Unit | Mass Conversion | Basis |
| --- | --- | --- |
| `kg` | `1.0 kg` | Exact |
| `g` | `0.001 kg` | Exact |
| `L` | `1.0 kg` | Water-density approximation (`1 L ≈ 1 kg`) |
| `ml` | `0.001 kg` | Water-density approximation |
| `cup` | `0.24 kg` | Standard 240 ml cup approximation |
| `tbsp` | `0.015 kg` | Standard 15 ml tablespoon approximation |
| `pcs` | `0.15 kg` | Conservative average household item weight |
| `bunch` | `0.20 kg` | Conservative herb/leafy bunch average |
| `pack` | `0.35 kg` | Conservative packaged item average |

## 2. Category CO2e Emission Factors (`src/data/sustainabilityFactors.ts`)

Normalized mass (`kg`) is multiplied by a category-average cradle-to-retail factor (`kg CO2e / kg food`):

| Category | Factor (`kg CO2e / kg`) | Scope Note |
| --- | --- | --- |
| `Produce` | `0.9` | Broad fruit & vegetable average |
| `Protein` | `6.5` | Mixed household protein baseline |
| `Dairy` | `3.2` | Milk, yogurt, cheese blend |
| `Pantry` | `1.4` | Shelf-stable legumes, oils, canned goods |
| `Grains` | `1.2` | Oats, rice, pasta, bread |
| `Beverages` | `1.1` | General beverage baseline |
| `Other` | `1.8` | General fallback baseline |

## 3. Sample vs. User Records

Sample baseline entries loaded via **Load Sample Kitchen** carry `source: 'sample'` and are explicitly counted and badged separately from user-recorded entries (`source: 'user'`) on the Sustainability Dashboard.