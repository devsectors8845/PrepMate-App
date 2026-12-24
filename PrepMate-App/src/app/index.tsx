import React, { useState } from "react";
import SplashScreen from "../screens/SplashScreen.js";
import HomeScreen from "../screens/HomeScreen.js";

export default function Index() {
  const [ready, setReady] = useState(false);

  return ready ? (
    <HomeScreen />
  ) : (
    <SplashScreen onFinish={() => setReady(true)} />
  );
}
