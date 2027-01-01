import { Stack } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { AppThemeProvider } from "../theme/AppTheme";
import { KeyboardProvider } from "react-native-keyboard-controller";

export default function RootLayout() {
  const [iconsLoaded, iconFontError] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
  });

  if (!iconsLoaded && !iconFontError) {
    return null;
  }

  return (
    <KeyboardProvider>
      <AppThemeProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </AppThemeProvider>
    </KeyboardProvider>
  );
}
