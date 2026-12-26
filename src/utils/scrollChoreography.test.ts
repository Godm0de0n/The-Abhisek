import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_ANCHORS,
  computeFocusScale,
  computeScrollProgress,
  computeStageChoreography,
  computeViewportScale,
  computeWorldSlotPosition,
  getActiveChapter,
  getActiveChapterFromScroll,
} from './scrollChoreography';

test('computeScrollProgress clamps safely and avoids divide-by-zero', () => {
  assert.equal(computeScrollProgress(0, 1000, 1000), 0);
  assert.equal(computeScrollProgress(-100, 4000, 1000), 0);
  assert.equal(computeScrollProgress(1500, 4000, 1000), 0.5);
  assert.equal(computeScrollProgress(5000, 4000, 1000), 1);
});

test('getActiveChapter resolves each chapter at its center', () => {
  for (const anchor of CHAPTER_ANCHORS) {
    assert.equal(getActiveChapter(anchor.center).id, anchor.id);
  }
});

test('computeViewportScale and computeWorldSlotPosition align DOM slots 1:1 with scrollY', () => {
  const scale = computeViewportScale(36, 10, 1440, 900);
  assert.ok(scale.worldHeight > 6 && scale.worldHeight < 7);
  assert.ok(Math.abs(scale.pxToWorld - scale.worldHeight / 900) < 1e-6);

  // Slot centered at viewport center (x=720, y=450) should sit at world (0,0,0)
  const centerPos = computeWorldSlotPosition(450, 720, 0, 1440, 900, scale);
  assert.ok(Math.abs(centerPos[0]) < 1e-5);
  assert.ok(Math.abs(centerPos[1]) < 1e-5);

  // Scrolling down 900px should move a docCenterY=450 slot upward by exactly 1 full worldHeight
  const scrolledPos = computeWorldSlotPosition(450, 720, 900, 1440, 900, scale);
  assert.ok(Math.abs(scrolledPos[1] - scale.worldHeight) < 1e-4);
});

test('getActiveChapterFromScroll picks the slot closest to viewport center', () => {
  const slots = [
    { id: 'core' as const, docCenterY: 400, slotCenterX: 1000, slotWidth: 480 },
    { id: 'datamind' as const, docCenterY: 1300, slotCenterX: 350, slotWidth: 440 },
    { id: 'attorney' as const, docCenterY: 2200, slotCenterX: 1000, slotWidth: 440 },
  ];
  assert.equal(getActiveChapterFromScroll(0, 900, slots).id, 'core');
  assert.equal(getActiveChapterFromScroll(850, 900, slots).id, 'datamind');
  assert.equal(getActiveChapterFromScroll(1750, 900, slots).id, 'attorney');
});

test('computeStageChoreography scrolls vertically and adapts on narrow screens', () => {
  const heroStates = computeStageChoreography(0, false, 0);
  const coreHero = heroStates.find((s) => s.id === 'core')!;
  const driveHero = heroStates.find((s) => s.id === 'datamind')!;
  assert.equal(coreHero.presence, 1);
  assert.ok(coreHero.position[1] > driveHero.position[1]);

  const midStates = computeStageChoreography(0.11, false, 0);
  const midCore = midStates.find((s) => s.id === 'core')!;
  const midDrive = midStates.find((s) => s.id === 'datamind')!;
  assert.ok(midCore.autoExplode > 0.1);
  assert.ok(midDrive.autoExplode > 0.1);

  const desktopCore = computeStageChoreography(0, false, 0)[0];
  const mobileCore = computeStageChoreography(0, true, 0)[0];
  assert.ok(Math.abs(mobileCore.position[0]) < Math.abs(desktopCore.position[0]));
  assert.ok(mobileCore.scale < desktopCore.scale);
});

test('computeFocusScale is big when section is centered and small when scrolling up or down away from it', () => {
  const centered = computeFocusScale(0);
  const nearCenter = computeFocusScale(0.2);
  const approaching = computeFocusScale(0.75);
  const leavingUp = computeFocusScale(-0.75);
  const farDown = computeFocusScale(1.25);
  const farUp = computeFocusScale(-1.25);

  assert.equal(centered.presence, 1);
  assert.ok(centered.scaleFactor > 1.0);
  assert.equal(nearCenter.scaleFactor, centered.scaleFactor);
  assert.ok(approaching.scaleFactor < centered.scaleFactor);
  assert.ok(approaching.scaleFactor > farDown.scaleFactor);
  assert.equal(approaching.scaleFactor, leavingUp.scaleFactor);
  assert.ok(farDown.scaleFactor <= 0.25);
  assert.equal(farDown.scaleFactor, farUp.scaleFactor);
  assert.ok(farDown.depthOffsetZ < centered.depthOffsetZ);
});

