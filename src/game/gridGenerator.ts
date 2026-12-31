import { BonusModule, Direction, FloorState, TileData, TileShape, TuningPuzzle } from './types';

// Base openings (rotation = 0) using [North=0, East=1, South=2, West=3]
export const BASE_OPENINGS: Record<TileShape, Direction[]> = {
  straight: [0, 2], // vertical │
  corner: [0, 1],   // North + East └
  tee: [0, 1, 2],   // North + East + South ├
  cross: [0, 1, 2, 3],
  end: [0],
};

export function getOpenings(shape: TileShape, rotation: number): Direction[] {
  const r = ((rotation % 4) + 4) % 4;
  return BASE_OPENINGS[shape].map((d) => ((d + r) % 4) as Direction);
}

const DIR_DELTA: Record<Direction, { dr: number; dc: number; opp: Direction }> = {
  0: { dr: -1, dc: 0, opp: 2 }, // North
  1: { dr: 0, dc: 1, opp: 3 },  // East
  2: { dr: 1, dc: 0, opp: 0 },  // South
  3: { dr: 0, dc: -1, opp: 1 }, // West
};

function findValidRotation(shape: TileShape, requiredDirs: Direction[]): number {
  for (let rot = 0; rot < 4; rot++) {
    const ops = getOpenings(shape, rot);
    if (requiredDirs.every((d) => ops.includes(d))) {
      return rot;
    }
  }
  return 0;
}

function chooseShapeForDirs(dirs: Direction[], allowTee: boolean): TileShape {
  const unique = Array.from(new Set(dirs));
  if (unique.length === 1) return 'straight';
  if (unique.length === 2) {
    const [a, b] = unique;
    const isStraight = Math.abs(a - b) === 2;
    if (isStraight) {
      return allowTee && Math.random() < 0.25 ? 'tee' : 'straight';
    }
    return allowTee && Math.random() < 0.28 ? 'tee' : 'corner';
  }
  if (unique.length === 3) return 'tee';
  return 'cross';
}

