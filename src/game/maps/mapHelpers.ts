/**
 * ============================================================================
 * MAP BUILDER & PATROL ARROW HELPERS
 * ============================================================================
 * Lightweight architectural graph construction utilities shared by all 3
 * orthogonal Break the Safe facility maps.
 */

import { BoardNode } from '../types';

export interface MapBuilder {
  nodes: BoardNode[];
  add: (node: Omit<BoardNode, 'neighbors'>) => void;
  link: (aId: string, bId: string) => void;
}

export function createMapBuilder(): MapBuilder {
  const nodes: BoardNode[] = [];
  const byId = new Map<string, BoardNode>();

  const add = (raw: Omit<BoardNode, 'neighbors'>) => {
    if (byId.has(raw.id)) {
      throw new Error(`Duplicate map node ID: ${raw.id}`);
    }
    const node: BoardNode = { ...raw, neighbors: [] };
    nodes.push(node);
    byId.set(node.id, node);
  };

  const link = (aId: string, bId: string) => {
    const a = byId.get(aId);
    const b = byId.get(bId);
    if (!a || !b) {
      throw new Error(`Invalid map link: ${aId} <-> ${bId}`);
    }
    if (!a.neighbors.includes(bId)) a.neighbors.push(bId);
    if (!b.neighbors.includes(aId)) b.neighbors.push(aId);
  };

  return { nodes, add, link };
}

/**
 * Computes directional (dx, dz) patrol arrow vectors for every tile along
 * guardPatrolPath and dogPatrolPath, validating that each consecutive step
 * is linked in the map graph.
 */
export function assignPatrolArrows(
  nodes: BoardNode[],
  guardPatrolPath: string[],
  dogPatrolPath: string[],
): void {
  const byId = new Map<string, BoardNode>();
  for (const n of nodes) byId.set(n.id, n);

  const annotate = (path: string[], unit: 'guard' | 'dog') => {
    for (let i = 0; i < path.length; i++) {
      const curId = path[i];
      const nextId = path[(i + 1) % path.length];
      const cur = byId.get(curId);
      const next = byId.get(nextId);
      if (!cur || !next) {
        throw new Error(`${unit} patrol references missing node: ${curId} -> ${nextId}`);
      }
      if (!cur.neighbors.includes(nextId)) {
        throw new Error(`${unit} patrol step ${i} (${curId} -> ${nextId}) is not linked!`);
      }
      const dx = Math.sign(next.x - cur.x);
      const dz = Math.sign(next.z - cur.z);
      if (unit === 'guard') {
        cur.guardArrowDir = [dx, dz];
      } else {
        cur.dogArrowDir = [dx, dz];
      }
    }
  };

  annotate(guardPatrolPath, 'guard');
  annotate(dogPatrolPath, 'dog');
}
