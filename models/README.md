# Drop real 3D models here
Put a binary glTF named after the platform id, e.g. `models/burke.glb`, `models/ohio.glb`, `models/fa18.glb`.
It replaces the hand-built model automatically (refresh the page). Platform ids:
nimitz ford ticonderoga burke zumwalt freedom independence avenger mk6 whidbey harpersferry sanantonio wasp america
losangeles seawolf virginia ohio fa18 ea18g f35c e2d p8a e6b mh60r mh60s cmv22 mv22 kc130 mq9 uh1y ah1z acv himars lav25

The bow must point toward +X after import; if a model faces another way, set `window.__MODEL_CFG = { burke: { rotY: 1.5708 } }` in index.html (rotY in radians, optional scale / waterY).
Only use models whose license allows it (CC0, CC-BY with credit, or your own/unit-provided files).
