"""Transcription of Plumet, Bâtiments et jardins pl. 1, Steedman 145, 3129 × 2521 px.
Offsets below are relative to crops on the source scan, never display pixels.
Output units metres, x toward east, z toward Invalides, origin on the bridge.
"""
from math import atan, degrees
import json

places=[]
def add(n,name,x,z,w,d,h,kind='hall',rot=0,photo='',confidence='plan'):
    places.append(dict(ref=str(n),name=name,x=round(x,2),z=round(z,2),w=round(w,2),d=round(d,2),
        h=h,kind=kind,rot=round(rot,3),photo=photo,evidence=confidence))

# crop (825,134). Centreline shifts from 318 to 329 along the scanner.
def axis(n,name,u,v,w,d,h,kind='hall',photo=''):
    add(n,name,(318+.009*v-u)*.47,(1266-v)*.47,w*.47,d*.47,h,kind,0,photo)

axis(1,'Cour des Métiers',318,71,117,21,9,'court','A45561S')
axis(2,'Théâtre de l’Exposition',236,100,50,100,16,'theatre')
axis(3,'Bibliothèque',396,100,50,100,14)
for side,u in enumerate([274,362]):
    axis(4,'Ambassade française',u,130,22,93,10,'colonnade')
for i,u in enumerate([210,434]):
    for j,v in enumerate([233,632]):
        axis(6,'Tours des vins de France',u,v,36,36,30,'tower',['A45489','A45415'][i])
    for v,d in [(272,39),(434,198),(594,39)]:
        axis(7+i,['Galerie française','Galerie étrangère'][i],u,v,33,d,7,'gallery','A45557S' if not i else 'A47175S')
axis(9,'Fontaine Lalique',319,219,28,28,15,'fountain','A45486')
for i,(name,kind,photo) in enumerate([
 ('Pavillon Lalique','octagon','A46185'),('Art et Décoration','octagon',''),('Maison Fontaine','octagon',''),
 ('Musée d’Art contemporain','octagon',''),('Pavillon de Nancy','hall',''),('Lyon et Saint-Étienne','hall','A45578S'),
 ('Roubaix et Tourcoing','hall',''),('Maison de Mulhouse','chalet','A45549S'),
 ('Art appliqué aux métiers','octagon','A47971S'),('Hôtel du Collectionneur','hotel','A45494')]):
    j=i//2
    axis(i+10,name,[270,370][i%2],[276,349,435,524,594][j],39,106 if j==2 else 37,[10,9,10,10,12,12,11,13,10,11][i],kind,photo)
for n,u,v in [(20,122,384),(21,520,348),(22,126,636),(23,520,631)]:
    axis(n,'Galerie des matériaux' if n==22 else 'Galerie latérale',u,v,104,32,7,'gallery')
for n,u,v,w,d in [(28,112,109,39,24),(31,540,53,38,22),(33,548,716,81,39),(34,519,775,73,15),(35,548,679,45,21),(36,91,717,24,21),(38,158,730,20,19)]:
    axis(n,'Diamantaires' if n==36 else f'Pavillon nº {n}',u,v,w,d,7)
for u in [282,370]:axis(37,'Manufacture de Sèvres',u,700,38,33,8,'sevres','A46215S')
axis('37a','Jardin des Nymphéas',326,700,47,47,1,'pool','A45492')
axis('37b','Bassin de l’Esplanade',325,645,29,29,1,'pool')
axis(39,'Studium Louvre',414,777,42,42,11,'louvre','A45506')
axis(40,'La Maîtrise · Galeries Lafayette',238,779,42,42,11,'maitrise','A47095')
axis(42,'Pavillon nº 42',290,829,26,33,6)
axis(41,'Pavillon nº 41',365,829,26,33,6)
axis(46,'Ganterie de Grenoble',290,976,26,33,6,'hall','A47967S')
axis(45,'Pavillon nº 45',365,976,26,33,6)
for v in [868,940]:
    axis(44,'Magasins de la Place Clichy',237,v,26,30,6,'octagon','A45568S')
    axis(43,'Porcelaine de Copenhague',416,v,26,30,6,'octagon')
axis(47,'Primavera · Printemps',416,1022,44,44,12,'primavera','A47102S')
axis(48,'Pomone · Au Bon Marché',242,1030,44,44,11,'pomone','A45587S')
for n,u,v,d in [(49,463,880,230),(50,192,897,264)]:
    axis(n,'Galerie des boutiques',u,v,17,d,6,'gallery')
axis(49,'Galerie des boutiques',527,990,112,17,6,'gallery')
axis(53,'Pavillon du Vitrail',72,1160,112,20,8)
axis(54,'Vitraux Mauméjean',153,1148,16,48,7)
# The long axis is perpendicular to the Quai d'Orsay.
places[-1]['rot']=round(-degrees(atan(.1)),3)
axis(55,'Éditions Albert Lévy',451,1107,25,36,7,photo='A45420S')
for i in range(3):
    add(56,'Péniches de Paul Poiret',-49-i*36,56+i*3.6,33,6,3,'boat',-5.71,'A45420S')

