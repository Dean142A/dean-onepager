// The walk through the house. `p` is the scroll progress (0–1) at which the camera
// rests at that stop; `pos` is where the camera stands and `look` what it faces.
// The room runs from the front wall at z=0 back to z=-16, between x=-5 and x=5.
export const STOPS = [
  { id: 'outside', p: 0.0, pos: [-3.4, 1.7, 10.5], look: [-3.4, 1.85, 0] },
  { id: 'door', p: 0.1, pos: [0, 1.6, 3.4], look: [0, 1.45, 0] },
  { id: 'threshold', p: 0.19, pos: [0, 1.6, 0.4], look: [0, 1.55, -5] },
  { id: 'welcome', p: 0.27, pos: [0, 1.65, -2.2], look: [0, 1.55, -9] },
  { id: 'brand', p: 0.38, pos: [-1.6, 1.65, -4.5], look: [-5, 1.7, -4.5], wall: true },
  { id: 'interfaces', p: 0.5, pos: [1.6, 1.5, -4.5], look: [5, 1.2, -4.5], wall: true },
  { id: 'hosting', p: 0.62, pos: [-1.6, 1.6, -9.5], look: [-5, 1.45, -9.5], wall: true },
  { id: 'about', p: 0.74, pos: [1.6, 1.6, -9.5], look: [5, 1.55, -9.5], wall: true },
  { id: 'process', p: 0.86, pos: [0, 1.65, -8.3], look: [0, 1.35, -12.2] },
  { id: 'contact', p: 1.0, pos: [0, 1.65, -14], look: [0, 1.75, -16] },
]

export const INDIGO = '#6F00FF'
