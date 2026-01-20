import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import cuboneModelUrl from "../assets/Cubone.glb";
import zombieModelUrl from "../assets/Zombie.glb";

export interface Vector2 { x: number; y: number; }
export interface GridPosition { row: number; col: number; }
export const GRID_SIZE = 8;
export const TILE_SIZE = 1;
export const GRID_OFFSET = (GRID_SIZE * TILE_SIZE) / 2;

function gridToWorld(gridPos: GridPosition): { x: number; z: number } {
  return { x: gridPos.col * TILE_SIZE - GRID_OFFSET + TILE_SIZE / 2, z: gridPos.row * TILE_SIZE - GRID_OFFSET + TILE_SIZE / 2 };
}

export class Zombie {
  mesh: THREE.Group;
  gridPosition: GridPosition;
  targetPosition: THREE.Vector3 | null = null;
  moveSpeed: number = 4;
  isMoving: boolean = false;
  private targetRotation: number = 0;

  constructor(scene: THREE.Scene, startPosition: GridPosition) {
    this.gridPosition = { ...startPosition };
    this.mesh = new THREE.Group();
    const worldPos = gridToWorld(startPosition);
    this.mesh.position.set(worldPos.x, 0, worldPos.z);
    scene.add(this.mesh);
    this.loadModel();
  }

  private loadModel(): void {
    const loader = new GLTFLoader();
    loader.load(
      zombieModelUrl,
      (gltf) => {
        const model = gltf.scene;
        model.scale.set(0.16, 0.16, 0.16);
        model.rotation.y = Math.PI;
        model.position.y = 0;
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        this.mesh.add(model);
      },
      undefined,
      (error) => {
        console.error("Error loading Zombie model:", error);
        const geometry = new THREE.BoxGeometry(0.4, 0.6, 0.4);
        const material = new THREE.MeshStandardMaterial({ color: 0x556b2f });
        const cube = new THREE.Mesh(geometry, material);
        cube.position.y = 0.3;
        cube.castShadow = true;
        this.mesh.add(cube);
      }
    );
  }

  moveTowards(playerPos: GridPosition): void {
    if (this.isMoving) return;
    const rowDiff = playerPos.row - this.gridPosition.row;
    const colDiff = playerPos.col - this.gridPosition.col;
    let direction: GridPosition = { row: 0, col: 0 };
    if (Math.abs(rowDiff) > Math.abs(colDiff)) {
      direction.row = rowDiff > 0 ? 1 : -1;
    } else if (colDiff !== 0) {
      direction.col = colDiff > 0 ? 1 : -1;
    } else if (rowDiff !== 0) {
      direction.row = rowDiff > 0 ? 1 : -1;
    }
    if (direction.row === 0 && direction.col === 0) return;
    const newRow = this.gridPosition.row + direction.row;
    const newCol = this.gridPosition.col + direction.col;
    if (newRow < 0 || newRow >= GRID_SIZE || newCol < 0 || newCol >= GRID_SIZE) return;
    this.gridPosition.row = newRow;
    this.gridPosition.col = newCol;
    const worldPos = gridToWorld(this.gridPosition);
    this.targetPosition = new THREE.Vector3(worldPos.x, 0, worldPos.z);
    this.isMoving = true;
    this.targetRotation = Math.atan2(-direction.col, -direction.row);
  }

  update(deltaTime: number): void {
    const rotationSpeed = 10;
    const currentRotation = this.mesh.rotation.y;
    let rotationDiff = this.targetRotation - currentRotation;
    while (rotationDiff > Math.PI) rotationDiff -= Math.PI * 2;
    while (rotationDiff < -Math.PI) rotationDiff += Math.PI * 2;
    this.mesh.rotation.y += rotationDiff * Math.min(1, rotationSpeed * deltaTime);
    if (!this.isMoving || !this.targetPosition) return;
    const currentPos = this.mesh.position;
    const dir = new THREE.Vector3().subVectors(this.targetPosition, currentPos).normalize();
    const distance = currentPos.distanceTo(this.targetPosition);
    const moveAmount = this.moveSpeed * deltaTime;
    if (distance <= moveAmount) {
      this.mesh.position.copy(this.targetPosition);
      this.isMoving = false;
      this.targetPosition = null;
    } else {
      this.mesh.position.add(dir.multiplyScalar(moveAmount));
    }
  }
}

