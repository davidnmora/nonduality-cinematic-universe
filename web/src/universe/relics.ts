/** Pedestals at the edge of the world, each for an artefact once it has been found. */
import { CylinderGeometry, Group, Vector3, type Mesh, type PerspectiveCamera } from 'three';
import { artefact } from './artefact';
import { cutout, discard, plate, tint } from './cutout';
import { GOLD, PAINT, PAPER } from './look';
import { QUESTIONS, type QuestionId } from './questions';

const SPOTS: Record<QuestionId, Vector3> = { enlightenment: new Vector3(-7, -5, 19.5), self: new Vector3(-13.5, -5.4, 20), awake: new Vector3(-19.5, -6.5, 20.3) };

export class Relics {
  readonly group = new Group();
  private found = new Map<QuestionId, { group: Group; thing: Group; sign: Mesh | null }>();

  show(ids: QuestionId[]) {
    for (const id of ids) if (!this.found.has(id)) this.raise(id);
  }

  private raise(id: QuestionId) {
    const group = new Group();
    const { group: thing, glow, open } = artefact(id);
    glow(0.4);
    open(0);
    const holder = new Group().add(thing);
    holder.scale.setScalar(0.42);
    holder.position.y = 4.3;
    const column = cutout([
      tint(new CylinderGeometry(2.3, 1.2, 1.3, 28).translate(0, -0.65, 0), PAINT.open.clone().multiplyScalar(0.7)),
      tint(new CylinderGeometry(1.15, 1.25, 0.35, 28).translate(0, 0.18, 0), PAPER, 0.3),
      tint(new CylinderGeometry(0.75, 0.85, 1.9, 20).translate(0, 1.3, 0), PAPER.clone().multiplyScalar(0.92), 0.5),
      tint(new CylinderGeometry(1.2, 0.95, 0.35, 28).translate(0, 2.42, 0), GOLD, 0.2),
    ]);
    group.add(column, holder);
    group.position.copy(SPOTS[id]);
    this.group.add(group);
    const entry = { group, thing, sign: null as Mesh | null };
    this.found.set(id, entry);
    void plate(QUESTIONS.find((q) => q.id === id)!.artefact, GOLD, 0.85, [4, 9]).then((sign) => {
      if (entry.sign) return discard(sign);
      sign.position.set(0, -2.1, 1);
      entry.sign = sign;
      group.add(sign);
    });
  }

  update(now: number) {
    for (const { thing } of this.found.values()) thing.rotation.y = Math.sin(now * 0.4) * 0.6;
  }

  /** The artefact under a point on the screen. */
  pick(x: number, y: number, camera: PerspectiveCamera, size: { width: number; height: number }): QuestionId | null {
    const unit = size.height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    for (const [id, { group }] of this.found) {
      const v = group.position.clone().add(new Vector3(0, 3.4, 0));
      const r = (2.4 * unit) / v.distanceTo(camera.position);
      v.project(camera);
      if (v.z < 1 && Math.hypot((v.x * 0.5 + 0.5) * size.width - x, (0.5 - v.y * 0.5) * size.height - y) < Math.max(22, r)) return id;
    }
    return null;
  }
}
