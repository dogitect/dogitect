// Copyright 2027 Leon Xia. MIT License.
// The cabin opens to true south. The observer stands outside, southeast
// of the entrance, looking past the porch towards the northwestern valley.
// This is a composition choice, not a surveyed camera position.
export const viewBearing = 325;
const yaw = (viewBearing * Math.PI) / 180;
const pitch = (5.5 * Math.PI) / 180;
export const view: Readonly<{
  east: number;
  north: number;
  cp: number;
  sp: number;
  focal: number;
}> = {
  east: Math.sin(yaw),
  north: Math.cos(yaw),
  cp: Math.cos(pitch),
  sp: Math.sin(pitch),
  focal: 0.64,
};
