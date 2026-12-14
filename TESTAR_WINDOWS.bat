@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale Node.js para executar os testes. & exit /b 1)
node test_core.js || exit /b 1
node test_brain.js || exit /b 1
node test_learning.js || exit /b 1
node test_recipes.js || exit /b 1
node test_worker.js || exit /b 1
node test_transport.js || exit /b 1
node test_audit_physics.js || exit /b 1
node test_perception.js || exit /b 1
node test_world_physics.js || exit /b 1
node test_forces.js || exit /b 1
node test_tools.js || exit /b 1
node test_combinations.js || exit /b 1
node test_sequences.js || exit /b 1
node test_genomes.js || exit /b 1
node test_materials.js || exit /b 1
node test_links.js || exit /b 1
node test_structures.js || exit /b 1
node test_motors.js || exit /b 1
node test_motor_evolution.js || exit /b 1
node test_room_graph.js || exit /b 1
node test_explore.js || exit /b 1
node test_regions_memory.js || exit /b 1
node test_hull_zones.js || exit /b 1
node test_visual_profile.js || exit /b 1
node test_replay.js || exit /b 1
node test_recall.js || exit /b 1
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -m unittest test_integration.py test_desktop.py test_native.py test_cognitive_store.py
) else (
  python -m unittest test_integration.py test_desktop.py test_native.py test_cognitive_store.py
)
exit /b %errorlevel%
