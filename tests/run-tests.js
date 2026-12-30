// Tests de la logique du jeu (sans navigateur). Lancer : node tests/run-tests.js
const B = require('../js/balance-logic.js');
const CH = require('../js/challenges.js');
const P2 = require('../js/phase2-logic.js');

let passed = 0, failed = 0;
const t = (name, cond) => {
  if (cond) passed++; else failed++;
  console.log((cond ? 'OK     ' : 'ÉCHEC  ') + name);
};

console.log('— Phase 1 : balance —');
t('500 g + 500 g = 1 000 g', B.total([500, 500]) === 1000);
t('100 + 250 + 500 + 1000 = 1 850 g', B.total([100, 250, 500, 1000]) === 1850);
t('plateaux égaux : pas d’inclinaison', B.tilt(1000, 1000) === 0);
t('plateau droit plus lourd : inclinaison positive', B.tilt(0, 1000) > 0);
t('plateau gauche plus lourd : inclinaison négative', B.tilt(1000, 750) < 0);
t('inclinaison limitée à 15°', B.tilt(0, 9000) === 15);
t('affichage : 1 000 g = 1 kg', B.format(1000) === '1 000 g = 1 kg');
t('affichage : 750 g', B.format(750) === '750 g');

console.log('— Phase 1 : missions —');
const [m1, m2, m3, m4] = CH;
t('M1 : 1 000 g à droite = réussi', m1.check({ R: [1000] }).ok);
t('M1 : 750 g = pas encore', !m1.check({ R: [500, 250] }).ok);
t('M1 : 1 100 g = trop lourd', /de trop/.test(m1.check({ R: [1000, 100] }).msg));
t('M2 : 500 g + 500 g à gauche = réussi', m2.check({ L: [500, 500] }).ok);
t('M2 : 500 g seul = pas encore', !m2.check({ L: [500] }).ok);
t('M3 : « gauche » = bonne réponse', m3.check({ answer: 'left' }).ok);
t('M3 : « droite » = mauvaise réponse', !m3.check({ answer: 'right' }).ok);
t('M4 : 4 × 500 g = 2 000 g = réussi', m4.check({ R: [500, 500, 500, 500] }).ok);
t('M4 : deux poids de 1 000 g refusés', !m4.check({ R: [1000, 1000] }).ok);
t('M4 : un poids de 250 g refusé', !m4.check({ R: [500, 500, 500, 250, 250] }).ok);
t('chaque mission a des indices courts (60 caractères max)', CH.every((c) => c.hints.length >= 1 && c.hints.every((h) => h.length <= 60)));
t('M2 : le 1 kg de droite est verrouillé', m2.setup.lockedR === 1);
t('M1 et M4 : cible à droite ; M2 : cible à gauche', m1.target.side === 'R' && m4.target.side === 'R' && m2.target.side === 'L');

console.log('— Phase 2 : recette et pesée —');
t('recette : 500 + 250 + 250 = 1 000 g', P2.recipeTotal() === 1000);
t('1 000 g s’écrit 1 kg', P2.kgText(1000) === '1 kg');
t('pesée : balance vide', P2.weighFeedback('cacao', 0, 0).state === 'empty');
t('pesée : 300 g de cacao = il manque 200 g', P2.weighFeedback('cacao', 300, 0).state === 'low' && P2.weighFeedback('cacao', 300, 0).msg.includes('Il manque 200 g'));
t('pesée : 600 g de cacao = trop, enlève 100 g', P2.weighFeedback('cacao', 600, 0).state === 'high' && P2.weighFeedback('cacao', 600, 0).msg.includes('Enlève 100 g'));
t('pesée : 500 g de cacao = exact', P2.weighFeedback('cacao', 500, 0).state === 'exact');
t('pesée : du sucre sur la balance = à retirer', P2.weighFeedback('cacao', 500, 250).state === 'other');

console.log('— Phase 2 : bol —');
const b0 = P2.emptyBowl(), b1 = P2.pour(b0, 'cacao', 500);
t('verser ne modifie pas le bol précédent', b0.cacao === 0 && b1.cacao === 500);
t('bol : 500 g de cacao = exact', P2.pourFeedback('cacao', 500).state === 'exact');
t('bol : 100 g de sucre = encore à verser', P2.pourFeedback('sucre', 100).state === 'under');
t('bol : 300 g de sucre pour 250 g = trop', P2.pourFeedback('sucre', 300).state === 'over');
const bx = P2.clearIngredient({ cacao: 500, sucre: 300, lait: 0 }, 'sucre');
t('vider le bol ne vide que l’ingrédient demandé', bx.cacao === 500 && bx.sucre === 0);

console.log('— Phase 2 : validation et quiz —');
t('validation : bol correct = OK', P2.orderCheck({ cacao: 500, sucre: 250, lait: 250 }).ok);
t('validation : 600 g de cacao = refusé', !P2.orderCheck({ cacao: 600, sucre: 250, lait: 250 }).ok);
t('validation : la ligne du cacao indique « trop »', P2.orderCheck({ cacao: 600, sucre: 250, lait: 250 }).lines[0].msg.includes('trop'));
t('quiz : 1 000 g = bonne réponse', P2.quizFeedback('total', '1 000 g', 0).ok);
t('quiz : 750 g = premier indice', !P2.quizFeedback('total', '750 g', 0).ok && P2.quizFeedback('total', '750 g', 0).msg === P2.QUIZ.total.hint1);
t('quiz : 750 g après une erreur = second indice', P2.quizFeedback('total', '750 g', 1).msg === P2.QUIZ.total.hint2);
t('quiz kg : 1 kg = bonne réponse', P2.quizFeedback('kg', '1 kg', 0).ok);
t('quiz : la bonne réponse du total = 1 000 g', P2.QUIZ.total.correct === P2.fmt(P2.recipeTotal()));
t('quiz kg : la bonne réponse = kgText(total)', P2.QUIZ.kg.correct === P2.kgText(P2.recipeTotal()));
const arr = P2.arrange(P2.QUIZ.total.options, P2.QUIZ.total.correct, () => 0.5);
t('mélange : les 3 réponses sont présentes', Object.values(arr.map).slice().sort().join('|') === P2.QUIZ.total.options.slice().sort().join('|'));
t('mélange : la lettre indiquée donne la bonne réponse', arr.map[arr.correctKey] === P2.QUIZ.total.correct);
t('étoiles : 0 erreur = 3', P2.stars(0) === 3);
t('étoiles : 2 erreurs = 2', P2.stars(2) === 2);
t('étoiles : 3 erreurs = 1', P2.stars(3) === 1);

console.log(`\n${passed} réussis, ${failed} échec(s)`);
process.exitCode = failed ? 1 : 0;