export class Character {
  mesh: THREE.Group;
  gridPosition: GridPosition;
  targetPosition: THREE.Vector3 | null = null;
  moveSpeed: number = 5;
  isMoving: boolean = false;
  private targetRotation: number = 0;

  constructor(scene: THREE.Scene, startPosition: GridPosition) {
    this.gridPosition = { ...startPosition };
    this.mesh = new THREE.Group();
    const worldPos = gridToWorld(startPosition);
    this.mesh.position.set(worldPos.x, 0, worldPos.z);
    scene.add(this.mesh);
    this.loadCuboneModel();
  }

  private loadCuboneModel(): void {
    const loader = new GLTFLoader();
    loader.load(
      cuboneModelUrl,
      (gltf) => {
        const model = gltf.scene;
        model.scale.set(1.0, 1.0, 1.0);
        model.position.y = 0.5;
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        this.mesh.add(model);
      },
      undefined,
      (error) => {
        console.error("Error loading Cubone model:", error);
        const geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        const material = new THREE.MeshStandardMaterial({ color: 0xc4a052 });
        const cube = new THREE.Mesh(geometry, material);
        cube.position.y = 0.25;
        cube.castShadow = true;
        this.mesh.add(cube);
      }
    );
  }

  move(direction: GridPosition): boolean {
    if (this.isMoving) return false;
    const newRow = this.gridPosition.row + direction.row;
    const newCol = this.gridPosition.col + direction.col;
    if (newRow < 0 || newRow >= GRID_SIZE || newCol < 0 || newCol >= GRID_SIZE) return false;
    this.gridPosition.row = newRow;
    this.gridPosition.col = newCol;
    const worldPos = gridToWorld(this.gridPosition);
    this.targetPosition = new THREE.Vector3(worldPos.x, 0, worldPos.z);
    this.isMoving = true;
    this.targetRotation = Math.atan2(-direction.col, -direction.row);
    return true;
  }

  update(deltaTime: number): void {
    const rotationSpeed = 10;
    const currentRotation = this.mesh.rotation.y;
    let rotationDiff = this.targetRotation - currentRotation;
    while (rotationDiff > Math.PI) rotationDiff -= Math.PI * 2;
    while (rotationDiff < -Math.PI) rotationDiff += Math.PI * 2;
    this.mesh.rotation.y += rotationDiff * Math.min(1, rotationSpeed * deltaTime);
    if (!this.isMoving || !this.targetPosition) return;
    const currentPos = this.mesh.position;
    const dir = new THREE.Vector3().subVectors(this.targetPosition, currentPos).normalize();
    const distance = currentPos.distanceTo(this.targetPosition);
    const moveAmount = this.moveSpeed * deltaTime;
    if (distance <= moveAmount) {
      this.mesh.position.copy(this.targetPosition);
      this.isMoving = false;
      this.targetPosition = null;
    } else {
      this.mesh.position.add(dir.multiplyScalar(moveAmount));
    }
  }
}

