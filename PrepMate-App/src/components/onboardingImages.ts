import { Image } from "expo-image";
import type { ImageRef } from "expo-image";

const sources = [
  require("../../assets/images/onboarding-robot.png"),
  require("../../assets/images/onboarding-feedback.png"),
  require("../../assets/images/onboarding-rocket.png"),
];

let imagePromise: Promise<ImageRef[]> | undefined;

export function preloadOnboardingImages() {
  imagePromise ??= Promise.all(sources.map((source) => Image.loadAsync(source, { maxWidth: 900 })));
  return imagePromise;
}
