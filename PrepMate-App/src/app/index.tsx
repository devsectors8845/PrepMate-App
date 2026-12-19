import { Text, View } from "react-native";
import { colors } from "@/constants/colors";

export default function Index() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Text style={{ color: colors.textPrimary, fontSize: 24 }}>PrepMate</Text>
    </View>
  );
}
