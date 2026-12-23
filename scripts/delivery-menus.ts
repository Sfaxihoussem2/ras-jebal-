/** Cartes de départ. Colonnes : nom, prix, photo « catégorie Wikimedia Commons # rang » (voir delivery-photos.json), ingrédients. À confirmer avec chaque établissement. */
type Row = [name: string, price: number, photo: string, ingredients?: string, popular?: 1];
const BREAD = "Harissa, Salade méchouia, Mayonnaise, Laitue, Tomate, Oignon, Fromage, Frites"; const STUFFED = "Harissa, Salade méchouia, Mayonnaise, Jambon, Fromage, Frites";

export const HAPPY_FOOD: Record<string, Row[]> = {
  "Sandwichs tabouna": [
    ["Tabouna escalope fondant", 11, "Kebab sandwiches#6", `${BREAD}, Fromage fondant, Escalope`], ["Tabouna foie", 11, "Shawarma#13", `${BREAD}, Foie`], ["Tabouna mexicain", 11, "Kebab sandwiches#9", `${BREAD}, Légumes grillés, Viande hachée`],
    ["Tabouna viande hachée", 10.5, "Kebab sandwiches#13", `${BREAD}, Viande hachée`], ["Tabouna escalope panée", 10, "Chicken sandwiches#17", `${BREAD}, Escalope panée`], ["Tabouna escalope", 9, "Kebab sandwiches#1", `${BREAD}, Escalope`],
    ["Tabouna merguez", 9, "Merguez#18", `${BREAD}, Merguez`], ["Tabouna thon", 8.5, "Sandwiches of Tunisia#3", `${BREAD}, Thon`], ["Tabouna fromage", 8, "Sandwiches of Tunisia#1", BREAD],
    ["Tabouna jambon", 8, "Ham sandwiches#15", `${BREAD}, Jambon`], ["Tabouna salami", 8, "Salami sandwiches#2", `${BREAD}, Salami`],
  ],
  "Baguettes farcies": [
    ["Baguette farcie mexicaine", 15, "Submarine sandwiches#14", `${STUFFED}, Viande hachée, Légumes grillés`], ["Baguette farcie viande hachée", 14, "Chicken sandwiches#21", `${STUFFED}, Viande hachée`], ["Baguette farcie foie", 14, "Submarine sandwiches#13", `${STUFFED}, Foie`],
    ["Baguette farcie escalope panée", 12, "Chicken sandwiches#11", `${STUFFED}, Escalope panée`], ["Baguette farcie escalope", 11, "Submarine sandwiches#12", `${STUFFED}, Escalope`, 1],
  ],
  "Makloubs": [
    ["Makloub mexicain", 13, "Kebab sandwiches#8", `${BREAD}, Légumes grillés, Viande hachée`], ["Makloub viande hachée", 12, "Gyros#10", `${BREAD}, Viande hachée`], ["Makloub merguez", 10, "Gyros#6", `${BREAD}, Merguez`], ["Makloub thon", 9.5, "Piadina#2", `${BREAD}, Thon`],
    ["Makloub escalope panée", 9, "Shawarma#5", `${BREAD}, Escalope panée`, 1], ["Makloub fromage", 9, "Piadina#4", BREAD], ["Makloub jambon", 9, "Piadina#12", `${BREAD}, Jambon`], ["Makloub salami", 9, "Piadina#13", `${BREAD}, Salami`],
    ["Makloub foie", 8.5, "Gyros#5", `${BREAD}, Foie`], ["Makloub escalope", 8, "Sandwiches of Tunisia#2", `${BREAD}, Escalope`],
  ],
  "Pizzas": [
    ["Pizza Happy Food", 16, "Pizza with olives#28", "Sauce tomate, Fromage, Recette maison", 1], ["Pizza bianca escalope", 15, "Pizza with olives#16", "Sauce blanche, Mozzarella, Escalope"], ["Pizza reine", 14, "Pizza capricciosa#9", "Sauce tomate, Mozzarella, Jambon, Champignons"], ["Pizza tunisienne", 14, "Pizza with olives#26", "Sauce tomate, Œuf, Olives"],
    ["Pizza jambon", 13.5, "Pizza quattro stagioni#8", "Sauce tomate, Mozzarella, Jambon"], ["Pizza bianca jambon", 13.5, "Pizza bianca#14", "Sauce blanche, Mozzarella, Jambon"], ["Pizza 4 fromages", 12, "Pizza with olives#25", "Sauce tomate, Mozzarella, Trois fromages"],
    ["Pizza mexicaine", 11, "Pizza with olives#23", "Sauce tomate, Mozzarella, Viande hachée, Légumes grillés"], ["Pizza 4 saisons", 11, "Pizza quattro stagioni#5", "Sauce tomate, Fromage, Champignons, Légumes"], ["Pizza neptune", 7.5, "Pizza with olives#9", "Sauce tomate, Mozzarella, Thon", 1],
    ["Pizza végétarienne", 7.5, "Pizza with vegetables#0", "Sauce tomate, Mozzarella, Légumes, Champignons"], ["Pizza margherita", 6, "Pizza Margherita#33", "Sauce tomate, Mozzarella"],
  ],
  "Boissons": [["Coca-Cola 24 cl", 3, "Coca-Cola#8"], ["Coca-Cola Zéro 24 cl", 3, "Coca-Cola bottles#7"], ["Boga Cidre 24 cl", 3, "Apple cider#0"], ["Boga Lim 24 cl", 3, "Soft drinks#14"], ["Fanta Orange 24 cl", 3, "Orange soft drinks#5"], ["Eau minérale 1 L", 2, "Water bottles#8"], ["Eau minérale 0,5 L", 1.5, "Bottled water#11"]],
};