# 44 units distributed around four openings in each line. See Napolitano p. 9.
for side in (-1,1):
    for centre,count in [(-57,2),(-27,9),(27,9),(57,2)]:
        add(61,'Boutiques du pont Alexandre III',side*11.25,centre,5.5,count*4.5,7,'shops',0,'A45530')
# crop (407,1250). Long façades follow the river. 
def cours(n,name,u,v,w,d,h=10,kind='hall',photo=''):
    add(n,name,(748-u)*.47,(150-v)*.47,w*.47,d*.47,h,kind,-5.71,photo)
for row in [
(62,'Japon',606,312,65,48,9,'japan','A45712S'),(63,'Autriche',544,321,57,48),
(62,'Japon',651,368,84,30,9,'japan','A45712S'),(63,'Autriche',553,381,65,23),
(64,'Monaco',484,390,26,26,9,'hall','A45403'),(65,'Suède',412,398,66,23,9,'colonnade','A45526'),
(66,'Pologne',313,409,82,22,23,'poland','A45677'),(67,'Pays-Bas',215,421,73,21,12),
(68,'Tchécoslovaquie',118,434,75,22,10,'hall','A45401S'),(69,'Provence',130,504,83,22,7,'chalet','A45402'),
(70,'Pavillon nº 70',262,487,64,23),(71,'Pavillon nº 71',336,479,54,21),
(72,'Pavillon nº 72',411,468,54,20),(73,'Pavillon nº 73',480,460,25,21),
(74,'Pavillon nº 74',545,453,75,22),(75,'Belgique',659,438,85,23,12,'hall','A47136S'),
# Secondary mass at the quay estimated separately from A45687, see research/north-landing.md.
(76,'Grande-Bretagne',863,345,111,26,12,'hall','A45687'),(76,'La Tamise',881,276,46,47,5.5,'hall','A73765X'),
(78,'La Corne d’Or',979,267,43,48,10,'hall','A45418'),(78,'Turquie',988,327,40,24),(79,'Danemark',1037,320,27,24),
(80,'Grèce',1077,317,24,22),(81,'Suisse',1118,313,28,22),(82,'Pavillon nº 82',1155,309,21,21),(83,'Italie',848.15,415.17,84.26,25.53,13,'colonnade','A45525'),
(84,'URSS',945,402,62,23,11,'ussr'),(85,'Fédération des artistes',1002,402,18,34),
('85b','Fédération des artistes',1029,398,18,34),(86,'Yougoslavie',1071,385,35,20),
(87,'Espagne',1126,382,29,18),(88,'Roseraie du Luxembourg',1180,377,31,43,6,'octagon'),
(89,'Pavillon nº 89',1224,375,28,57),(94,'Ville de Paris',203,584,74,22),
(95,'Fontaine Roux-Spitz',420,571,18,18,6,'pool'),(96,'Éditions Morancé et Corcelet',454,568,20,31),
(97,'Société des architectes',520,568,25,20),(101,'Pavillon nº 101',589,554,44,50),
(103,'Pavillon nº 103',637,539,29,56),(106,'Pavillon du tourisme',833,541,24,47,23,'tourism'),
(110,'Pavillon nº 110',1098,546,38,32),(114,'Pavillon nº 114',1159,524,43,43,11,'octagon')]:
    cours(*row)
add('C','Porte de la Concorde',338.3,-155.3,25,25,20,'gate',-5.71,'A47212S')
add('H','Porte d’honneur',0,-184,33,6,12,'honour')
add('GP','Grand Palais',-99,-271,88,213,42,'palace',0,'A46143S')
add('GP','Grand Palais · transept',-172,-277,58,75,27,'palace')
# Permanent facade and end extents in the four-cap frame, see research/petit-palais.md
add('PP','Petit Palais',86.5,-269.2,83,129.5,26,'petit')
# crop (1610,990). Western extension towards Alma
for n,name,u,v,w,d in [(118,'Art en Alsace',150,532,39,16),(119,'Pavillon alsacien',204,546,34,37),
(120,'Village français',390,525,116,29),(122,'Pavillon nº 122',281,481,68,39),
(123,'Horticulture',586,509,128,36),(124,'Afrique du Nord',735,495,105,28),
(125,'Afrique occidentale française',845,476,47,34),(126,'Indochine',965,467,56,41),
(127,'Pavillon colonial',892,422,113,26),(128,'Pavillon nº 128',480,515,41,29),
(131,'Pavillon nº 131',155,466,83,12),(59,'Galerie du quai',291,128,117,16),
(59,'Galerie du quai',543,104,282,16),(59,'Galerie du quai',865,69,286,16),
(59,'Galerie du quai',1200,34,273,16),(60,'Pavillon du quai',163,155,72,32)]:
    add(n,name,(-455-u)*.47,(410-v)*.47,w*.47,d*.47,6 if n==59 else 10,'gallery' if n==59 else 'hall',-5.71,'A48011' if n==120 else '')
# Many plots have been measured anew since, so this only shows what the plan alone gives and writes nothing.
if __name__ == '__main__':
    print(json.dumps(places,ensure_ascii=False,indent=1))
