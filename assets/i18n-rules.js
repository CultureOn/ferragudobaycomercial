(function () {
  var L = window.DC_LANG;
  var D = window.DC_I18N.dict;
  var t = function (s) { return D[s] || s; };
  var N = { one: 1, two: 2, three: 3, four: 4 };
  var fr = L === 'fr', pt = L === 'pt';
  var ch = function (n) { n = +n; return fr ? n + (n === 1 ? ' chambre' : ' chambres') : n + (n === 1 ? ' quarto' : ' quartos'); };
  var P = fr ? 'Propriété ' : 'Fração ';
  window.DC_I18N.rules = [
    [/^A (one|two|three|four)-bedroom penthouse on level 2, with balconies and a private rooftop with jacuzzi, outdoor kitchen and pergola, overlooking the Arade\.$/, function (m) { return fr ? 'Un penthouse de ' + ch(N[m[1]]) + ' au niveau 2, avec balcons et toit-terrasse privé équipé d’un jacuzzi, d’une cuisine d’extérieur et d’une pergola, face à l’Arade.' : 'Uma penthouse T' + N[m[1]] + ' no piso 2, com varandas e rooftop privado com jacuzzi, cozinha exterior e pérgula, com vista sobre o Arade.'; }],
    [/^A (one|two|three|four)-bedroom ground-floor property with balconies and a private garden, facing the landscaped courtyard\.$/, function (m) { return fr ? 'Une propriété de ' + ch(N[m[1]]) + ' en rez-de-chaussée, avec balcons et jardin privé, face à la cour paysagée.' : 'Uma fração T' + N[m[1]] + ' no rés-do-chão, com varandas e jardim privado, virada para o pátio ajardinado.'; }],
    [/^A (one|two|three|four)-bedroom ground-floor property with balconies, a few steps from the courtyard and the heated pool\.$/, function (m) { return fr ? 'Une propriété de ' + ch(N[m[1]]) + ' en rez-de-chaussée, avec balcons, à quelques pas de la cour et de la piscine chauffée.' : 'Uma fração T' + N[m[1]] + ' no rés-do-chão, com varandas, a poucos passos do pátio e da piscina aquecida.'; }],
    [/^Property ([A-Z]+) sits on the upper level, above the central courtyard, with exclusive access to its own rooftop terrace\. The circle marks the property on each plan\.$/, function (m) { return fr ? 'La propriété ' + m[1] + ' se situe au niveau supérieur, au-dessus de la cour centrale, avec un accès exclusif à son propre toit-terrasse. Le cercle indique la propriété sur chaque plan.' : 'A fração ' + m[1] + ' fica no piso superior, sobre o pátio central, com acesso exclusivo ao seu próprio rooftop. O círculo assinala a fração em cada planta.'; }],
    [/^Property ([A-Z]+) sits on the ground floor, around the landscaped courtyard with the heated pool at its centre\. The circle marks the property on the plan\.$/, function (m) { return fr ? 'La propriété ' + m[1] + ' se situe au rez-de-chaussée, autour de la cour paysagée avec la piscine chauffée en son centre. Le cercle indique la propriété sur le plan.' : 'A fração ' + m[1] + ' fica no rés-do-chão, em torno do pátio ajardinado com a piscina aquecida ao centro. O círculo assinala a fração na planta.'; }],
    [/^(\d+) bedrooms? · (.+)$/, function (m) { return ch(m[1]) + ' · ' + t(m[2]); }],
    [/^(\d+) bedrooms?$/, function (m) { return ch(m[1]); }],
    [/^(\d+) BEDROOMS?$/, function (m) { return ch(m[1]).toUpperCase(); }],
    [/^More (\d+) bedrooms? properties$/, function (m) { return fr ? 'Autres propriétés de ' + ch(m[1]) : 'Mais frações de ' + ch(m[1]); }],
    [/^(\d+|\[x\]) bathrooms$/, function (m) { return m[1] + (fr ? ' salles de bain' : ' casas de banho'); }],
    [/^Bedroom (\d+)$/, function (m) { return (fr ? 'Chambre ' : 'Quarto ') + m[1]; }],
    [/^The signature penthouse · (.+)$/, function (m) { return (fr ? 'Le penthouse signature · ' : 'A penthouse assinatura · ') + m[1]; }],
    [/^(.+ m²) · (\d+) penthouses?$/, function (m) { return m[1] + ' · ' + m[2] + ' penthouse' + (+m[2] === 1 ? '' : 's'); }],
    [/^(\d+) propert(y|ies)$/, function (m) { return m[1] + (fr ? (+m[1] === 1 ? ' propriété' : ' propriétés') : (+m[1] === 1 ? ' fração' : ' frações')); }],
    [/^Property ([A-Z]+)$/, function (m) { return P + m[1]; }],
    [/^FERRAGUDO BAY · PROPERTY ([A-Z]+)$/, function (m) { return 'FERRAGUDO BAY · ' + P.toUpperCase() + m[1]; }],
    [/^Route from Ferragudo Bay to (.+)$/, function (m) { return (fr ? 'Itinéraire de Ferragudo Bay à ' : 'Percurso do Ferragudo Bay até ') + m[1]; }],
    [/^About (\d+) min by car from Ferragudo Bay$/, function (m) { return fr ? 'Environ ' + m[1] + ' min en voiture depuis Ferragudo Bay' : 'Cerca de ' + m[1] + ' min de carro a partir do Ferragudo Bay'; }],
    [/^Show (.+)$/, function (m) { return (fr ? 'Afficher ' : 'Mostrar ') + t(m[1]); }],
    [/^(\d+)\.(\d+)( m²)?$/, function (m) { return m[1] + ',' + m[2] + (m[3] || ''); }],
    [/^(\d{2}) · (.+)$/, function (m) { return m[1] + ' · ' + t(m[2]); }],
    [/^(.+) · \[TO CONFIRM\]$/, function (m) { return t(m[1]) + ' · ' + t('[TO CONFIRM]'); }],
    [/^Orientation: (.+)$/, function (m) { return 'Orientation : '.replace(' :', pt ? ':' : ' :').replace('Orientation', pt ? 'Orientação' : 'Orientation') + t(m[1]); }],
    [/^\[\+351 PHONE\]$/, function () { return fr ? '[+351 TÉLÉPHONE]' : '[+351 TELEFONE]'; }]
  ];
})();