export const CHATEAU_VERT: Record<string, Row[]> = {
  "Jus": [["Jus mangue et ananas", 5.5, "Mango juice#11", "Mangue, Ananas"], ["Jus à la fraise", 4.9, "Strawberry juice#1"], ["Citronnade fraîche", 4.9, "Mango juice#15"]],
  "Mille-feuilles et éclairs": [["Éclair gourmand", 4.2, "Éclairs#10"], ["Éclair au chocolat", 3.5, "Éclairs#34"], ["Éclair vanille", 3.5, "Éclairs#8"], ["Mille-feuille", 2.5, "Mille-feuille#3", undefined, 1]],
  "Gâteaux individuels": [["Chocolat Dubaï", 15.9, "Dubai chocolate#1", "Chocolat, Pistache, Kadaïf"], ["Russe pistache", 11.9, "Pistachio cakes#1"], ["Russe noisette", 10.9, "Pistachio cakes#13"], ["Mozart", 9.8, "Pistachio cakes#12"], ["Opéra", 9.8, "Tiramisu#17"], ["Tiramisu", 8.5, "Tiramisu#2", undefined, 1]],
  "Assida": [["Assida zgougou", 10.8, "Puddings#5", "Crème zgougou, Crème pâtissière, Fruits secs", 1]],
  "Viennoiseries": [["Pain pistache", 4.4, "Pains au chocolat#7"], ["Pain suisse gourmand", 4.2, "Pains au chocolat#0"], ["Pain choco-crème", 3, "Pains au chocolat#4"]],
  "Box tiramisu": [["Box tiramisu Snickers", 18.8, "Tiramisu#33"], ["Box tiramisu Bueno", 18.8, "Tiramisu#18"], ["Box tiramisu spéculoos", 18.8, "Tiramisu#23"], ["Box tiramisu pistache", 18.8, "Tiramisu#31"]],
  "Trompe-l'œil": [
    ["Trompe-l'œil pistache", 16.8, "Pastries of France#11"], ["Trompe-l'œil noix de pécan", 15.5, "Chocolate desserts#9"], ["Trompe-l'œil cacahuète", 14.9, "Caramel#10"], ["Trompe-l'œil mangue", 14.8, "Cheesecakes#14", undefined, 1], ["Trompe-l'œil cabosse", 13.9, "Pastries of France#6"],
    ["Mini nuage", 13.9, "Chocolate desserts#17"], ["Trompe-l'œil fraise", 11.9, "Strawberry desserts#12"], ["Trompe-l'œil citron", 11.9, "Pear desserts#14"], ["Trompe-l'œil poire", 11.9, "Pear desserts#10"], ["Rocher praliné", 11.9, "Ferrero Rocher#5"],
  ],
  "Cheesecakes": [["Cheesecake spéculoos", 8.8, "Cheesecakes#28"], ["Cheesecake Snickers", 8.8, "Cheesecakes#1"], ["Cheesecake Kinder Bueno", 8.8, "Cheesecakes#31"], ["Cheesecake Oreo", 8.8, "Coconut cakes#12"]],
  "Tartes et cakes": [["Gâteau Love", 59, "Heart-shaped cakes#4"], ["Cake de voyage gourmand", 29, "Pound cakes#14"], ["Cake de voyage spéculoos noisette", 29, "Pound cakes#11"], ["Tarte noix caramel", 6, "Pecan pies#7"]],
};
export const COVERS = { happyFood: "Pizza with olives#33", chateauVert: "Cheesecakes#22" };
