import * as THREE from 'three';
import { createArchitecture } from '../scene/ChamberArchitecture.js';
import { MODELS_PART_1 } from './modelsPart1.js';
import { MODELS_PART_2 } from './modelsPart2.js';

export const ALL_SIMULATION_MODELS = [...MODELS_PART_1, ...MODELS_PART_2];

/**
 * Manages the interactive 3D Mathematical Simulation Laboratory stage:
 * holographic base axes, model lifecycle, parameter state, and per-frame evaluation.
 */
export function createSimulationLab(scene) {
  const labGroup = new THREE.Group();
  labGroup.name = 'SimulationLabStage';
  labGroup.visible = false;
  scene.add(labGroup);
  const architecture = createArchitecture('mathlab');
  labGroup.add(architecture.group);

  // Subtle holographic stage base ring + Cartesian coordinate triad
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.025, 10, 80),
    new THREE.MeshBasicMaterial({
      color: '#4df0ff',
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -1.65;
  labGroup.add(baseRing);

  const gridHelper = new THREE.GridHelper(6.8, 18, '#2ea4ff', '#16355e');
  gridHelper.position.y = -1.65;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.42;
  labGroup.add(gridHelper);

  const axisPts = [
    new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(2.6, 0, 0),
    new THREE.Vector3(0, -1.65, 0), new THREE.Vector3(0, 2.2, 0),
    new THREE.Vector3(0, 0, -2.6), new THREE.Vector3(0, 0, 2.6)
  ];
  const axes = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(axisPts),
    new THREE.LineBasicMaterial({ color: '#456d96', transparent: true, opacity: 0.42 })
  );
  labGroup.add(axes);

  const modelContainer = new THREE.Group();
  // Shift stage slightly left on wide screens so the right control drawer never occludes it
  modelContainer.position.set(-0.9, 0.15, 0);
  labGroup.add(modelContainer);
  baseRing.position.x = -0.9;
  gridHelper.position.x = -0.9;
  axes.position.x = -0.9;

  let currentModel = ALL_SIMULATION_MODELS[0];
  let currentParams = {};
  let activeInstance = null;
  let simTime = 0;

  function clearContainer() {
    modelContainer.rotation.set(0, 0, 0);
    while (modelContainer.children.length > 0) {
      const child = modelContainer.children.pop();
      child.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
          else obj.material.dispose?.();
        }
      });
    }
  }

  function rebuild() {
    clearContainer();
    simTime = 0;
    activeInstance = currentModel.create(modelContainer, currentParams);
  }

  function selectModel(modelId) {
    const found = ALL_SIMULATION_MODELS.find((m) => m.id === modelId) || ALL_SIMULATION_MODELS[0];
    currentModel = found;
    currentParams = {};
    found.params.forEach((p) => {
      currentParams[p.key] = p.value;
    });
    rebuild();
    return { model: currentModel, params: currentParams };
  }

  function setParam(key, value) {
    currentParams[key] = Number(value);
    rebuild();
  }

  function resetSimulation() {
    rebuild();
  }

  function setVisible(visible) {
    labGroup.visible = visible;
    if (visible && !activeInstance) {
      selectModel(currentModel.id);
    }
  }

  function update(dt) {
    if (!labGroup.visible || !activeInstance) return '';
    simTime += dt;
    architecture.update(simTime);
    baseRing.rotation.z += dt * 0.18;
    return activeInstance.update(simTime, dt) || '';
  }

  return {
    models: ALL_SIMULATION_MODELS,
    getTime: () => simTime,
    getRange: () => activeInstance?.range,
    getCurrentModel: () => currentModel,
    getCurrentParams: () => currentParams,
    selectModel,
    setParam,
    resetSimulation,
    setVisible,
    update
  };
}
