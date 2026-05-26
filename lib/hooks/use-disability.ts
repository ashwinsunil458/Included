"use client";

import { useAccessibility } from "@/components/accessibility-provider";

export function useDisability() {
  const accessibility = useAccessibility();

  return {
    isVisuallyImpaired: accessibility.isVisuallyImpaired,
    isHearingImpaired: accessibility.isHearingImpaired,
    isCognitive: accessibility.isCognitive,
    isLowBandwidth: accessibility.isLowBandwidth,
    disabilityTypes: accessibility.disabilityTypes,
    defaults: accessibility.disabilityDefaults,
    hasAnyDisability: accessibility.disabilityTypes.length > 0,
  };
}
