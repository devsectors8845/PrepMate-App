// SplashScreen.js — PrepMate (React Native, Android + iOS)
// Clone of the PrepMate splash reference.
// Only dependency: react-native-svg   →   npm i react-native-svg   (then: cd ios && pod install)

import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

const COLORS = {
  bgTop: "#03020C",
  bgMid: "#080433",
  bgBottom: "#0B0640", // bottom of the screen = same dark navy under the wave
  text: "#FFFFFF",
  textSoft: "#D9D5F2",
};

/* ---------- Background (full screen, so all glows blend in — no visible boxes) ---------- */
const Background = () => (
  <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
    <Defs>
      <LinearGradient id="pmBg" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={COLORS.bgTop} />
        <Stop offset="0.45" stopColor="#05031E" />
        <Stop offset="0.78" stopColor={COLORS.bgMid} />
        <Stop offset="1" stopColor={COLORS.bgBottom} />
      </LinearGradient>
      <RadialGradient
        id="pmGlowLogo"
        cx="50%"
        cy="38%"
        rx="55%"
        ry="25%"
        fx="50%"
        fy="38%"
      >
        <Stop offset="0" stopColor="#5B3DF0" stopOpacity="0.2" />
        <Stop offset="1" stopColor="#5B3DF0" stopOpacity="0" />
      </RadialGradient>
      {/* Violet haze that sits behind the wave and fades smoothly into the background */}
      <RadialGradient
        id="pmGlowWave"
        cx="75%"
        cy="86%"
        rx="75%"
        ry="22%"
        fx="75%"
        fy="86%"
      >
        <Stop offset="0" stopColor="#7A3DFF" stopOpacity="0.3" />
        <Stop offset="0.6" stopColor="#5B2BE0" stopOpacity="0.12" />
        <Stop offset="1" stopColor="#5B2BE0" stopOpacity="0" />
      </RadialGradient>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#pmBg)" />
    <Rect width="100%" height="100%" fill="url(#pmGlowLogo)" />
    <Rect width="100%" height="100%" fill="url(#pmGlowWave)" />
  </Svg>
);

/* ---------- Bottom wave: two curves that cross each other in an X ----------
   Curve A (glowing, pink gradient): starts low on the LEFT, rises to the upper RIGHT.
   Curve B: starts high on the LEFT, falls to the bottom RIGHT corner.
   They cross once. The area between them is the purple ribbon; everything below
   the lower curve is just the plain background (nothing is drawn there). */
