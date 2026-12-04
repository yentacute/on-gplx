import type { ImageSourcePropType } from 'react-native';
import type { LicenseClassId } from '@/types';

const B = require('../../assets/images/veh-b.png');
const C1 = require('../../assets/images/veh-c1.png');
const C = require('../../assets/images/veh-c.png');
const D1 = require('../../assets/images/veh-d1.png');
const A1 = require('../../assets/images/veh-a1.png');
const A = require('../../assets/images/veh-a.png');

/** Picture of a typical vehicle for each license class (3D renders, transparent background). */
export const VEHICLE_IMAGES: Record<LicenseClassId, ImageSourcePropType> = {
  A1,
  A,
  B1: A,
  B,
  BE: B,
  C1,
  C1E: C1,
  C,
  CE: C,
  D1,
  D1E: D1,
  D2: D1,
  D2E: D1,
  D: D1,
  DE: D1,
};
