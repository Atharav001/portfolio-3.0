import {tuning,buildup} from './snowroll/settings.js'
// Accumulate powder along local contours. When a turn steepens or moves
// out from underneath a deposit, release it back into the falling layer.
export function powder(state) {
  const deposits = new Map()
  function land(f, oldY) {
    if (f.vy < 0 || f.level === 3) return false
    for (const edge of state.surfaces.ledges) {
      const i = Math.floor(f.x - edge.x)
      if (i < 0 || i >= edge.width) continue
      const surface = edge.edge(i, f.y - edge.y, 12)
      if (!Number.isFinite(surface)) continue
      const pack = deposits.get(edge)
      const depth = pack?.[i]?.depth || 0
      const base = edge.y + surface - depth
      if (oldY > base + 1.5 || f.y < base) continue
      const slope =
        (edge.edge(i + 2, surface, 6) - edge.edge(i - 2, surface, 6)) / 4
      if (!Number.isFinite(slope) || Math.abs(slope) > 1.1) {
        f.vx += Math.sign(slope || 1) * 60
        return false
      }
      const cells = pack || new Array(edge.width)
      if (!pack) deposits.set(edge, cells)
      for (let k = Math.max(i - 5, 0); k < Math.min(edge.width, i + 6); k++) {
        const y = edge.edge(k, surface, 5)
        if (!Number.isFinite(y) || Math.abs(y - surface) > 5) continue
        const prev = cells[k]
        const d = prev && Math.abs(prev.y - y) < 5 ? prev.depth : 0
        cells[k] = {
          y,
          depth: Math.min(
            5.5*tuning.height/100,
            d + buildup()/(tuning.flakes/100||1)*(1.1 + f.level * 0.31) * (1 - Math.abs(k - i) / 6),
          ),
        }
      }
      return true
    }
    return false
  }
  function paint(dt, shed) {
    const ctx = state.far
    ctx.globalAlpha = 1
    ctx.fillStyle = '#eef8ff'
    for (const [edge, cells] of deposits) {
      if (
        !state.surfaces.ledges.includes(edge) ||
        cells.length !== edge.width
      ) {
        deposits.delete(edge)
        continue
      }
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i]
        if (!cell) continue
        const next = edge.edge(i, cell.y, 8)
        const steep =
          Math.abs(edge.edge(i + 2, next, 6) - edge.edge(i - 2, next, 6)) > 5
        const x = edge.x + i
        const brush =
          Math.hypot(x - state.pointer.x, edge.y + cell.y - state.pointer.y) <
          24
        if (!Number.isFinite(next) || steep || brush) {
          if (Math.random() < 0.22) shed(x, edge.y + cell.y, brush)
          cells[i] = null
          continue
        }
        cell.y = next
        cell.depth=Math.min(cell.depth,5.5*tuning.height/100)
        cell.depth -= dt * buildup() * (edge.key === 'tube' ? 0.17 : 0.045)
        if (cell.depth <= 0) {
          cells[i] = null
          continue
        }
        ctx.fillRect(
          Math.floor(x),
          edge.y + next - cell.depth,
          1,
          cell.depth + 0.55,
        )
      }
    }
  }
  function fill(){
    for(const edge of state.surfaces.ledges){
      const cells=new Array(edge.width)
      for(let i=0;i<cells.length;i++){
        const y=edge.edge(i,edge.width/2,edge.width/2)
        if(Number.isFinite(y))cells[i]={y,depth:5.5*tuning.height/100}
      }
      deposits.set(edge,cells)
    }
  }
  return {paint,land,fill,
    snapshot:()=>Array.from(deposits,([edge,cells])=>[edge,structuredClone(cells)]),
    restore(saved){deposits.clear();for(const [edge,cells] of saved)deposits.set(edge,cells)},
    clear: () => deposits.clear() }
}
