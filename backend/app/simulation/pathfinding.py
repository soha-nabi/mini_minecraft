"""Terrain-aware A* pathfinding and spatial helpers."""

from __future__ import annotations

from collections import deque
import heapq
from typing import Callable

from .tile import Tile

CARDINAL_DIRS: tuple[tuple[int, int], ...] = ((1, 0), (-1, 0), (0, 1), (0, -1))


def manhattan(a: tuple[int, int], b: tuple[int, int]) -> int:
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def get_neighbors(
    grid: list[list[Tile]],
    x: int,
    y: int,
    width: int,
    height: int,
    passable_only: bool = True,
) -> list[Tile]:
    neighbors: list[Tile] = []
    for dx, dy in CARDINAL_DIRS:
        nx, ny = x + dx, y + dy
        if 0 <= nx < width and 0 <= ny < height:
            tile = grid[ny][nx]
            if not passable_only or tile.passable:
                neighbors.append(tile)
    return neighbors


def is_adjacent_to_terrain(
    grid: list[list[Tile]],
    x: int,
    y: int,
    width: int,
    height: int,
    terrain: str,
) -> bool:
    for dx, dy in CARDINAL_DIRS:
        nx, ny = x + dx, y + dy
        if 0 <= nx < width and 0 <= ny < height and grid[ny][nx].terrain == terrain:
            return True
    return False


def find_path(
    grid: list[list[Tile]],
    width: int,
    height: int,
    start: tuple[int, int],
    goal: tuple[int, int],
    max_expansions: int = 512,
) -> list[tuple[int, int]]:
    """Compute a shortest passable path from start to goal using A*.

    Returns a list of coordinates excluding `start` and including `goal`,
    or an empty list if `start == goal` or no path exists.
    """
    if start == goal:
        return []
    gx, gy = goal
    if not (0 <= gx < width and 0 <= gy < height) or not grid[gy][gx].passable:
        return []

    frontier: list[tuple[float, int, tuple[int, int]]] = [(0.0, 0, start)]
    came_from: dict[tuple[int, int], tuple[int, int] | None] = {start: None}
    cost_so_far: dict[tuple[int, int], float] = {start: 0.0}
    counter = 0
    expansions = 0

    while frontier and expansions < max_expansions:
        _, _, current = heapq.heappop(frontier)
        expansions += 1
        if current == goal:
            break

        cx, cy = current
        for tile in get_neighbors(grid, cx, cy, width, height, passable_only=True):
            nxt = (tile.x, tile.y)
            new_cost = cost_so_far[current] + tile.move_cost()
            if nxt not in cost_so_far or new_cost < cost_so_far[nxt]:
                cost_so_far[nxt] = new_cost
                counter += 1
                priority = new_cost + manhattan(nxt, goal)
                heapq.heappush(frontier, (priority, counter, nxt))
                came_from[nxt] = current

    if goal not in came_from:
        return []

    path: list[tuple[int, int]] = []
    cur: tuple[int, int] | None = goal
    while cur is not None and cur != start:
        path.append(cur)
        cur = came_from[cur]
    path.reverse()
    return path


def find_nearest_tile(
    grid: list[list[Tile]],
    width: int,
    height: int,
    start: tuple[int, int],
    predicate: Callable[[Tile], bool],
    max_radius: int = 24,
) -> tuple[int, int] | None:
    """Breadth-first search over passable tiles for the closest tile matching predicate."""
    sx, sy = start
    if not (0 <= sx < width and 0 <= sy < height):
        return None

    queue: deque[tuple[int, int, int]] = deque([(sx, sy, 0)])
    visited: set[tuple[int, int]] = {(sx, sy)}

    while queue:
        cx, cy, dist = queue.popleft()
        tile = grid[cy][cx]
        if tile.passable and predicate(tile):
            return (cx, cy)
        if dist >= max_radius:
            continue
        for nxt in get_neighbors(grid, cx, cy, width, height, passable_only=True):
            pos = (nxt.x, nxt.y)
            if pos not in visited:
                visited.add(pos)
                queue.append((nxt.x, nxt.y, dist + 1))
    return None
