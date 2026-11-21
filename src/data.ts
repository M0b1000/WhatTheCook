export type Recipe = {
  id: string;
  name: string;
  category: 'Pasta' | 'Rice' | 'Soups' | 'Sides';
  cuisine: string;
  minutes: number;
  servings: number;
  estimatedPence: number;
  premiumDemoOnly?: boolean;
  description: string;
  tagline: string;
  ingredients: string[];
  method: string[];
  nutrition: { kcal: number; protein: number; carbs: number; fat: number };
  photo: 'pasta' | 'udon' | 'rice' | 'cucumber' | 'tofu' | 'chewy';
  sideId?: string;
};

// Recipe details, photographs, and nutrition are illustrative demonstration data.
// Nutrition values are per serving and have not been independently calculated.
export const recipes: Recipe[] = [
  {
    id: 'tomato-pasta',
    name: 'Tomato & garlic pasta',
    category: 'Pasta',
    cuisine: 'Italian-inspired',
    minutes: 20,
    servings: 2,
    estimatedPence: 235,
    description: 'A simple tomato sauce, plenty of garlic, and a bowl of comfort.',
    tagline: 'Big comfort. Very little fuss.',
    ingredients: [
      '200 g pasta',
      '400 g chopped tomatoes',
      '2 garlic cloves, sliced',
      '1 tbsp olive oil',
      'A handful of basil',
      'Salt and pepper',
    ],
    method: [
      'Cook the pasta in salted boiling water following the packet instructions. Save a little pasta water, then drain.',
      'Gently cook the garlic in the olive oil. Add the tomatoes and simmer for 10 minutes.',
      'Toss in the pasta and a splash of pasta water. Finish with basil, salt and pepper.',
    ],
    nutrition: { kcal: 470, protein: 14, carbs: 82, fat: 9 },
    photo: 'pasta',
    sideId: 'crunchy-cucumber',
  },
  {
    id: 'mushroom-udon',
    name: 'Miso mushroom udon',
    category: 'Soups',
    cuisine: 'Japanese-inspired',
    minutes: 25,
    servings: 2,
    estimatedPence: 560,
    description: 'Thick noodles, golden mushrooms and tofu in a deeply savoury miso broth.',
    tagline: 'Chewy noodles. Savoury broth.',
    ingredients: [
      '400 g ready-to-cook udon noodles',
      '200 g mushrooms, sliced',
      '150 g firm tofu, cubed',
      '700 ml vegetable stock',
      '2 tbsp miso paste',
      '1 tbsp neutral oil',
      '2 spring onions, sliced',
    ],
    method: [
      'Heat the oil in a pan. Brown the mushrooms and tofu for 6–8 minutes, turning occasionally.',
      'Add the vegetable stock and bring to a gentle simmer. Add the udon and cook following the packet instructions.',
      'Turn off the heat. Loosen the miso with a little hot broth, stir it into the pan, and finish with spring onions.',
    ],
    nutrition: { kcal: 430, protein: 22, carbs: 60, fat: 12 },
    photo: 'udon',
    sideId: 'sesame-cucumber',
  },
  {
    id: 'mushroom-rice',
    name: 'Garlic mushroom rice',
    category: 'Rice',
    cuisine: 'Comfort food',
    minutes: 25,
    servings: 2,
    estimatedPence: 295,
    description: 'Golden mushrooms and buttery garlic folded through fluffy rice.',
    tagline: 'Warm, savoury, and easy to love.',
    ingredients: [
      '150 g long-grain rice',
      '250 g mushrooms, sliced',
      '2 garlic cloves, finely chopped',
      '20 g butter',
      '1 tbsp olive oil',
      '2 spring onions, sliced',
      'Salt and pepper',
    ],
    method: [
      'Rinse the rice and cook following the packet instructions. Let it stand with the lid on while you finish the mushrooms.',
      'Heat the olive oil in a wide pan. Fry the mushrooms for 7–8 minutes until golden, then add the butter and garlic for 1 minute.',
      'Fold the warm rice into the mushrooms. Season with salt and pepper, then scatter over the spring onions.',
    ],
    nutrition: { kcal: 405, protein: 9, carbs: 62, fat: 14 },
    photo: 'rice',
    sideId: 'crunchy-cucumber',
  },
  {
    id: 'crunchy-cucumber',
    name: 'Crunchy cucumber salad',
    category: 'Sides',
    cuisine: 'Fresh & simple',
    minutes: 10,
    servings: 2,
    estimatedPence: 105,
    description: 'Cool cucumber with a bright, tangy dressing and plenty of crunch.',
    tagline: 'A little fresh on the side.',
    ingredients: [
      '1 large cucumber, thinly sliced',
      '1 tbsp rice vinegar',
      '1 tsp olive oil',
      '1 tsp sugar',
      '1 spring onion, sliced',
      'A pinch of salt',
    ],
    method: [
      'Put the sliced cucumber in a bowl with a pinch of salt. Leave for 5 minutes, then drain any released liquid.',
      'Mix the vinegar, olive oil and sugar until the sugar dissolves.',
      'Toss the cucumber with the dressing and spring onion. Serve straight away for the best crunch.',
    ],
    nutrition: { kcal: 55, protein: 1, carbs: 7, fat: 3 },
    photo: 'cucumber',
  },
  {
    id: 'crispy-tofu',
    name: 'Crispy tofu rice bowl',
    category: 'Rice',
    cuisine: 'Asian-inspired',
    minutes: 25,
    servings: 2,
    estimatedPence: 485,
    description: 'Crisp tofu with a glossy soy glaze, served over warm rice.',
    tagline: 'Crisp edges. Soft middle.',
    ingredients: [
      '300 g firm tofu, drained and cubed',
      '150 g rice',
      '1 tbsp cornflour',
      '1 tbsp neutral oil',
      '2 tbsp soy sauce',
      '1 tbsp maple syrup',
      '1 tsp rice vinegar',
      '2 spring onions, sliced',
    ],
    method: [
      'Cook the rice following the packet instructions. Pat the tofu dry and toss it with the cornflour.',
      'Heat the oil in a non-stick pan. Fry the tofu for 10–12 minutes, turning until the edges are crisp.',
      'Mix the soy sauce, maple syrup and vinegar. Add to the tofu and toss for 1 minute. Serve over rice with spring onions.',
    ],
    nutrition: { kcal: 520, protein: 25, carbs: 72, fat: 15 },
    photo: 'tofu',
    sideId: 'sesame-cucumber',
  },
  {
    id: 'lemon-rice',
    name: 'Lemon & mushroom rice',
    category: 'Rice',
    cuisine: 'Mediterranean-inspired',
    minutes: 20,
    servings: 2,
    estimatedPence: 315,
    description: 'Fluffy rice, golden mushrooms and a generous squeeze of lemon. Bright without trying too hard.',
    tagline: 'A sunny little change of pace.',
    ingredients: [
      '150 g long-grain rice',
      '250 g mushrooms, sliced',
      '1 lemon, zest and juice',
      '1 tbsp olive oil',
      'A handful of parsley, chopped',
      'Salt and pepper',
    ],
    method: [
      'Cook the rice following the packet instructions. Drain if needed, then let it stand for 2 minutes and fluff with a fork.',
      'Meanwhile, heat the olive oil in a wide pan. Fry the mushrooms for 7–8 minutes until golden.',
      'Fold the rice into the mushrooms with the lemon zest, lemon juice and parsley. Season to taste and serve warm.',
    ],
    nutrition: { kcal: 360, protein: 9, carbs: 63, fat: 8 },
    photo: 'rice',
    sideId: 'crunchy-cucumber',
  },
  {
    id: 'buttery-noodles',
    name: 'Garlic butter noodles',
    category: 'Pasta',
    cuisine: 'Comfort food',
    minutes: 15,
    servings: 2,
    estimatedPence: 190,
    description: 'Bouncy noodles coated in garlic butter with a savoury splash of soy.',
    tagline: 'Low effort. High comfort.',
    ingredients: [
      '400 g ready-to-cook udon noodles',
      '25 g butter',
      '2 garlic cloves, finely chopped',
      '1 tbsp soy sauce',
      '2 spring onions, sliced',
      'Black pepper',
    ],
    method: [
      'Cook the noodles following the packet instructions. Save a splash of the cooking water, then drain.',
      'Melt the butter over a gentle heat. Add the garlic and cook for 1 minute without letting it brown.',
      'Add the noodles, soy sauce and a splash of the reserved water. Toss until glossy and finish with spring onions and pepper.',
    ],
    nutrition: { kcal: 380, protein: 10, carbs: 59, fat: 12 },
    photo: 'chewy',
    sideId: 'sesame-cucumber',
  },
  {
    id: 'sesame-cucumber',
    name: 'Sesame cucumber salad',
    category: 'Sides',
    cuisine: 'Asian-inspired',
    minutes: 10,
    servings: 2,
    estimatedPence: 125,
    description: 'Fresh cucumber with toasted sesame and a gently tangy dressing.',
    tagline: 'Cool, crisp, and a bit nutty.',
    ingredients: [
      '1 large cucumber',
      '1 tsp sesame oil',
      '1 tbsp rice vinegar',
      '1 tsp soy sauce',
      '1 tsp toasted sesame seeds',
      '1 spring onion, sliced',
    ],
    method: [
      'Thinly slice the cucumber into rounds and place in a serving bowl.',
      'Whisk together the sesame oil, rice vinegar and soy sauce.',
      'Gently toss the cucumber slices with the dressing. Sprinkle with sesame seeds and spring onion, then serve.',
    ],
    nutrition: { kcal: 60, protein: 2, carbs: 5, fat: 4 },
    photo: 'cucumber',
  },
  {
    id: 'chilli-tomato-pasta',
    name: 'Chilli & tomato pasta',
    category: 'Pasta',
    cuisine: 'Italian-inspired',
    minutes: 20,
    servings: 2,
    estimatedPence: 215,
    premiumDemoOnly: true,
    description: 'Swap the fresh basil for chilli flakes to give the tomato and garlic sauce a gentle kick.',
    tagline: 'Same twirl. A little more heat.',
    ingredients: ['200 g pasta', '400 g chopped tomatoes', '2 garlic cloves, sliced', '½ tsp chilli flakes', '1 tbsp olive oil', 'Salt and pepper'],
    method: [
      'Cook the pasta following the packet instructions. Reserve a little cooking water before draining.',
      'Warm the garlic and chilli flakes in olive oil. Add the tomatoes and simmer for 10 minutes.',
      'Toss the pasta through the sauce, loosen with the reserved water, and season to taste.',
    ],
    nutrition: { kcal: 470, protein: 14, carbs: 82, fat: 9 },
    photo: 'pasta',
    sideId: 'crunchy-cucumber',
  },
  {
    id: 'sesame-tofu-bites',
    name: 'Sesame tofu bites',
    category: 'Sides',
    cuisine: 'Asian-inspired',
    minutes: 15,
    servings: 2,
    estimatedPence: 175,
    premiumDemoOnly: true,
    description: 'Little golden cubes of tofu with toasted sesame and a splash of soy.',
    tagline: 'A crisp little extra.',
    ingredients: ['150 g firm tofu', '1 tsp cornflour', '1 tsp neutral oil', '1 tsp soy sauce', '1 tsp toasted sesame seeds'],
    method: [
      'Pat the tofu dry, cut into bite-size cubes and toss with the cornflour.',
      'Heat the oil and fry the tofu for 8–10 minutes, turning until golden on each side.',
      'Toss with soy sauce and sesame seeds just before serving.',
    ],
    nutrition: { kcal: 110, protein: 9, carbs: 3, fat: 7 },
    photo: 'tofu',
  },
  {
    id: 'beef-ragu',
    name: 'Weeknight beef ragù',
    category: 'Pasta',
    cuisine: 'Italian-inspired',
    minutes: 35,
    servings: 2,
    estimatedPence: 695,
    premiumDemoOnly: true,
    description: 'A rich tomato sauce with beef, carrot and oregano over a bowl of pasta.',
    tagline: 'The comfort pick on repeat.',
    ingredients: ['200 g pasta', '200 g lean minced beef', '1 carrot, grated', '400 g chopped tomatoes', '1 tsp dried oregano', '1 tbsp olive oil'],
    method: [
      'Soften the carrot in the olive oil. Add the mince and brown it, breaking it up with a spoon.',
      'Stir in the tomatoes and oregano. Simmer for 20 minutes until the sauce thickens and the beef is cooked through.',
      'Cook and drain the pasta following the packet instructions, then fold through the sauce.',
    ],
    nutrition: { kcal: 610, protein: 35, carbs: 77, fat: 18 },
    photo: 'pasta',
    sideId: 'crunchy-cucumber',
  },
];

