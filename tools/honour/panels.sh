# honour-trades was cut again on 23 December from a sharper print: see trades_print.py.
# How the three carvings of the main gate were made, 22 December 2026. Run it in an empty folder with
# PLATES=(folder of the 2,000 pixel museum plates), P37=(page 37 of the CNAM volume, plate III-5) and KLEIN set.
# About 25 minutes, nearly all of it paint.py, which needs 7 GB.
D=$(cd "$(dirname "$0")" && pwd); S=$D/../sculpture
python $D/flat_trades.py; python $D/flat_others.py
python -c "import cv2,numpy as np
cv2.imwrite('all.png',np.full((704,1392),255,'u1'));cv2.imwrite('all7.png',np.full((544,1536),255,'u1'));cv2.imwrite('trades.png',cv2.resize(cv2.imread('trades.png'),(1392,704)))"
STR=.62 python $S/paint.py tr.png "Sharp museum photograph, taken straight on, of a pale grey stone relief from 1925, French Art Deco, carved in low relief on a flat dark ground. A frieze of five craftsmen in a row, their heads turned to the left. The first, in a short apron, bends his arms over a block. Behind him long wavy flames rise. The second lifts his left arm across his forehead and holds a long straight rod. The third and fourth wear long plain aprons, their arms hang down. The fifth stretches both arms out to the left and rests them on a pair of tall tongs with a ring below. Simple rounded forms, crisp clean chiselled edges, clear hands, plain faces in profile. Soft light from the upper left." trades.png --mask all.png --size 1392,704 --seed 3
STR=.66 python $S/paint.py da.png "Sharp museum photograph, taken straight on, of a pale grey stone relief from 1925, French Art Deco, carved in low relief on a flat dark ground. On the left three strong men stand close together, turned to the left, and stretch their arms out to a bar that they push; a round ball lies at their feet. In the middle two women in long plain skirts walk to the left, each with one arm raised over her head to hold the full round bundle that she carries on her shoulder. On the right a man leans over a block and a table, before him a huge smooth sack, and logs, a mallet and round pots on the ground. Simple rounded forms, crisp clean chiselled edges, clear hands, plain faces. Soft light from the upper left." dance.png --mask all.png --size 1392,704 --seed 3
STR=.66 python $S/paint.py se.png "Sharp museum photograph, taken straight on, of a pale stone relief from 1925, French Art Deco, carved in low relief on a flat dark ground. A frieze of seven upright figures side by side. From the left: a man in a work apron at a table with his arms down, a man in a smock turned to the right with his forearms stretched out over a bench, three slender women in long narrow dresses turned to the left, each with one bent arm holding a small object forward, a man in a long smock bent over a small stand, and a woman in a long dress who raises her arm to the right beside a tall block. Simple rounded forms, crisp clean chiselled edges, clear hands, plain faces in profile. Soft light from the front." seven.png --mask all7.png --size 1536,544 --seed 3
# The first man's hand came out as a bird. A fist with a thin rod was sketched over it by hand and only that
# corner, 0 to 154 pixels, drawn again at STR=.7. That sketch is not kept, so this copy skips the step.
cp tr.png tr2.png
# Heads come out a tenth to a third too big: compare with outline.py, then set each to the plate.
python $D/heads.py tr2.png tr3.png "148,7,280,110>194,19,280,108;530,7,622,112>540,16,619,108;718,9,804,107>724,17,797,99;913,17,1011,112>914,25,1006,107;1255,3,1348,97>1270,11,1346,94"
python $D/heads.py da.png da2.png "143,25,235,133>148,37,230,129;303,26,396,133>309,40,384,127;1210,39,1327,148>1219,47,1322,146"
python $D/normals.py tr3.png nt3.npy; python $D/normals.py da2.png nd2.npy; python $D/normals.py se.png ns.npy
python $D/heights.py nt3.npy tr3.png ht.npz 3.5 165 573:252,591:341,945:275,332:334,722:452,864:591,939:588,542:694 "818,38,896,120;1028,6,1246,97;402,205,472,287;1048,180,1104,382;15,85,42,145;15,175,64,372;64,310,125,372" "692,60,662,205,12" 0,0,1392,704 "165,90,193,90,193,116,165,116"
python $D/heights.py nd2.npy da2.png hd.npz 3.5 135 1180:503,1239:467,229:319,641:610,1283:374 "0,0,1392,13;0,0,9,704;1070,65,1120,112" "" 10,22,1382,692
python $D/heights.py ns.npy se.png hs.npz 5 150 577:380 "0,14,1536,20;600,325,720,360;880,100,920,140;625,30,670,65" "" 8,20,1528,540 "428,106,452,106,480,150,464,164,428,132;640,117,686,150,684,179,652,177,637,152;846,150,866,145,878,176,866,184,858,180;1436,12,1502,12,1502,72,1436,72;0,0,38,0,38,34,0,34;1046,508,1092,508,1092,544,1046,544;1466,126,1526,126,1526,192,1466,192"
python $S/panel.py ht.npz honour-trades --faces 36000 --far 4500 --map 1536 --back .01
python $S/panel.py hd.npz honour-dance --faces 36000 --far 4500 --map 1536 --back .01
python $S/panel.py hs.npz honour-seven --faces 36000 --far 4500 --map 2048 --back .01
# 28 December: the craftsmen's shade map was lifted once (to the power .55), because its lines read as black outlines,
# and all three got a wash: PLATES=... python $D/tone.py