const Wave = () => {
  const { width: W, height: H } = useWindowDimensions();
  const h = H * 0.36;

  // Curve A: starts at the bottom-left corner and climbs steadily to the upper right.
  const A = (dy = 0) =>
    `M ${-0.05 * W} ${(0.88 + dy) * h}
     C ${0.2 * W} ${(0.88 + dy) * h},
       ${0.45 * W} ${(0.76 + dy) * h},
       ${0.65 * W} ${(0.52 + dy) * h}
     C ${0.8 * W} ${(0.34 + dy) * h},
       ${0.92 * W} ${(0.25 + dy) * h},
       ${1.05 * W} ${(0.2 + dy) * h}`;

  // Reverse of B, to close the shape between the two curves
  const Brev = `L ${1.05 * W} ${0.86 * h}
     C ${1.0 * W} ${0.86 * h},
       ${0.9 * W} ${0.86 * h},
       ${0.8 * W} ${0.84 * h}
     C ${0.6 * W} ${0.8 * h},
       ${0.25 * W} ${0.64 * h},
       ${-0.05 * W} ${0.6 * h} Z`;

  const ribbon = `${A(0)} ${Brev}`;

  return (
    <Svg width={W} height={h} viewBox={`0 0 ${W} ${h}`} style={styles.wave}>
      <Defs>
        {/* Ribbon fill: invisible on the left → vivid violet on the right */}
        <LinearGradient id="pmRibbonFill" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#3A1FD0" stopOpacity="0" />
          <Stop offset="0.35" stopColor="#4A22E0" stopOpacity="0.35" />
          <Stop offset="0.7" stopColor="#7A2FF5" stopOpacity="0.85" />
          <Stop offset="1" stopColor="#B03CF5" stopOpacity="0.95" />
        </LinearGradient>
        {/* Soften the lower edge of the ribbon so it melts into the background */}
        <LinearGradient id="pmRibbonFade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B0640" stopOpacity="0" />
          <Stop offset="0.7" stopColor="#0B0640" stopOpacity="0.15" />
          <Stop offset="1" stopColor="#0B0640" stopOpacity="0.7" />
        </LinearGradient>
        {/* Bright crest line: blue-violet → pink */}
        <LinearGradient id="pmCrest" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#5B4DFF" stopOpacity="0.15" />
          <Stop offset="0.5" stopColor="#9B6BFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#F18DFF" stopOpacity="1" />
        </LinearGradient>
        <LinearGradient id="pmThin" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#6D4DFF" stopOpacity="0" />
          <Stop offset="1" stopColor="#B068FF" stopOpacity="0.7" />
        </LinearGradient>
        <LinearGradient id="pmWhite" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#E9E2FF" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.95" />
        </LinearGradient>
        <LinearGradient id="pmCurveB" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#6D4DFF" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#6D4DFF" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#8A4DFF" stopOpacity="0.15" />
        </LinearGradient>
      </Defs>

      {/* Purple ribbon between the two crossing curves */}
      <Path d={ribbon} fill="url(#pmRibbonFill)" />
      <Path d={ribbon} fill="url(#pmRibbonFade)" />

      {/* Silky parallel lines under the crest */}
      {/* One pink line with a soft pink shadow */}
      <Path
        d={A(0)}
        stroke="#e73cdefd"
        strokeWidth={26}
        opacity={0.1}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d={A(0)}
        stroke="#E070FF"
        strokeWidth={12}
        opacity={0.28}
        fill="none"
        strokeLinecap="round"
      />
      {/* Bright pink-gradient line */}
      <Path
        d={A(0)}
        stroke="url(#pmCrest)"
        strokeWidth={2.6}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
};

/* ---------- Logo: faceted "A" — pink left side, purple right side ---------- */
const Logo = ({ size = 104 }) => (
  <Svg width={size} height={size} viewBox="0 0 120 120">
    <Defs>
      <LinearGradient id="pmFaceLeft" x1="0.1" y1="0" x2="0.6" y2="1">
        <Stop offset="0" stopColor="#F3B0FF" />
        <Stop offset="0.5" stopColor="#d358e6" />
        <Stop offset="1" stopColor="#C85CEB" />
      </LinearGradient>
      <LinearGradient id="pmFaceRight" x1="0.2" y1="0" x2="0.8" y2="1">
        <Stop offset="0" stopColor="#9A78FF" />
        <Stop offset="0.5" stopColor="#6D44F2" />
        <Stop offset="1" stopColor="#5A31E0" />
      </LinearGradient>
      <LinearGradient id="pmShine" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </LinearGradient>
    </Defs>

    {/* left face (pink): slim leaning blade */}
    <Path
      d="M62 10 L12 104 L52 94 L64 50 Z"
      fill="url(#pmFaceLeft)"
      stroke="url(#pmFaceLeft)"
      strokeWidth={5}
      strokeLinejoin="round"
    />
    {/* right face (purple): broad blade */}
    <Path
      d="M68 20 L112 104 L66 104 L58 62 Z"
      fill="url(#pmFaceRight)"
      stroke="url(#pmFaceRight)"
      strokeWidth={5}
      strokeLinejoin="round"
    />
    {/* dark slit between the faces */}
    <Path d="M56 62 L64 104 L52 98 Z" fill="#150A55" opacity={0.95} />
    {/* top highlight */}
    <Path d="M62 10 L40 54 L64 50 Z" fill="url(#pmShine)" />
  </Svg>
);

/* ---------- Optional circular loader (off by default, like the reference) ---------- */
const Loader = ({ size = 38 }) => {
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const r = 15;
  const c = 2 * Math.PI * r;

  return (
    <Animated.View
      style={{ width: size, height: size, transform: [{ rotate }] }}
    >
      <Svg width={size} height={size} viewBox="0 0 38 38">
        <Defs>
          <LinearGradient id="pmArc" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#C4B5FD" />
            <Stop offset="1" stopColor="#E879F9" />
          </LinearGradient>
        </Defs>
        <Circle
          cx="19"
          cy="19"
          r={r}
          stroke="#FFFFFF"
          strokeOpacity={0.12}
          strokeWidth={3}
          fill="none"
        />
        <Circle
          cx="19"
          cy="19"
          r={r}
          stroke="url(#pmArc)"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * 0.28} ${c}`}
        />
      </Svg>
    </Animated.View>
  );
};

/* ---------- Screen ---------- */
export default function SplashScreen({
  onFinish = null,
  duration = 2800,
  showLoader = false,
  problem,
  onRetry,
}) {
  const [logoScale] = useState(() => new Animated.Value(0.88));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textShift] = useState(() => new Animated.Value(10));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 7,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 400,
        delay: 200,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.timing(textShift, {
        toValue: 0,
        duration: 400,
        delay: 200,
        useNativeDriver: Platform.OS !== "web",
      }),
    ]).start();

    const t = onFinish ? setTimeout(onFinish, duration) : undefined;
    return () => { if (t) clearTimeout(t); };
  }, [duration, onFinish, logoOpacity, logoScale, textOpacity, textShift]);

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <Background />
      <Wave />

      <View style={styles.center}>
        <Animated.View
          style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}
        >
          <Logo />
        </Animated.View>

        <Animated.View
          style={{
            alignItems: "center",
            opacity: textOpacity,
            transform: [{ translateY: textShift }],
          }}
        >
          <Text style={styles.title}>PrepMate</Text>
          <Text style={styles.tagline}>Practice. Improve. Get hired.</Text>
        </Animated.View>
      </View>

      {showLoader && (
        <View style={styles.loader}>
          <Loader />
        </View>
      )}
      {problem && (
        <View style={styles.problem}>
          <Text style={styles.problemText}>
            {problem === "network" ? "Could not connect right now." : problem === "maintenance" ? "PrepMate is temporarily unavailable." : "An update is needed to continue."}
          </Text>
          <Text accessibilityRole="button" onPress={onRetry} style={styles.retry}>Try again</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgTop },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 60,
  },
  title: {
    marginTop: 28,
    color: COLORS.text,
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: -0.6,
    fontFamily: Platform.select({
      ios: "System",
      android: "sans-serif-medium",
    }),
  },
  tagline: {
    marginTop: 10,
    color: COLORS.textSoft,
    fontSize: 15,
    letterSpacing: 0.3,
    fontFamily: Platform.select({ ios: "System", android: "sans-serif" }),
  },
  wave: {
    position: "absolute",
    left: 0,
    bottom: 0,
  },
  loader: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: Platform.OS === "ios" ? 56 : 44,
    alignItems: "center",
  },
  problem: { position: "absolute", left: 24, right: 24, bottom: 100, alignItems: "center" },
  problemText: { color: COLORS.textSoft, textAlign: "center", fontSize: 14 },
  retry: { color: "#C4B5FD", fontSize: 14, fontWeight: "700", padding: 14 },
});

/* Usage in App.js:
   const [ready, setReady] = useState(false);
   return ready ? <HomeNavigator /> : <SplashScreen onFinish={() => setReady(true)} />;
*/