export function generateFloor(floor: number): FloorState {
  const gridSize = 4;
  const sourceCol = Math.floor(Math.random() * gridSize);
  const outputCol = Math.floor(Math.random() * gridSize);

  // Build guaranteed winding path from bottom (row=gridSize-1, sourceCol) to top (row=0, outputCol)
  const path: Array<{ row: number; col: number }> = [];
  const visited = new Set<string>();
  const key = (r: number, c: number) => `${r},${c}`;

  let r = gridSize - 1;
  let c = sourceCol;
  path.push({ row: r, col: c });
  visited.add(key(r, c));

  // Random walk moving mostly up/sideways until reaching row 0
  let safety = 0;
  while (r > 0 && safety < 40) {
    safety++;
    const candidates: Array<{ nr: number; nc: number; weight: number }> = [];
    // Move up
    if (!visited.has(key(r - 1, c))) {
      candidates.push({ nr: r - 1, nc: c, weight: floor <= 2 ? 3 : 2 });
    }
    // Move left
    if (c > 0 && !visited.has(key(r, c - 1))) {
      candidates.push({ nr: r, nc: c - 1, weight: floor >= 2 ? 2.6 : 1.4 });
    }
    // Move right
    if (c < gridSize - 1 && !visited.has(key(r, c + 1))) {
      candidates.push({ nr: r, nc: c + 1, weight: floor >= 2 ? 2.6 : 1.4 });
    }

    if (candidates.length === 0) break;
    const totalWeight = candidates.reduce((s, x) => s + x.weight, 0);
    let pick = Math.random() * totalWeight;
    let chosen = candidates[0];
    for (const cand of candidates) {
      pick -= cand.weight;
      if (pick <= 0) {
        chosen = cand;
        break;
      }
    }
    r = chosen.nr;
    c = chosen.nc;
    path.push({ row: r, col: c });
    visited.add(key(r, c));
  }

  // Ensure final cell at row 0 reaches outputCol horizontally
  while (c !== outputCol) {
    c += outputCol > c ? 1 : -1;
    if (!visited.has(key(0, c))) {
      path.push({ row: 0, col: c });
      visited.add(key(0, c));
    } else {
      break;
    }
  }

  // If the walk stopped before reaching (0, outputCol), force direct top column connection
  const finalOutputCol = path[path.length - 1].col;

  // Map required directions for every cell along the guaranteed path
  const reqDirsMap = new Map<string, Direction[]>();
  for (let i = 0; i < path.length; i++) {
    const curr = path[i];
    const dirs: Direction[] = [];
    if (i === 0) {
      dirs.push(2); // connects to bottom Source port
    } else {
      const prev = path[i - 1];
      dirs.push(deltaToDir(prev.row - curr.row, prev.col - curr.col));
    }
    if (i === path.length - 1) {
      dirs.push(0); // connects to top Output antenna port
    } else {
      const next = path[i + 1];
      dirs.push(deltaToDir(next.row - curr.row, next.col - curr.col));
    }
    reqDirsMap.set(key(curr.row, curr.col), dirs);
  }

  // Build tiles
  const tiles: TileData[] = [];
  let idCounter = floor * 100;

  // Assign tactical bonus modules: 1 Battery, 1 Cooler, 1 Amp (mix of on-path and side branch!)
  const allCoords: Array<{ row: number; col: number }> = [];
  for (let rr = 0; rr < gridSize; rr++) {
    for (let cc = 0; cc < gridSize; cc++) {
      allCoords.push({ row: rr, col: cc });
    }
  }
  const bonusPool: BonusModule[] =
    floor === 1 ? ['battery', 'cooler', 'amp'] : ['battery', 'cooler', 'amp'];
  const bonusMap = new Map<string, BonusModule>();

  // Put 1-2 bonuses on the main path and 1 on an off-path/random tile for risk-reward routing
  const shuffledPath = [...path].slice(1, -1).sort(() => Math.random() - 0.5);
  const offPath = allCoords
    .filter((pt) => !visited.has(key(pt.row, pt.col)))
    .sort(() => Math.random() - 0.5);

  bonusPool.forEach((mod, idx) => {
    if (idx < 2 && shuffledPath[idx]) {
      bonusMap.set(key(shuffledPath[idx].row, shuffledPath[idx].col), mod);
    } else if (offPath[0]) {
      bonusMap.set(key(offPath[0].row, offPath[0].col), mod);
      offPath.shift();
    } else if (shuffledPath[idx]) {
      bonusMap.set(key(shuffledPath[idx].row, shuffledPath[idx].col), mod);
    }
  });

  for (let rr = 0; rr < gridSize; rr++) {
    for (let cc = 0; cc < gridSize; cc++) {
      const k = key(rr, cc);
      const reqDirs = reqDirsMap.get(k);
      let shape: TileShape;
      let solvedRot = 0;

      if (reqDirs) {
        shape = chooseShapeForDirs(reqDirs, floor >= 2);
        solvedRot = findValidRotation(shape, reqDirs);
      } else {
        const roll = Math.random();
        if (roll < 0.36) shape = 'corner';
        else if (roll < 0.66) shape = 'straight';
        else if (roll < 0.92) shape = 'tee';
        else shape = 'cross';
        solvedRot = Math.floor(Math.random() * 4);
      }

      // Scramble rotation so puzzle is fun and never pre-solved
      let rot = solvedRot;
      if (shape !== 'cross') {
        const scrambleChance = floor === 1 ? 0.58 : 0.78;
        if (reqDirs && Math.random() < scrambleChance) {
          const offset = 1 + Math.floor(Math.random() * (shape === 'straight' ? 1 : 3));
          rot = (solvedRot + offset) % 4;
        } else if (!reqDirs) {
          rot = Math.floor(Math.random() * 4);
        }
      }

      tiles.push({
        id: ++idCounter,
        row: rr,
        col: cc,
        shape,
        rotation: rot,
        visualAngle: rot * 90,
        locked: false,
        bonus: bonusMap.get(k) || 'none',
        sparkTimer: 0,
        energized: false,
        bonusTriggered: false,
      });
    }
  }

  // Ensure floor does NOT start already solved
  let state: FloorState = {
    floor,
    gridSize,
    tiles,
    sourceCol,
    outputCol: finalOutputCol,
    isCompletePath: false,
    connectedBonusCount: 0,
    activeBandwidth: 0,
    timeInFloor: 0,
  };

  state = evaluateSignalFlow(state).state;
  if (state.isCompletePath) {
    // Rotate one middle path tile by 90 degrees so the player always has an action to take
    const mid = path[Math.floor(path.length / 2)];
    const tile = state.tiles.find((t) => t.row === mid.row && t.col === mid.col);
    if (tile && tile.shape !== 'cross') {
      tile.rotation = (tile.rotation + 1) % 4;
      tile.visualAngle = tile.rotation * 90;
      state = evaluateSignalFlow(state).state;
    }
  }

  return state;
}