export function recipeById(id: string): Recipe {
  const recipe = recipes.find((item) => item.id === id);
  if (!recipe) throw new Error(`Unknown demo recipe: ${id}`);
  return recipe;
}

export type Cue = {
  id: string;
  name: string;
  category: 'Flavour' | 'Texture' | 'Cuisine' | 'Protein' | 'Ingredients';
  description: string;
  photo: Recipe['photo'];
};

export const sensoryCues: Cue[] = [
  { id: 'savoury', name: 'Savoury', category: 'Flavour', description: 'Rich, rounded, deeply comforting.', photo: 'rice' },
  { id: 'soft', name: 'Soft', category: 'Texture', description: 'Gentle bites. Maximum comfort.', photo: 'tofu' },
  { id: 'chewy', name: 'Chewy', category: 'Texture', description: 'A little bite. A lot of comfort.', photo: 'chewy' },
  { id: 'crisp', name: 'Crisp', category: 'Texture', description: 'A crunch that means business.', photo: 'cucumber' },
  { id: 'saucy', name: 'Saucy', category: 'Texture', description: 'Something to slurp and savour.', photo: 'udon' },
];

export const tasteCues: Cue[] = [
  { id: 'italian', name: 'Italian', category: 'Cuisine', description: 'Tomatoes, basil, and a little comfort.', photo: 'pasta' },
  { id: 'japanese', name: 'Japanese', category: 'Cuisine', description: 'Savoury broth. Beautiful simplicity.', photo: 'udon' },
  { id: 'mediterranean', name: 'Mediterranean', category: 'Cuisine', description: 'Bright herbs and sunny flavours.', photo: 'rice' },
  { id: 'tofu', name: 'Tofu', category: 'Protein', description: 'Crisp edges. Soft middle.', photo: 'tofu' },
  { id: 'cheese', name: 'Cheese', category: 'Protein', description: 'A little salty, savoury comfort.', photo: 'pasta' },
  { id: 'mushrooms', name: 'Mushrooms', category: 'Ingredients', description: 'Earthy, golden, full of flavour.', photo: 'rice' },
  { id: 'noodles', name: 'Noodles', category: 'Ingredients', description: 'Twirl, slurp, repeat.', photo: 'chewy' },
  { id: 'tomatoes', name: 'Tomatoes', category: 'Ingredients', description: 'A bright, sweet-savoury favourite.', photo: 'pasta' },
];

// Fixed fixtures demonstrate distinct routes; they do not rank or infer preferences.
export const DEMO_BATCHES: Record<
  'initial' | 'refined' | 'different' | 'easier' | 'familiar' | 'choose',
  string[]
> = {
  initial: ['tomato-pasta', 'mushroom-rice', 'buttery-noodles'],
  refined: ['mushroom-udon', 'crispy-tofu', 'lemon-rice'],
  different: ['crispy-tofu', 'lemon-rice', 'mushroom-udon'],
  easier: ['buttery-noodles', 'tomato-pasta', 'lemon-rice'],
  familiar: ['tomato-pasta', 'mushroom-rice', 'buttery-noodles'],
  choose: ['mushroom-rice'],
};
