PY=python; $PY join.py o/j.npz && $PY relief.py o/j.npz o/k.npz && $PY ../court/marble/stone.py o/k.npz o/s0.npz .128 && $PY ../shade.py o/s0.npz o/s.npz && $PY place.py o/s.npz o/p.npz; 
