import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { ScrollViewProps } from "react-native";

export default function KeyboardScrollView({
  children,
  contentContainerStyle,
  ...props
}: ScrollViewProps) {
  return (
    <KeyboardAwareScrollView
      bottomOffset={20}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
      {...props}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}