export class Grid {
  group: THREE.Group;
  tiles: THREE.Mesh[][] = [];

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    this.createGrid();
    scene.add(this.group);
  }

  private createGrid(): void {
    const groundGeometry = new THREE.PlaneGeometry(GRID_SIZE * TILE_SIZE, GRID_SIZE * TILE_SIZE);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x3a5f3a, roughness: 0.9, metalness: 0.1 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);
    for (let row = 0; row < GRID_SIZE; row++) {
      this.tiles[row] = [];
      for (let col = 0; col < GRID_SIZE; col++) {
        const tile = this.createTile(row, col);
        this.tiles[row][col] = tile;
        this.group.add(tile);
      }
    }
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x2a4f2a, transparent: true, opacity: 0.6 });
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pts1 = [new THREE.Vector3(-GRID_OFFSET, 0.01, i * TILE_SIZE - GRID_OFFSET), new THREE.Vector3(GRID_OFFSET, 0.01, i * TILE_SIZE - GRID_OFFSET)];
      this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts1), lineMaterial));
      const pts2 = [new THREE.Vector3(i * TILE_SIZE - GRID_OFFSET, 0.01, -GRID_OFFSET), new THREE.Vector3(i * TILE_SIZE - GRID_OFFSET, 0.01, GRID_OFFSET)];
      this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), lineMaterial));
    }
  }

  private createTile(row: number, col: number): THREE.Mesh {
    const geometry = new THREE.PlaneGeometry(TILE_SIZE * 0.95, TILE_SIZE * 0.95);
    const isLight = (row + col) % 2 === 0;
    const material = new THREE.MeshStandardMaterial({ color: isLight ? 0x4a6f4a : 0x3a5f3a, roughness: 0.9, metalness: 0.1, transparent: true, opacity: 0.8 });
    const tile = new THREE.Mesh(geometry, material);
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(col * TILE_SIZE - GRID_OFFSET + TILE_SIZE / 2, 0.005, row * TILE_SIZE - GRID_OFFSET + TILE_SIZE / 2);
    tile.receiveShadow = true;
    return tile;
  }
}

export class Game {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  grid: Grid;
  character: Character;
  zombies: Zombie[] = [];
  moveCount: number = 0;
  gameTime: number = 0;
  isPaused: boolean = false;
  isGameOver: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a2f1a);
    this.camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
    this.setupIsometricCamera();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.setupLighting();
    this.grid = new Grid(this.scene);
    this.character = new Character(this.scene, { row: 4, col: 4 });
    this.spawnZombie();
  }

  private setupIsometricCamera(): void {
    const distance = 10, angle = Math.PI / 4, height = 8;
    this.camera.position.set(distance * Math.cos(angle), height, distance * Math.sin(angle));
    this.camera.lookAt(0, 0, 0);
  }

  private setupLighting(): void {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.camera.left = -15;
    dirLight.shadow.camera.right = 15;
    dirLight.shadow.camera.top = 15;
    dirLight.shadow.camera.bottom = -15;
    this.scene.add(dirLight);
    this.scene.add(new THREE.HemisphereLight(0x87ceeb, 0x3a5f3a, 0.4));
  }

  spawnZombie(): void {
    const edges: GridPosition[] = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      edges.push({ row: 0, col: i });
      edges.push({ row: GRID_SIZE - 1, col: i });
      if (i > 0 && i < GRID_SIZE - 1) {
        edges.push({ row: i, col: 0 });
        edges.push({ row: i, col: GRID_SIZE - 1 });
      }
    }
    const spawnPos = edges[Math.floor(Math.random() * edges.length)];
    const zombie = new Zombie(this.scene, spawnPos);
    this.zombies.push(zombie);
  }

  onPlayerMove(): void {
    if (this.isGameOver) return;
    this.moveCount++;

    // Move all zombies towards player
    for (const zombie of this.zombies) {
      zombie.moveTowards(this.character.gridPosition);
    }

    // Check collision with zombies after they move
    for (const zombie of this.zombies) {
      if (zombie.gridPosition.row === this.character.gridPosition.row && zombie.gridPosition.col === this.character.gridPosition.col) {
        this.isGameOver = true;
        return;
      }
    }

    // Spawn zombie every 4 moves
    if (this.moveCount % 4 === 0) {
      this.spawnZombie();
    }
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  update(deltaTime: number): void {
    if (this.isPaused) return;
    this.gameTime += deltaTime;
    this.character.update(deltaTime);
    for (const zombie of this.zombies) {
      zombie.update(deltaTime);
    }
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