function deltaToDir(dr: number, dc: number): Direction {
  if (dr === -1) return 0;
  if (dc === 1) return 1;
  if (dr === 1) return 2;
  return 3;
}

export interface FlowResult {
  state: FloorState;
  newlyTriggeredBonuses: Array<{ tile: TileData; bonus: BonusModule }>;
  justCompletedPath: boolean;
}

export function evaluateSignalFlow(prev: FloorState): FlowResult {
  const { gridSize, sourceCol, outputCol } = prev;
  const tiles = prev.tiles.map((t) => ({ ...t, energized: false }));

  const getTile = (r: number, c: number): TileData | undefined => {
    if (r < 0 || c < 0 || r >= gridSize || c >= gridSize) return undefined;
    return tiles[r * gridSize + c];
  };

  const queue: TileData[] = [];
  const startTile = getTile(gridSize - 1, sourceCol);

  // Source enters from bottom (South = 2)
  if (startTile && getOpenings(startTile.shape, startTile.rotation).includes(2) && startTile.sparkTimer <= 0) {
    startTile.energized = true;
    queue.push(startTile);
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const openings = getOpenings(curr.shape, curr.rotation);
    for (const dir of openings) {
      const { dr, dc, opp } = DIR_DELTA[dir];
      const neighbor = getTile(curr.row + dr, curr.col + dc);
      if (!neighbor || neighbor.energized || neighbor.sparkTimer > 0) continue;
      if (getOpenings(neighbor.shape, neighbor.rotation).includes(opp)) {
        neighbor.energized = true;
        queue.push(neighbor);
      }
    }
  }

  const outputTile = getTile(0, outputCol);
  const isCompletePath = Boolean(
    outputTile &&
      outputTile.energized &&
      getOpenings(outputTile.shape, outputTile.rotation).includes(0)
  );

  const newlyTriggeredBonuses: Array<{ tile: TileData; bonus: BonusModule }> = [];
  let connectedBonusCount = 0;

  for (const tile of tiles) {
    if (tile.energized && tile.bonus !== 'none') {
      connectedBonusCount++;
      if (!tile.bonusTriggered) {
        tile.bonusTriggered = true;
        newlyTriggeredBonuses.push({ tile, bonus: tile.bonus });
      }
    }
  }

  const energizedCount = tiles.filter((t) => t.energized).length;
  const ampConnected = tiles.some((t) => t.energized && t.bonus === 'amp');
  const activeBandwidth =
    energizedCount === 0
      ? 0
      : Math.round(
          (energizedCount * 18 + (isCompletePath ? 120 : 0)) * (ampConnected ? 1.5 : 1)
        );

  return {
    state: {
      ...prev,
      tiles,
      isCompletePath,
      connectedBonusCount,
      activeBandwidth,
    },
    newlyTriggeredBonuses,
    justCompletedPath: !prev.isCompletePath && isCompletePath,
  };
}

export function createTuningPuzzle(floor: number, toleranceBonus: number): TuningPuzzle {
  const targetFreq = Number((1.6 + Math.random() * 2.6).toFixed(2));
  const needsPhase = floor >= 3;
  const targetPhase = needsPhase ? Math.round(15 + Math.random() * 70) : 50;
  const baseTolerance = Math.max(0.11, 0.24 - (floor - 1) * 0.01);
  return {
    targetFreq,
    targetPhase,
    needsPhase,
    tolerance: baseTolerance + toleranceBonus,
  };
}
