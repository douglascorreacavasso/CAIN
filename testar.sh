#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
node test_core.js
node test_brain.js
node test_learning.js
node test_recipes.js
node test_worker.js
node test_transport.js
node test_audit_physics.js
node test_perception.js
node test_world_physics.js
node test_forces.js
node test_tools.js
node test_combinations.js
node test_sequences.js
node test_genomes.js
node test_materials.js
node test_links.js
node test_structures.js
node test_motors.js
node test_motor_evolution.js
node test_room_graph.js
node test_explore.js
node test_regions_memory.js
node test_hull_zones.js
node test_visual_profile.js
python3 -m unittest test_integration.py test_desktop.py test_native.py
