/** Four vodka and rum classics, with IBA-style measures. */

export const COCKTAILS = [
  {
    id: "mojito",
    name: "Mojito",
    spirit: "White rum",
    glass: "Highball glass",
    garnish: "Mint sprig and lime slice",
    ingredients: [
      { item: "White rum", oz: "1½ oz", ml: "45 ml" },
      { item: "Fresh lime juice", oz: "¾ oz", ml: "20 ml" },
      { item: "Mint leaves", oz: "6 leaves", ml: "6 leaves" },
      { item: "White cane sugar", oz: "2 tsp", ml: "2 tsp" },
      { item: "Soda water", oz: "to top", ml: "to top" },
    ],
    steps: [
      "Gently muddle the mint with the sugar and lime juice in the glass.",
      "Fill the glass with cracked ice and pour in the rum.",
      "Top with soda water and stir lightly from the bottom.",
      "Garnish with a mint sprig and a lime slice.",
    ],
  },
  {
    id: "martini",
    name: "Vodka Martini",
    spirit: "Vodka",
    glass: "Martini glass",
    garnish: "Green olive or lemon twist",
    ingredients: [
      { item: "Vodka", oz: "2 oz", ml: "60 ml" },
      { item: "Dry vermouth", oz: "⅓ oz", ml: "10 ml" },
    ],
    steps: [
      "Fill a mixing glass with ice.",
      "Add the vodka and dry vermouth and stir until well chilled.",
      "Strain into a chilled martini glass.",
      "Garnish with a green olive or a lemon twist.",
    ],
  },
  {
    id: "cosmo",
    name: "Cosmopolitan",
    spirit: "Vodka",
    glass: "Cocktail glass",
    garnish: "Flamed orange zest",
    ingredients: [
      { item: "Vodka", oz: "1⅓ oz", ml: "40 ml" },
      { item: "Cointreau", oz: "½ oz", ml: "15 ml" },
      { item: "Fresh lime juice", oz: "½ oz", ml: "15 ml" },
      { item: "Cranberry juice", oz: "1 oz", ml: "30 ml" },
    ],
    steps: [
      "Add all ingredients to a shaker with ice.",
      "Shake hard until the shaker is frosted.",
      "Strain into a chilled cocktail glass.",
      "Garnish with a flamed orange zest.",
    ],
  },
  {
    id: "daiquiri",
    name: "Daiquiri",
    spirit: "White rum",
    glass: "Cocktail glass",
    garnish: "Lime wheel",
    ingredients: [
      { item: "White rum", oz: "2 oz", ml: "60 ml" },
      { item: "Fresh lime juice", oz: "¾ oz", ml: "20 ml" },
      { item: "Superfine sugar", oz: "2 tsp", ml: "2 tsp" },
    ],
    steps: [
      "Add the rum, lime juice, and sugar to a shaker with ice.",
      "Shake until well chilled.",
      "Strain into a chilled cocktail glass.",
      "Garnish with a lime wheel.",
    ],
  },
];

function glassArt(kind) {
  if (kind === "mojito") {
    return `<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">
      <ellipse cx="90" cy="198" rx="46" ry="8" fill="rgba(0,0,0,0.28)"/>
      <path d="M52 42 h76 l-8 146 h-60 z" fill="rgba(255,255,255,0.08)" stroke="#e8f6d8" stroke-width="3"/>
      <path d="M58 78 h64 l-6 104 h-52 z" fill="#d7f0b0" opacity="0.85"/>
      <path d="M62 70 h56" stroke="#f4ffe8" stroke-width="3"/>
      <circle cx="78" cy="108" r="7" fill="#f7fff2" opacity="0.7"/>
      <circle cx="104" cy="128" r="5" fill="#f7fff2" opacity="0.55"/>
      <path d="M108 36 c10 -18 28 -16 30 -2 c-12 2 -20 10 -22 22" fill="#3f9a45"/>
      <path d="M96 48 c-8 -16 -24 -14 -26 -2 c10 2 18 10 20 20" fill="#2f7d38"/>
      <circle cx="128" cy="58" r="12" fill="#d6ef7a" stroke="#8fbf3a" stroke-width="2"/>
    </svg>`;
  }
  if (kind === "martini") {
    return `<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">
      <ellipse cx="90" cy="200" rx="40" ry="7" fill="rgba(0,0,0,0.28)"/>
      <path d="M38 48 L90 118 L142 48 Z" fill="rgba(230,240,255,0.16)" stroke="#f4efe6" stroke-width="3"/>
      <path d="M52 58 L90 108 L128 58 Z" fill="#e7eef8" opacity="0.9"/>
      <path d="M90 118 v62" stroke="#f4efe6" stroke-width="3"/>
      <path d="M62 184 h56" stroke="#f4efe6" stroke-width="3"/>
      <circle cx="104" cy="78" r="8" fill="#6f8f3a"/>
      <path d="M104 70 v-16" stroke="#d7c48a" stroke-width="2"/>
    </svg>`;
  }
  if (kind === "cosmo") {
    return `<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">
      <ellipse cx="90" cy="200" rx="40" ry="7" fill="rgba(0,0,0,0.28)"/>
      <path d="M40 52 L90 116 L140 52 Z" fill="rgba(255,180,200,0.16)" stroke="#ffd0dc" stroke-width="3"/>
      <path d="M54 62 L90 106 L126 62 Z" fill="#e24b78" opacity="0.92"/>
      <path d="M90 116 v64" stroke="#ffd0dc" stroke-width="3"/>
      <path d="M62 184 h56" stroke="#ffd0dc" stroke-width="3"/>
      <path d="M118 46 c16 2 22 16 12 26" fill="none" stroke="#f0a03a" stroke-width="4"/>
    </svg>`;
  }
  return `<svg class="drink-art" viewBox="0 0 180 220" aria-hidden="true">
    <ellipse cx="90" cy="200" rx="40" ry="7" fill="rgba(0,0,0,0.28)"/>
    <path d="M42 54 L90 116 L138 54 Z" fill="rgba(255,244,210,0.14)" stroke="#f3e2b0" stroke-width="3"/>
    <path d="M56 64 L90 106 L124 64 Z" fill="#f0e2b0" opacity="0.95"/>
    <path d="M90 116 v64" stroke="#f3e2b0" stroke-width="3"/>
    <path d="M62 184 h56" stroke="#f3e2b0" stroke-width="3"/>
    <circle cx="124" cy="58" r="13" fill="#e7f08a" stroke="#b7c84a" stroke-width="2"/>
    <path d="M124 46 v24 M112 58 h24" stroke="#f7ffe0" stroke-width="1.5"/>
  </svg>`;
}

export function renderCocktailCard(cocktail) {
  const ingredients = cocktail.ingredients
    .map((row) => {
      const measure = row.oz === row.ml ? row.oz : `${row.oz} · ${row.ml}`;
      return `<li><span>${row.item}</span><strong>${measure}</strong></li>`;
    })
    .join("");
  const steps = cocktail.steps.map((step) => `<li>${step}</li>`).join("");
  return `${glassArt(cocktail.id)}
    <div class="cocktail-copy">
      <p class="cocktail-spirit">${cocktail.spirit}</p>
      <h2 id="cocktail-title">${cocktail.name}</h2>
      <p class="cocktail-glass">${cocktail.glass}</p>
      <ul class="cocktail-ingredients">${ingredients}</ul>
      <ol class="cocktail-steps">${steps}</ol>
      <p class="cocktail-garnish">Garnish: ${cocktail.garnish}</p>
    </div>`;
}
