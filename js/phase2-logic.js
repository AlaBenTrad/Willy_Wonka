// Phase 2 « La commande de Charlie » : recette, contrôle des pesées, bol, quiz et bilan.
// Logique pure (sans A-Frame) : testable avec node tests/run-tests.js
(function (root) {
  const fmt = (g) => String(g).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' g';
  const sum = (l) => l.reduce((a, b) => a + b, 0);

  // Ingrédients : couleur des portions, nom dans les phrases, nom court gravé sur la portion
  const INGREDIENTS = {
    cacao: { id: 'cacao', name: 'cacao', label: 'Cacao', short: 'CACAO', color: '#7a3e1d' },
    sucre: { id: 'sucre', name: 'sucre', label: 'Sucre', short: 'SUCRE', color: '#e76f9f' },
    lait: { id: 'lait', name: 'lait en poudre', label: 'Lait en poudre', short: 'LAIT', color: '#56b6e8' }
  };
  // Recette de Charlie, dans l'ordre de la pesée
  const RECIPE = [{ id: 'cacao', g: 500 }, { id: 'sucre', g: 250 }, { id: 'lait', g: 250 }];
  // Tailles des portions disponibles sur le garde-manger (y compris des portions « pièges »)
  const PORTIONS = [100, 250, 500];
  const STAGE_TITLES = ['La commande', 'Les ingrédients', 'La pesée', 'Le mélange', 'La validation'];

  const recipeTotal = () => sum(RECIPE.map((r) => r.g));
  const recipeOf = (id) => RECIPE.find((r) => r.id === id);
  const kgText = (g) => (g >= 1000 && g % 1000 === 0 ? `${g / 1000} kg` : fmt(g));
  const emptyBowl = () => ({ cacao: 0, sucre: 0, lait: 0 });
  const bowlTotal = (bowl) => sum(RECIPE.map((r) => bowl[r.id] || 0));
  // Fonctions pures : elles renvoient un nouveau bol, l'ancien ne change pas
  const pour = (bowl, id, g) => Object.assign({}, bowl, { [id]: (bowl[id] || 0) + g });
  const clearIngredient = (bowl, id) => Object.assign({}, bowl, { [id]: 0 });

  // Pesée en direct : onBalance = grammes de l'ingrédient demandé, others = grammes des autres
  function weighFeedback(id, onBalance, others) {
    const ing = INGREDIENTS[id], target = recipeOf(id).g;
    if (others > 0) return { state: 'other', msg: `Retire les autres ingrédients : ${fmt(others)} en trop sur la balance.` };
    if (onBalance === 0) return { state: 'empty', msg: `Pose des portions de ${ing.name} sur la balance. Objectif : ${fmt(target)}.` };
    if (onBalance < target) return { state: 'low', msg: `${fmt(onBalance)} de ${ing.name}. Il manque ${fmt(target - onBalance)}.` };
    if (onBalance > target) return { state: 'high', msg: `${fmt(onBalance)} de ${ing.name}, c’est trop. Enlève ${fmt(onBalance - target)}.` };
    return { state: 'exact', msg: `Parfait ! ${fmt(target)} de ${ing.name}. Verse-le dans le bol.` };
  }

  // Contrôle au moment de verser dans le bol
  function pourFeedback(id, inBowl) {
    const ing = INGREDIENTS[id], target = recipeOf(id).g;
    if (inBowl > target) return { state: 'over', msg: `Oups : ${fmt(inBowl)} de ${ing.name} dans le bol au lieu de ${fmt(target)}. Appuie sur « Vider le bol ».` };
    if (inBowl === target) return { state: 'exact', msg: `Bravo ! ${fmt(target)} de ${ing.name} dans le bol.` };
    return { state: 'under', msg: `Dans le bol : ${fmt(inBowl)} de ${ing.name}. Il manque ${fmt(target - inBowl)}.` };
  }

  // Validation finale : compare ce qui est préparé avec la commande
  function orderCheck(bowl) {
    const lines = RECIPE.map((r) => {
      const prepared = bowl[r.id] || 0, diff = prepared - r.g;
      return {
        id: r.id, name: INGREDIENTS[r.id].label, ordered: r.g, prepared, ok: diff === 0,
        msg: diff === 0 ? 'OK' : diff < 0 ? `il manque ${fmt(-diff)}` : `trop : ${fmt(diff)} en plus`
      };
    });
    return { ok: lines.every((l) => l.ok), lines, orderedTotal: recipeTotal(), preparedTotal: bowlTotal(bowl) };
  }

  // Quiz de calcul : options et indices progressifs (jamais la réponse dès la première erreur)
  const QUIZ = {
    total: {
      options: ['750 g', '1 000 g', '1 250 g'], correct: '1 000 g',
      ok: 'Bravo ! 500 g + 250 g + 250 g = 1 000 g.',
      hint1: 'Pas tout à fait. Additionne les trois quantités, une par une.',
      hint2: '500 g + 250 g = 750 g. Et 750 g + 250 g = ?'
    },
    kg: {
      options: ['0,5 kg', '1 kg', '2 kg'], correct: '1 kg',
      ok: 'Exact ! 1 000 g = 1 kg.',
      hint1: 'Pas tout à fait. Rappel : 1 000 g = 1 kg.',
      hint2: 'Un kilo, c’est mille grammes : 1 000 g = 1 kg.'
    }
  };
  function quizFeedback(kind, picked, wrongBefore) {
    const q = QUIZ[kind];
    if (picked === q.correct) return { ok: true, msg: q.ok };
    return { ok: false, msg: wrongBefore >= 1 ? q.hint2 : q.hint1 };
  }

  // Place les réponses sur les boutons A, B, C dans un ordre aléatoire (rnd renvoie un nombre entre 0 et 1)
  function arrange(options, correct, rnd = Math.random) {
    const keys = ['A', 'B', 'C'];
    const order = options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const map = {};
    let correctKey = null;
    order.forEach((optIndex, pos) => {
      map[keys[pos]] = options[optIndex];
      if (options[optIndex] === correct) correctKey = keys[pos];
    });
    return { map, correctKey };
  }

  // Étoiles du badge : moins d'erreurs = plus d'étoiles
  function stars(mistakes) { return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1; }

  const Phase2Logic = {
    fmt, kgText, INGREDIENTS, RECIPE, PORTIONS, STAGE_TITLES, QUIZ,
    recipeTotal, recipeOf, emptyBowl, bowlTotal, pour, clearIngredient,
    weighFeedback, pourFeedback, orderCheck, quizFeedback, arrange, stars
  };
  if (typeof module !== 'undefined') module.exports = Phase2Logic;
  else root.Phase2Logic = Phase2Logic;
})(this);
