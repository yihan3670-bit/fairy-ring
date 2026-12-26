// Degrees per second. The pointer can approach the image without clicking.
export function ringInfluence(pointer, bounds) {
  if (!pointer?.active || !bounds || bounds.width <= 0 || bounds.height <= 0) return 0;
  const distance = Math.hypot(pointer.x - (bounds.left + bounds.width / 2), pointer.y - (bounds.top + bounds.height / 2));
  const radius = Math.min(bounds.width, bounds.height) * .43;
  const approach = 1 - Math.max(0, Math.min(1, (distance - radius) / 110));
  return approach * approach * (3 - 2 * approach);
}

export function advanceRingRotation(state, influence, dt, reduced = false) {
  if (reduced) return { angle: state.angle, velocity: 0 };
  const seconds = Math.max(0, Math.min(dt, 64)) / 1000;
  const target = Math.max(0, Math.min(1, influence)) * 10;
  const response = 1 - Math.exp(-seconds / (target > state.velocity ? .65 : .95));
  let velocity = state.velocity + (target - state.velocity) * response;
  if (target === 0 && velocity < .015) velocity = 0;
  return { angle: (state.angle + velocity * seconds) % 360, velocity };
}

// Waypoints contain cumulative path length and its running maximum y.
// Following that envelope keeps loops in the route in their story order.
export function storyLineLength(waypoints, edge) {
  if (!waypoints.length || edge < waypoints[0].maxY) return 0;
  const start = waypoints[0].length, last = waypoints.length - 1;
  if (edge >= waypoints[last].maxY) return waypoints[last].length - start;
  let low = 0, high = last;
  while (low + 1 < high) {
    const middle = (low + high) >> 1;
    if (waypoints[middle].maxY <= edge) low = middle;
    else high = middle;
  }
  const a = waypoints[low], b = waypoints[high];
  const fraction = (edge - a.maxY) / (b.maxY - a.maxY);
  return a.length + (b.length - a.length) * fraction - start;
}

// Travel always starts at the upper end, regardless of how the SVG was drawn.
export function buildStoryRoute(pointAtLength, totalLength, firstFrameY, steps = 512) {
  const reversed = pointAtLength(totalLength).y < pointAtLength(0).y;
  const pointAtTravel = travel => pointAtLength(reversed ? totalLength - travel : travel);
  let start = 0, beforeLength = 0, beforePoint = pointAtTravel(0);
  if (beforePoint.y < firstFrameY) {
    for (let i = 1; i <= steps; i++) {
      const length = totalLength * i / steps, point = pointAtTravel(length);
      if (point.y >= firstFrameY) {
        const fraction = Math.max(0, Math.min(1, (firstFrameY - beforePoint.y) / (point.y - beforePoint.y || 1)));
        start = beforeLength + (length - beforeLength) * fraction;
        break;
      }
      beforeLength = length; beforePoint = point;
    }
  }
  let maxY = pointAtTravel(start).y;
  const waypoints = [];
  for (let i = 0; i <= steps; i++) {
    const length = start + (totalLength - start) * i / steps;
    maxY = Math.max(maxY, pointAtTravel(length).y);
    waypoints.push({ length, maxY });
  }
  return { reversed, totalLength, start, waypoints };
}

export function storyStrokeSegment(route, drawn) {
  const length = Math.max(0, Math.min(route.totalLength - route.start, drawn));
  // A reversed SVG needs its native dash start to move backwards as it grows.
  // Its upper anchor stays fixed while the visible tip advances down the page.
  const nativeStart = route.reversed ? route.totalLength - route.start - length : route.start;
  return { length, nativeStart, offset: -nativeStart, dasharray: `${length} ${route.totalLength * 2}` };
}
