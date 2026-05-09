const { db } = require('./config/firebase');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  console.log('🔄 Initialisation de la base de données EasyTrade...\n');

  try {
    // 1. Créer un épicier de test
    console.log('📝 Création de l\'épicier de test...');
    const hashedPassword = await bcrypt.hash('test123', 10);
    const epicierRef = await db.collection('epiciers').add({
      userId: 'EPIC001',
      password: hashedPassword,
      nom: 'Alami',
      prenom: 'Mohammed',
      telephone: '+212 6 12 34 56 78',
      adresse: 'Rue Mohamed V, Casablanca',
      email: 'mohammed.alami@example.com',
      points: 150,
      dateCreation: new Date().toISOString()
    });
    console.log('✅ Épicier créé avec ID:', epicierRef.id);

    // 2. Créer des fournisseurs
    console.log('\n📝 Création des fournisseurs...');
    const fournisseurs = [
      { nom: 'Hassan Benchekroun', ville: 'Casablanca', note: 4.8, nombreProduits: 12, prixMoyen: 18, delaiLivraison: '24h', promotions: true,  actif: true, logo: null },
      { nom: 'Mohamed Tazi',       ville: 'Rabat',      note: 4.5, nombreProduits: 10, prixMoyen: 15, delaiLivraison: '48h', promotions: false, actif: true, logo: null },
      { nom: 'Rachid El Fassi',    ville: 'Fès',        note: 4.6, nombreProduits: 11, prixMoyen: 16, delaiLivraison: '24h', promotions: true,  actif: true, logo: null },
      { nom: 'Youssef Alaoui',     ville: 'Marrakech',  note: 4.3, nombreProduits: 9,  prixMoyen: 14, delaiLivraison: '48h', promotions: false, actif: true, logo: null },
      { nom: 'Khalid Bennani',     ville: 'Tanger',     note: 4.7, nombreProduits: 13, prixMoyen: 17, delaiLivraison: '24h', promotions: true,  actif: true, logo: null },
      { nom: 'Abdelaziz Chraibi',  ville: 'Agadir',     note: 4.4, nombreProduits: 10, prixMoyen: 13, delaiLivraison: '72h', promotions: false, actif: true, logo: null },
      { nom: 'Omar Idrissi',       ville: 'Meknès',     note: 4.2, nombreProduits: 8,  prixMoyen: 12, delaiLivraison: '48h', promotions: true,  actif: true, logo: null },
      { nom: 'Noureddine Amrani',  ville: 'Oujda',      note: 4.1, nombreProduits: 7,  prixMoyen: 11, delaiLivraison: '48h', promotions: false, actif: true, logo: null },
    ];

    const fournisseurIds = [];
    for (const fournisseur of fournisseurs) {
      const ref = await db.collection('fournisseurs').add(fournisseur);
      fournisseurIds.push(ref.id);
      console.log(`✅ Fournisseur "${fournisseur.nom}" créé`);
    }

    // 3. Créer des produits
    console.log('\n📝 Création des produits...');
    const produitsData = {
      0: [ // Hassan Benchekroun
        { nom: 'Huile Lesieur 5L',         categorie: 'Épicerie sèche', prix: 85,  stock: 200, promotions: 10,   image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80' },
        { nom: 'Sucre en poudre 50kg',     categorie: 'Épicerie sèche', prix: 320, stock: 100, promotions: null, image: 'https://images.unsplash.com/photo-1623227866882-c005c26dfe41?w=400&q=80' },
        { nom: 'Farine Tiffor 50kg',       categorie: 'Épicerie sèche', prix: 270, stock: 150, promotions: null, image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80' },
        { nom: 'Thé Lipton 100 sachets',   categorie: 'Boissons',       prix: 28,  stock: 300, promotions: 5,    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80' },
        { nom: 'Coca-Cola pack 24',        categorie: 'Boissons',       prix: 95,  stock: 80,  promotions: null, image: 'https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=400&q=80' },
        { nom: 'Savon Lux x48',            categorie: 'Hygiène',        prix: 145, stock: 120, promotions: 8,    image: 'https://images.unsplash.com/photo-1584305574647-0cc949a2bb9f?w=400&q=80' },
        { nom: 'Tomates pelées Aïcha x24', categorie: 'Conserves',      prix: 175, stock: 60,  promotions: 12,   image: 'https://images.unsplash.com/photo-1608032364895-84e756c5e9e9?w=400&q=80' },
        { nom: 'Sardines Doha x24',        categorie: 'Conserves',      prix: 210, stock: 70,  promotions: null, image: 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=400&q=80' },
        { nom: 'Lait en poudre 1kg',       categorie: 'Épicerie sèche', prix: 55,  stock: 160, promotions: null, image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80' },
        { nom: 'Riz Camolino 50kg',        categorie: 'Épicerie sèche', prix: 380, stock: 90,  promotions: 7,    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80' },
      ],
      1: [ // Mohamed Tazi
        { nom: "Huile d'olive 1L x12",    categorie: 'Épicerie sèche', prix: 290, stock: 50,  promotions: null, image: 'https://images.unsplash.com/photo-1601379329542-31c59347e2b8?w=400&q=80' },
        { nom: 'Couscous Dari 5kg x6',    categorie: 'Épicerie sèche', prix: 120, stock: 100, promotions: 6,    image: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=80' },
        { nom: 'Jus Rani Orange pack 12', categorie: 'Boissons',       prix: 145, stock: 60,  promotions: 10,   image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=80' },
        { nom: 'Café Nescafé 200g x10',   categorie: 'Boissons',       prix: 430, stock: 40,  promotions: null, image: 'https://images.unsplash.com/photo-1611854779393-1b2da9d400fe?w=400&q=80' },
        { nom: 'Gel douche Fa x12',       categorie: 'Hygiène',        prix: 180, stock: 65,  promotions: 9,    image: 'https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=400&q=80' },
        { nom: 'Harissa Aïcha x24',       categorie: 'Conserves',      prix: 120, stock: 90,  promotions: null, image: 'https://images.unsplash.com/photo-1583119022894-919a68a3d0e3?w=400&q=80' },
        { nom: 'Macaroni 10kg',           categorie: 'Épicerie sèche', prix: 75,  stock: 130, promotions: null, image: 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400&q=80' },
        { nom: 'Lentilles 1kg x10',       categorie: 'Épicerie sèche', prix: 80,  stock: 120, promotions: null, image: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=400&q=80' },
        { nom: 'Shampooing H&S x6',       categorie: 'Hygiène',        prix: 160, stock: 75,  promotions: null, image: 'https://images.unsplash.com/photo-1585751119414-ef2636f8aede?w=400&q=80' },
        { nom: 'Mayonnaise Kraft x12',    categorie: 'Conserves',      prix: 310, stock: 45,  promotions: 10,   image: 'https://images.unsplash.com/photo-1620574387735-3624d75b2dbc?w=400&q=80' },
      ],
      2: [ // Rachid El Fassi
        { nom: 'Sel de table x20',        categorie: 'Épicerie sèche', prix: 40,  stock: 300, promotions: null, image: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=400&q=80' },
        { nom: 'Eau Oulmès pack 6',       categorie: 'Boissons',       prix: 28,  stock: 400, promotions: 8,    image: 'https://images.unsplash.com/photo-1559839914-17aae19cec71?w=400&q=80' },
        { nom: 'Lessive Tide 5kg x4',     categorie: 'Hygiène',        prix: 220, stock: 55,  promotions: 12,   image: 'https://images.unsplash.com/photo-1626806787461-102c1a7f1b44?w=400&q=80' },
        { nom: 'Confiture Aïcha x12',     categorie: 'Conserves',      prix: 185, stock: 65,  promotions: 7,    image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=400&q=80' },
        { nom: 'Pois chiches x10',        categorie: 'Épicerie sèche', prix: 90,  stock: 100, promotions: null, image: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=400&q=80' },
        { nom: 'Fanta pack 24',           categorie: 'Boissons',       prix: 95,  stock: 80,  promotions: null, image: 'https://images.unsplash.com/photo-1624517452488-04c3e4c55f87?w=400&q=80' },
        { nom: 'Liquide vaisselle x6',    categorie: 'Hygiène',        prix: 130, stock: 80,  promotions: null, image: 'https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=400&q=80' },
        { nom: 'Vinaigre blanc x12',      categorie: 'Épicerie sèche', prix: 65,  stock: 110, promotions: null, image: 'https://images.unsplash.com/photo-1559181567-c3190ca9be57?w=400&q=80' },
        { nom: 'Biscuits Prince x24',     categorie: 'Snacks',         prix: 240, stock: 70,  promotions: null, image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400&q=80' },
        { nom: 'Poivre noir x24',         categorie: 'Épicerie sèche', prix: 95,  stock: 150, promotions: 5,    image: 'https://images.unsplash.com/photo-1599909631228-aad7f3a7bc69?w=400&q=80' },
      ],
      3: [ // Youssef Alaoui
        { nom: 'Beurre Président 200g x20',   categorie: 'Épicerie sèche', prix: 450, stock: 30,  promotions: null, image: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&q=80' },
        { nom: 'Fromage Kiri x48',            categorie: 'Épicerie sèche', prix: 195, stock: 40,  promotions: 8,    image: 'https://images.unsplash.com/photo-1552767059-ce182ead6c1b?w=400&q=80' },
        { nom: 'Lait UHT Jibal 1L x12',       categorie: 'Boissons',       prix: 130, stock: 90,  promotions: null, image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80' },
        { nom: 'Chocolat Poulain 400g x10',   categorie: 'Snacks',         prix: 280, stock: 50,  promotions: 6,    image: 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&q=80' },
        { nom: 'Eau Sidi Harazem x6',         categorie: 'Boissons',       prix: 20,  stock: 500, promotions: null, image: 'https://images.unsplash.com/photo-1559839914-17aae19cec71?w=400&q=80' },
        { nom: 'Couches Pampers taille 3',    categorie: 'Hygiène',        prix: 185, stock: 60,  promotions: null, image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&q=80' },
        { nom: 'Papier hygiénique Lotus x10', categorie: 'Hygiène',        prix: 48,  stock: 200, promotions: 5,    image: 'https://images.unsplash.com/photo-1584556812952-905ffd0c611a?w=400&q=80' },
        { nom: 'Thon Saupiquet x24',          categorie: 'Conserves',      prix: 380, stock: 35,  promotions: null, image: 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=400&q=80' },
        { nom: 'Spaghetti Barilla 500g x20',  categorie: 'Épicerie sèche', prix: 190, stock: 80,  promotions: null, image: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&q=80' },
      ],
      4: [ // Khalid Bennani
        { nom: 'Huile tournesol Oliva 5L',  categorie: 'Épicerie sèche', prix: 80,  stock: 180, promotions: 10,   image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80' },
        { nom: 'Semoule fine Dari 5kg x4',  categorie: 'Épicerie sèche', prix: 95,  stock: 120, promotions: null, image: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=80' },
        { nom: 'Red Bull pack 24',          categorie: 'Boissons',       prix: 420, stock: 30,  promotions: 8,    image: 'https://images.unsplash.com/photo-1546538994-4f15d0aa966f?w=400&q=80' },
        { nom: 'Sprite pack 24',            categorie: 'Boissons',       prix: 92,  stock: 80,  promotions: null, image: 'https://images.unsplash.com/photo-1625772452859-1c03d884dcd7?w=400&q=80' },
        { nom: 'Déodorant Rexona x6',       categorie: 'Hygiène',        prix: 145, stock: 70,  promotions: null, image: 'https://images.unsplash.com/photo-1526045612212-70caf35c14df?w=400&q=80' },
        { nom: 'Serviettes Tempo x30',      categorie: 'Hygiène',        prix: 165, stock: 85,  promotions: 7,    image: 'https://images.unsplash.com/photo-1584556812952-905ffd0c611a?w=400&q=80' },
        { nom: 'Purée tomate Aïcha x48',    categorie: 'Conserves',      prix: 240, stock: 90,  promotions: null, image: 'https://images.unsplash.com/photo-1608032364895-84e756c5e9e9?w=400&q=80' },
        { nom: "Chips Lay's x48",           categorie: 'Snacks',         prix: 190, stock: 60,  promotions: 10,   image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&q=80' },
        { nom: 'Céréales Chocapic x6',      categorie: 'Épicerie sèche', prix: 210, stock: 40,  promotions: 9,    image: 'https://images.unsplash.com/photo-1521483451569-e33803c0330c?w=400&q=80' },
        { nom: 'Miel naturel 500g x12',     categorie: 'Épicerie sèche', prix: 420, stock: 25,  promotions: null, image: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=400&q=80' },
      ],
      5: [ // Abdelaziz Chraibi
        { nom: 'Savon beldi 100g x48',       categorie: 'Hygiène',        prix: 120, stock: 200, promotions: null, image: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=400&q=80' },
        { nom: 'Crème Nivea 200ml x12',      categorie: 'Hygiène',        prix: 290, stock: 50,  promotions: 8,    image: 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&q=80' },
        { nom: 'Lessive El Kef 4kg x5',      categorie: 'Hygiène',        prix: 200, stock: 70,  promotions: null, image: 'https://images.unsplash.com/photo-1626806787461-102c1a7f1b44?w=400&q=80' },
        { nom: 'Eau de Javel 1L x12',        categorie: 'Hygiène',        prix: 75,  stock: 120, promotions: null, image: 'https://images.unsplash.com/photo-1585664811087-47f65abbad64?w=400&q=80' },
        { nom: 'Pâtes vermicelles 500g x20', categorie: 'Épicerie sèche', prix: 110, stock: 100, promotions: 6,    image: 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=400&q=80' },
        { nom: 'Sardines Doha 125g x48',     categorie: 'Conserves',      prix: 290, stock: 65,  promotions: null, image: 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=400&q=80' },
        { nom: 'Café Casa 250g x10',         categorie: 'Boissons',       prix: 195, stock: 55,  promotions: null, image: 'https://images.unsplash.com/photo-1611854779393-1b2da9d400fe?w=400&q=80' },
        { nom: 'Lait concentré Gloria x24',  categorie: 'Épicerie sèche', prix: 185, stock: 80,  promotions: null, image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&q=80' },
        { nom: 'Sucettes Chupa Chups x100',  categorie: 'Snacks',         prix: 95,  stock: 150, promotions: 10,   image: 'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=400&q=80' },
        { nom: 'Couscous assaisonné x10',    categorie: 'Épicerie sèche', prix: 145, stock: 60,  promotions: null, image: 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=400&q=80' },
      ],
      6: [ // Omar Idrissi
        { nom: 'Dattes Medjoul 500g x10',   categorie: 'Épicerie sèche', prix: 350, stock: 30,  promotions: 10,   image: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?w=400&q=80' },
        { nom: 'Amandes grillées 250g x20', categorie: 'Snacks',         prix: 480, stock: 25,  promotions: null, image: 'https://images.unsplash.com/photo-1508747703725-719777637510?w=400&q=80' },
        { nom: 'Tisane Zitoun x24',         categorie: 'Boissons',       prix: 75,  stock: 120, promotions: 5,    image: 'https://images.unsplash.com/photo-1597481499750-3e6b22637536?w=400&q=80' },
        { nom: 'Épices ras el hanout x24',  categorie: 'Épicerie sèche', prix: 130, stock: 90,  promotions: null, image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80' },
        { nom: 'Eau de rose 250ml x12',     categorie: 'Hygiène',        prix: 145, stock: 60,  promotions: null, image: 'https://images.unsplash.com/photo-1562887245-e6121a1c2057?w=400&q=80' },
        { nom: 'Ghee smen 500g x12',        categorie: 'Épicerie sèche', prix: 310, stock: 35,  promotions: 7,    image: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&q=80' },
        { nom: 'Figue sèche 500g x10',      categorie: 'Snacks',         prix: 195, stock: 45,  promotions: null, image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&q=80' },
        { nom: 'Henné naturel 100g x48',    categorie: 'Hygiène',        prix: 90,  stock: 100, promotions: null, image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80' },
      ],
      7: [ // Noureddine Amrani
        { nom: 'Nutella 750g x6',           categorie: 'Épicerie sèche', prix: 310, stock: 40,  promotions: 8,    image: 'https://images.unsplash.com/photo-1575377427642-087cf684ad4d?w=400&q=80' },
        { nom: "Corn flakes Kellogg's x10", categorie: 'Épicerie sèche', prix: 280, stock: 35,  promotions: null, image: 'https://images.unsplash.com/photo-1521483451569-e33803c0330c?w=400&q=80' },
        { nom: 'Jus Tropico 20cl pack 24',  categorie: 'Boissons',       prix: 85,  stock: 90,  promotions: null, image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400&q=80' },
        { nom: 'Ketchup Heinz 500g x12',    categorie: 'Conserves',      prix: 290, stock: 45,  promotions: 10,   image: 'https://images.unsplash.com/photo-1589396575653-c09c794ff6a6?w=400&q=80' },
        { nom: 'Savon liquide Sanex x6',    categorie: 'Hygiène',        prix: 175, stock: 55,  promotions: null, image: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=400&q=80' },
        { nom: 'Mouchoirs Kleenex x60',     categorie: 'Hygiène',        prix: 250, stock: 70,  promotions: null, image: 'https://images.unsplash.com/photo-1584556812952-905ffd0c611a?w=400&q=80' },
        { nom: 'Chocolat Milka 100g x24',   categorie: 'Snacks',         prix: 320, stock: 30,  promotions: 12,   image: 'https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=400&q=80' },
      ],
    };

    for (let i = 0; i < fournisseurIds.length; i++) {
      const items = produitsData[i] || [];
      for (const produit of items) {
        await db.collection('produits').add({
          ...produit,
          fournisseurId: fournisseurIds[i],
          actif: true,
          nombreCommandes: 0,
          description: `${produit.nom} — qualité grossiste`,
        });
      }
      if (items.length > 0) {
        console.log(`✅ ${items.length} produits créés pour ${fournisseurs[i].nom}`);
      }
    }

    // 4. Créer des formations avec vidéos YouTube ← CORRIGÉ ICI
   console.log('\n📝 Création des formations...');

  const videos = [
  { videoId: 'qqYvFgc23Oc', titre: "Comment convaincre un client d'acheter", duree: '5 min',      pointsRecompense: 40 },
  { videoId: 'oRcqp13r35A', titre: "Idées marketing",                         duree: '5 min',  pointsRecompense: 50 },
  { videoId: 'U0I0omCsdFU', titre: "Conseils pour augmenter les ventes",       duree: '6 min', pointsRecompense: 60 },
  { videoId: 'meT0vlyQ-t8', titre: "Méthodes efficaces pour doubler les ventes", duree: '6 min',     pointsRecompense: 80 },
  { videoId: 'IjWtOeO8B3Y', titre: "Meilleurs livres en vente",                duree: '5 min',    pointsRecompense: 40 },
];
for (let i = 0; i < videos.length; i++) {
  const v = videos[i];
  const id = `formation_00${i + 1}`;
  await db.collection('formations').doc(id).set({
    titre:            v.titre,
    description:      'Formation pour améliorer la gestion de ton épicerie',
    duree:            v.duree,
    pointsRecompense: v.pointsRecompense,
    videos: [
      { ordre: 1, titre: v.titre, videoId: v.videoId }
    ],
  });
  console.log(`✅ "${v.titre}" — ${v.duree} — ${v.pointsRecompense} pts`);
}

    // 5. Créer des récompenses
    console.log('\n📝 Création des récompenses...');
    const recompenses = [
      { nom: 'Réduction de 5%',    description: 'Bénéficiez de 5% de réduction sur votre prochaine commande',  points: 100, actif: true },
      { nom: 'Réduction de 10%',   description: 'Bénéficiez de 10% de réduction sur votre prochaine commande', points: 200, actif: true },
      { nom: 'Livraison gratuite',  description: 'Une livraison gratuite sur votre prochaine commande',          points: 150, actif: true },
      { nom: 'Produit gratuit',     description: 'Recevez un produit gratuit de votre choix (max 50 DH)',        points: 300, actif: true },
      { nom: 'Pack découverte',     description: 'Recevez un pack de produits sélectionnés',                     points: 500, actif: true },
    ];
    for (const recompense of recompenses) {
      await db.collection('recompenses').add(recompense);
      console.log(`✅ Récompense "${recompense.nom}" créée`);
    }

    // 6. Créer des commandes de test
    console.log('\n📝 Création de commandes de test...');
    const statuts = ['En attente', 'Confirmée', 'En préparation', 'En livraison', 'Livrée'];
    for (let i = 0; i < 5; i++) {
      const statut = statuts[i % statuts.length];
      const date = new Date();
      date.setDate(date.getDate() - i * 2);
      await db.collection('commandes').add({
        epicierId: epicierRef.id,
        fournisseurId: fournisseurIds[i % fournisseurIds.length],
        produits: [
          { nom: `Produit ${i + 1}`, quantite: 5, prix: 25 },
          { nom: `Produit ${i + 2}`, quantite: 3, prix: 15 },
        ],
        montantTotal: 170,
        nombreProduits: 8,
        statut,
        date: date.toISOString(),
        timestamps: { [statut]: date.toISOString() },
      });
      console.log(`✅ Commande ${i + 1} créée avec statut: ${statut}`);
    }

    // 7. Créer l'historique de points
    console.log('\n📝 Création de l\'historique des points...');
    const historiquePoints = [
      { points: 10,   titre: 'Commande #001',                date: new Date(Date.now() - 5 * 86400000).toISOString() },
      { points: 50,   titre: 'Formation: Gestion du client', date: new Date(Date.now() - 4 * 86400000).toISOString() },
      { points: 10,   titre: 'Commande #002',                date: new Date(Date.now() - 3 * 86400000).toISOString() },
      { points: -100, titre: 'Récompense: Réduction 5%',     date: new Date(Date.now() - 2 * 86400000).toISOString() },
      { points: 10,   titre: 'Commande #003',                date: new Date(Date.now() - 1 * 86400000).toISOString() },
    ];
    for (const point of historiquePoints) {
      await db.collection('historiquePoints').add({ epicierId: epicierRef.id, ...point });
    }
    console.log('✅ Historique des points créé');

    console.log('\n✨ Base de données initialisée avec succès!\n');
    console.log('📱 Identifiants de test:');
    console.log('   ID: EPIC001');
    console.log('   Password: test123\n');

  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error);
  }

  process.exit(0);
}

initializeDatabase();