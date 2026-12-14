import type { ImageSourcePropType } from 'react-native';
import type { LicenseClassId } from '@/types';

const CAR = require('../../assets/images/classes/car.jpg');
const TRUCK_LIGHT = require('../../assets/images/classes/truck-light.jpg');
const TRUCK_HEAVY = require('../../assets/images/classes/truck-heavy.jpg');
const BUS = require('../../assets/images/classes/bus.jpg');
const SCOOTER = require('../../assets/images/classes/scooter.jpg');
const MOTORBIKE = require('../../assets/images/classes/motorbike.jpg');

/** Vehicle picture shown next to each license class in the class picker. */
export const CLASS_IMAGES: Record<LicenseClassId, ImageSourcePropType> = {
  A1: SCOOTER,
  A: MOTORBIKE,
  B1: SCOOTER,
  B: CAR,
  BE: CAR,
  C1: TRUCK_LIGHT,
  C1E: TRUCK_LIGHT,
  C: TRUCK_HEAVY,
  CE: TRUCK_HEAVY,
  D1: BUS,
  D1E: BUS,
  D2: BUS,
  D2E: BUS,
  D: BUS,
  DE: BUS,
};
