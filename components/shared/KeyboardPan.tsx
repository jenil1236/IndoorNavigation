"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const PAN_SPEED = 0.08;
const KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

export default function KeyboardPan() {
  const { camera } = useThree();
  const held = useRef<Set<string>>(new Set());

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (KEYS.includes(e.key)) { e.preventDefault(); held.current.add(e.key); }
    };
    const up = (e: KeyboardEvent) => held.current.delete(e.key);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup",   up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup",   up);
    };
  }, []);

  useFrame(() => {
    const keys = held.current;
    if (keys.size === 0) return;

    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const delta = new THREE.Vector3();
    if (keys.has("ArrowUp"))    delta.addScaledVector(forward,  PAN_SPEED);
    if (keys.has("ArrowDown"))  delta.addScaledVector(forward, -PAN_SPEED);
    if (keys.has("ArrowRight")) delta.addScaledVector(right,    PAN_SPEED);
    if (keys.has("ArrowLeft"))  delta.addScaledVector(right,   -PAN_SPEED);

    camera.position.add(delta);
    const controls = (camera as any).__orbitControls;
    if (controls?.target) controls.target.add(delta);
  });

  return null;
}
