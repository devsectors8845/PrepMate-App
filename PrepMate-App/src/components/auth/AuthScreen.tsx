import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Google from "expo-auth-session/providers/google";
import { auth } from "../../../firebaseConfig";

type AuthMode = "login" | "signup";

const COLORS = {
  background: "#0A0922",
  field: "#1B1A3F",
  accent: "#5B2EF5",
  link: "#8B6BFF",
  text: "#FFFFFF",
  muted: "#C3C2DA",
  line: "#2C2B52",
};

function errorCode(error: unknown) {
  return error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "string"
    ? error.code
    : undefined;
}

function authMessage(code: string | undefined) {
  switch (code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/user-disabled":
      return "This account is disabled. Contact support for help.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in instead.";
    case "auth/weak-password":
      return "Choose a stronger password and try again.";
    case "auth/network-request-failed":
      return "Could not connect. Check your internet and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled in Firebase yet.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    default:
      return "We couldn’t complete that request. Please try again.";
  }
}

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const isSignup = mode === "signup";
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [, , promptGoogle] = Google.useIdTokenAuthRequest({
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    clientId: "not-configured",
    selectAccount: true,
  });

  useEffect(() => {
    if (Platform.OS === "ios") {
      AppleAuthentication.isAvailableAsync()
        .then(setAppleAvailable)
        .catch(() => setAppleAvailable(false));
    }
  }, []);

  // Runs one auth action with shared loading and error handling.
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      if (errorCode(e) !== "ERR_REQUEST_CANCELED")
        setError(authMessage(errorCode(e)));
    } finally {
      setBusy(false);
    }
  };

  const goToHome = () => router.replace("/home" as any);

  const signInGoogle = () =>
    run(async () => {
      if (Platform.OS === "web") {
        await signInWithPopup(auth, new GoogleAuthProvider());
      } else {
        const clientId =
          Platform.OS === "ios"
            ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
            : process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
        if (!clientId) {
          setError(
            "Google sign-in needs its iOS or Android OAuth client ID configured.",
          );
          return;
        }
        const result = await promptGoogle();
        if (result.type === "cancel" || result.type === "dismiss") return;
        const idToken =
          result.type === "success" ? result.params.id_token : undefined;
        if (!idToken) throw new Error("Google did not return an ID token.");
        await signInWithCredential(
          auth,
          GoogleAuthProvider.credential(idToken),
        );
      }
      goToHome();
    });

  const signInApple = () =>
    run(async () => {
      const rawNonce = Crypto.randomUUID();
      const nonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce,
      );
      const apple = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce,
      });
      if (!apple.identityToken)
        throw new Error("Apple did not return an identity token.");
      const credential = new OAuthProvider("apple.com").credential({
        idToken: apple.identityToken,
        rawNonce,
      });
      await signInWithCredential(auth, credential);
      goToHome();
    });

  const submit = () => {
    if (busy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password || (isSignup && fullName.trim().length < 2)) {
      setError(
        isSignup
          ? "Add your name, email and password to continue."
          : "Enter your email and password to continue.",
      );
      return;
    }
    void run(async () => {
      if (isSignup) {
        const { user } = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password,
        );
        await updateProfile(user, { displayName: fullName.trim() });
        // A mail delivery problem should not discard the new account.
        await sendEmailVerification(user).catch(() => {});
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
      goToHome();
    });
  };

  const resetPassword = () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your email address first, then choose Forgot Password.");
      return;
    }
    void run(async () => {
      await sendPasswordResetEmail(auth, cleanEmail);
      setNotice(
        "If an account matches that email, a password reset link is on its way.",
      );
    });
  };

  if (!fontsLoaded && !fontError) return <View style={styles.root} />;

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.spacer} />

          <Text style={styles.screenLabel}>
            {isSignup ? "Sign Up" : "Login"}
          </Text>
          <Text style={styles.title}>
            {isSignup ? "Create Account" : "Welcome Back"}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1} adjustsFontSizeToFit>
            {isSignup
              ? "Start your journey with PrepMate"
              : "Sign in to your account"}
          </Text>

          <View style={styles.form}>
            {isSignup && (
              <Field
                value={fullName}
                onChangeText={setFullName}
                placeholder="Full Name"
                autoCapitalize="words"
                textContentType="name"
              />
            )}
            <Field
              value={email}
              onChangeText={setEmail}
              placeholder="Email Address"
              autoCapitalize="none"
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
            />
            <Field
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              textContentType={isSignup ? "newPassword" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              returnKeyType="go"
              onSubmitEditing={submit}
              right={
                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  <Ionicons
                    name={showPassword ? "eye-off" : "eye"}
                    size={22}
                    color={COLORS.text}
                  />
                </Pressable>
              }
            />
          </View>

          {!isSignup && (
            <Pressable
              disabled={busy}
              onPress={resetPassword}
              accessibilityRole="button"
              style={styles.forgotButton}
            >
              <Text style={styles.forgot}>Forgot Password?</Text>
            </Pressable>
          )}

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}

          <Pressable
            disabled={busy}
            onPress={submit}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.submit,
              (busy || pressed) && styles.dim,
            ]}
          >
            <Text style={styles.submitText}>
              {busy ? "Please wait…" : isSignup ? "Sign Up  →" : "Sign In  →"}
            </Text>
          </Pressable>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.line} />
          </View>

          <View style={styles.socialRow}>
            <Pressable
              disabled={busy}
              onPress={() => {
                void signInGoogle();
              }}
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
              style={styles.socialButton}
            >
              <Ionicons name="logo-google" size={36} color={COLORS.text} />
            </Pressable>
            {appleAvailable && (
              <Pressable
                disabled={busy}
                onPress={() => {
                  void signInApple();
                }}
                accessibilityRole="button"
                accessibilityLabel="Continue with Apple"
                style={styles.socialButton}
              >
                <Ionicons name="logo-apple" size={40} color={COLORS.text} />
              </Pressable>
            )}
          </View>

          <View style={styles.spacer} />

          <View style={styles.switchRow}>
            <Text style={styles.switchCopy}>
              {isSignup ? "Already have an account?" : "Don’t have an account?"}
            </Text>
            <Pressable
              onPress={() =>
                router.replace((isSignup ? "/login" : "/signup") as any)
              }
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={styles.switchLink}>
                {isSignup ? "Sign in" : "Sign Up"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  right,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { right?: React.ReactNode }) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <TextInput
        {...props}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        placeholderTextColor={COLORS.muted}
        accessibilityLabel={props.placeholder}
        style={[styles.input, Platform.OS === "web" && styles.webInput]}
      />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 28, paddingVertical: 16 },
  spacer: { flex: 1, minHeight: 16 },
  screenLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: COLORS.muted,
    textAlign: "center",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 30,
    color: COLORS.text,
    textAlign: "center",
    marginTop: 26,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 10,
  },
  form: { gap: 16, marginTop: 36 },
  field: {
    height: 62,
    borderRadius: 16,
    backgroundColor: COLORS.field,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  fieldFocused: { borderWidth: 1, borderColor: COLORS.accent },
  input: {
    flex: 1,
    height: "100%",
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: COLORS.text,
  },
  webInput: { outlineWidth: 0 },
  forgotButton: { alignSelf: "flex-end", marginTop: 14 },
  forgot: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: COLORS.link },
  error: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "#FF858A",
    textAlign: "center",
    marginTop: 14,
  },
  notice: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "#72E0A8",
    textAlign: "center",
    marginTop: 14,
  },
  submit: {
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  submitText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    color: COLORS.text,
  },
  dim: { opacity: 0.7 },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 28,
  },
  line: { flex: 1, height: 1, backgroundColor: COLORS.line },
  dividerText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: COLORS.muted,
  },
  socialRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 56,
    marginTop: 24,
  },
  socialButton: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
    paddingBottom: 8,
  },
  switchCopy: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: COLORS.muted,
  },
  switchLink: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: COLORS.link,
  },
});
