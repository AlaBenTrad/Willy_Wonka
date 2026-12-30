// Défis Wonka : données, indices et validation (logique pure, testable sans A-Frame)
(function (root) {
  const n = (g) => String(g).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sum = (l) => l.reduce((a, b) => a + b, 0);
  const eq = (l) => l.map((g) => n(g) + ' g').join(' + ');
  const ok = (msg) => ({ ok: true, msg });
  const no = (msg) => ({ ok: false, msg: 'Pas encore ! ' + msg });

  const CHALLENGES = [
    {
      title: 'Mission 1 : 1 kg de cacao Wonka',
      story: 'Willy Wonka prépare ses célèbres Wonka Bars. Il lui faut exactement 1 kg de cacao pur !',
      goal: 'Place des poids sur le plateau de droite pour obtenir 1 000 g.',
      target: { side: 'R', g: 1000 },
      setup: { left: [], right: [] },
      hints: ['Deux poids de 500 g font 1 000 g. Essaie !', 'Un seul poids de 1 kg suffit aussi !'],
      check: ({ R }) => {
        const t = sum(R);
        return t === 1000 ? ok(`Formidable ! ${eq(R)} = 1 000 g = 1 kg !`)
          : no(t < 1000 ? `Tu as ${n(t)} g. Il te manque ${n(1000 - t)} g.` : `Tu as ${n(t)} g : c’est ${n(t - 1000)} g de trop. Enlève un poids.`);
      }
    },
    {
      title: 'Mission 2 : la masse manquante',
      story: 'La machine à Gobstoppers demande 1 kg de sucre. Le plateau de gauche contient déjà 500 g.',
      goal: 'Ajoute des poids sur le plateau de gauche pour équilibrer la balance. 500 g + ? = 1 000 g',
      target: { side: 'L', g: 1000 },
      setup: { left: [500], right: [1000], lockedL: 1, lockedR: 1 },
      hints: ['Il manque 500 g à gauche. Prends un poids de 500 g !', 'Pose un poids de 500 g à gauche : 500 g + 500 g = 1 000 g.'],
      check: ({ L }) => {
        const t = sum(L);
        return t === 1000 ? ok(`Bravo ! ${eq(L)} = 1 000 g = 1 kg !`)
          : no(t < 1000 ? `Il y a ${n(t)} g à gauche. Ajoute encore ${n(1000 - t)} g.` : `Il y a ${n(t)} g à gauche : c’est trop. Enlève un poids.`);
      }
    },
    {
      title: 'Mission 3 : le sac le plus lourd',
      story: 'Deux sacs d’ingrédients magiques sont posés : 1 kg à gauche et 750 g à droite.',
      goal: 'Quel plateau est le plus lourd ? Choisis « Gauche » ou « Droite ».',
      setup: { left: [1000], right: [500, 250], lockedL: 1, lockedR: 2 },
      answers: true,
      hints: ['Regarde : quel plateau descend le plus bas ?', 'Le plateau de gauche a 1 kg. Choisis « Gauche » !'],
      check: ({ answer }) => (answer === 'left'
        ? ok('Oui ! 1 kg = 1 000 g, et 1 000 g est plus grand que 750 g !')
        : no('Regarde la balance : le plateau le plus bas est le plus lourd. Et 1 kg = 1 000 g !'))
    },
    {
      title: 'Mission 4 : la commande Golden Ticket',
      story: 'Une commande spéciale Golden Ticket arrive ! Il faut peser 2 kg de chocolat fondant.',
      goal: 'Place uniquement des poids de 500 g sur le plateau de droite pour obtenir 2 kg (2 000 g).',
      target: { side: 'R', g: 2000 },
      setup: { left: [], right: [] },
      hints: ['Ajoute des poids de 500 g, un par un.', 'Il faut 4 poids de 500 g : 4 × 500 g = 2 000 g.'],
      check: ({ R }) => {
        const t = sum(R);
        if (R.some((g) => g !== 500)) return no('Utilise seulement des poids de 500 g !');
        return t === 2000 ? ok(`Magnifique ! ${eq(R)} = 2 000 g = 2 kg !`)
          : no(t < 2000 ? `Tu as ${n(t)} g. Il te manque ${n(2000 - t)} g.` : `Tu as ${n(t)} g : c’est trop. Enlève un poids.`);
      }
    }
  ];

  if (typeof module !== 'undefined') module.exports = CHALLENGES;
  else root.CHALLENGES = CHALLENGES;
})(this);
