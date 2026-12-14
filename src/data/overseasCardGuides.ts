import { overseasGuidesPart1, type OverseasCardGuide } from './overseasGuidesPart1.ts';
import { overseasGuidesPart2 } from './overseasGuidesPart2.ts';

export type { OverseasCardGuide };

export const overseasCardGuides: Record<string, OverseasCardGuide> = {
  ...overseasGuidesPart1,
  ...overseasGuidesPart2,
};
